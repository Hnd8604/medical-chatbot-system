import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Menu, PanelRight } from "lucide-react";
import { AppShell, useShell } from "@/app/AppShell";
import { useSignedInUser } from "@/features/auth/AuthProvider";
import { isStaff } from "@/features/auth/labels";
import { notificationKeys } from "@/features/notifications/api";
import { NotificationPopover } from "@/features/notifications/components/NotificationPopover";
import { useNotifications } from "@/features/notifications/hooks";
import { PatientInsightPanel } from "@/features/patients/components/PatientInsightPanel";
import { evidencePatient, normalizePatientId, patientName } from "@/features/patients/fhir";
import { usePatientPanel } from "@/features/patients/hooks";
import type { PatientCandidate } from "@/features/patients/types";
import { usageKeys } from "@/features/usage/api";
import { errorMessage } from "@/shared/api/client";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/Button";
import { Notice } from "@/shared/ui/Notice";
import { chatApi, chatKeys } from "../api";
import { SESSION_PARAM } from "../components/ConversationList";
import { ChatWindow } from "../components/ChatWindow";
import { UNTITLED_SESSION } from "../constants";
import { useConversation } from "../hooks/useConversation";
import type { ChatSession } from "../types";

export function ChatPage() {
  return (
    <AppShell bare>
      <ChatScreen />
    </AppShell>
  );
}

function ChatScreen() {
  const user = useSignedInUser();
  const staff = isStaff(user);
  const queryClient = useQueryClient();
  const { openNavigation } = useShell();
  const [params, setParams] = useSearchParams();
  const requestedId = params.get(SESSION_PARAM);

  const conversation = useConversation();
  const patientPanel = usePatientPanel(staff);
  const notifications = useNotifications();
  // Same query as the sidebar's unfiltered list, so it is served from cache.
  const recentSessions = useQuery({ queryKey: chatKeys.sessionList(""), queryFn: () => chatApi.sessions("") });

  const [actionError, setActionError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [panelDrawerOpen, setPanelDrawerOpen] = useState(false);
  const patientAppliedFor = useRef<string | null>(null);

  const activeSession: ChatSession | null =
    recentSessions.data?.find((session) => session.id === conversation.sessionId) ?? null;

  // The URL decides which conversation is open; the sidebar only navigates.
  useEffect(() => {
    if (requestedId === conversation.sessionId) {
      return;
    }
    setActionError(null);
    if (!requestedId) {
      conversation.reset();
      return;
    }
    conversation.open(requestedId).catch((error) => setActionError(errorMessage(error, "Không thể tải tin nhắn của hội thoại.")));
  }, [requestedId]);

  // Reopening a conversation brings back the patient it was about, once per conversation.
  useEffect(() => {
    if (staff && activeSession?.activePatientId && patientAppliedFor.current !== activeSession.id) {
      patientAppliedFor.current = activeSession.id;
      patientPanel.selectPatient(activeSession.activePatientId);
    }
  }, [staff, activeSession, patientPanel]);

  const loadError = recentSessions.error ?? patientPanel.error ?? notifications.error;
  const banner = actionError ?? (loadError ? errorMessage(loadError, "Không thể tải dữ liệu.") : null);

  async function ask(message: string, options: { patientId?: string | null; visibleMessage?: string } = {}) {
    setActionError(null);
    try {
      const response = await conversation.send(message, {
        patientId: staff ? (options.patientId ?? patientPanel.activePatientId) : null,
        visibleMessage: options.visibleMessage,
      });
      if (staff && response.patientId) {
        patientPanel.selectPatient(response.patientId);
      }
      if (response.sessionId && response.sessionId !== requestedId) {
        setParams({ [SESSION_PARAM]: response.sessionId }, { replace: true });
      }
      // Each answer changes the history list, today's usage and possibly quota notifications.
      void queryClient.invalidateQueries({ queryKey: chatKeys.sessions() });
      void queryClient.invalidateQueries({ queryKey: usageKeys.all });
      void queryClient.invalidateQueries({ queryKey: notificationKeys.list() });
    } catch (error) {
      setActionError(errorMessage(error, "Không thể gửi câu hỏi."));
    }
  }

  async function selectCandidate(candidate: PatientCandidate, pendingQuestion: string | null) {
    const patientId = normalizePatientId(candidate.id);
    if (!patientId) {
      return;
    }
    if (staff) {
      setPanelOpen(true);
      patientPanel.selectPatient(patientId);
    }
    const question = pendingQuestion?.trim();
    if (question) {
      await ask(question, {
        patientId,
        visibleMessage: `Chọn bệnh nhân ${candidate.name || `Patient/${patientId}`}`,
      });
    }
  }

  const fallbackPatient = evidencePatient(conversation.lastResponse?.evidence);
  const title = activeSession?.title || (conversation.sessionId ? UNTITLED_SESSION : "Hội thoại mới");
  const panelLabel = staff ? "Hồ sơ bệnh nhân" : "Hồ sơ của tôi";
  const scopedPatient = staff && patientPanel.activePatientId ? patientPanel.profile.patient : null;

  return (
    <div className="flex h-[100dvh] min-h-0 overflow-hidden">
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card px-3 sm:px-4">
          <Button type="button" variant="ghost" size="icon" className="lg:hidden" onClick={openNavigation} aria-label="Mở menu">
            <Menu className="h-5 w-5" />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold text-foreground" title={title}>
              {title}
            </h1>
            {staff ? (
              <p className="truncate text-xs text-muted-foreground">
                {scopedPatient ? (
                  <>
                    Đang hỏi về <span className="font-medium text-accent-strong">{patientName(scopedPatient)}</span>
                  </>
                ) : (
                  "Chưa chọn bệnh nhân"
                )}
              </p>
            ) : null}
          </div>

          <NotificationPopover
            notifications={notifications.notifications}
            unreadCount={notifications.unreadCount}
            onMarkRead={notifications.markRead}
            onMarkAllRead={notifications.markAllRead}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn("hidden h-9 xl:inline-flex", panelOpen && "bg-muted text-foreground")}
            onClick={() => setPanelOpen((open) => !open)}
            aria-pressed={panelOpen}
            title={panelOpen ? `Ẩn ${panelLabel.toLowerCase()}` : `Hiện ${panelLabel.toLowerCase()}`}
          >
            <PanelRight className="h-4 w-4" />
            {panelLabel}
          </Button>
          <Button type="button" variant="ghost" size="sm" className="h-9 xl:hidden" onClick={() => setPanelDrawerOpen(true)}>
            <PanelRight className="h-4 w-4" />
            <span className="hidden sm:inline">{panelLabel}</span>
            <span className="sr-only sm:hidden">{panelLabel}</span>
          </Button>
        </header>

        {banner ? (
          <div className="px-4 pt-3 sm:px-6">
            <Notice className="mx-auto max-w-3xl" onDismiss={() => setActionError(null)}>
              {banner}
            </Notice>
          </div>
        ) : null}

        <ChatWindow
          staff={staff}
          displayName={user.displayName || user.username}
          messages={conversation.messages}
          sending={conversation.sending}
          onSubmitMessage={(message) => void ask(message)}
          onSelectCandidate={(candidate, pendingQuestion) => void selectCandidate(candidate, pendingQuestion)}
          onRate={conversation.rate}
          onRemoveRating={conversation.removeRating}
        />
      </section>

      {panelOpen ? (
        <PatientInsightPanel
          staff={staff}
          panel={patientPanel}
          fallbackPatient={fallbackPatient}
          className="hidden w-[360px] shrink-0 border-l border-border xl:flex"
        />
      ) : null}

      {panelDrawerOpen ? (
        <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true" aria-label={panelLabel}>
          <button type="button" className="absolute inset-0 bg-ink/50" aria-label="Đóng hồ sơ" onClick={() => setPanelDrawerOpen(false)} />
          <PatientInsightPanel
            staff={staff}
            panel={patientPanel}
            fallbackPatient={fallbackPatient}
            onClose={() => setPanelDrawerOpen(false)}
            className="absolute inset-y-0 right-0 w-[380px] max-w-[92vw] shadow-lift"
          />
        </div>
      ) : null}
    </div>
  );
}
