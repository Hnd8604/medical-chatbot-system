import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Check, Download, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { UNTITLED_SESSION } from "../constants";
import { useChatSessions } from "../hooks/useChatSessions";
import type { ChatSession, ExportFormat } from "../types";
import { DeleteSessionModal } from "./DeleteSessionModal";
import { ExportHistoryModal } from "./ExportHistoryModal";

/** Query parameter that holds the open conversation on /chat. */
export const SESSION_PARAM = "c";

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfToday(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

/** Buckets the (already newest-first) list by last activity. */
function groupByDay(sessions: ChatSession[]): Array<{ label: string; items: ChatSession[] }> {
  const today = startOfToday();
  const buckets = [
    { label: "Hôm nay", from: today, items: [] as ChatSession[] },
    { label: "Hôm qua", from: today - DAY_MS, items: [] as ChatSession[] },
    { label: "7 ngày qua", from: today - 7 * DAY_MS, items: [] as ChatSession[] },
    { label: "Cũ hơn", from: Number.NEGATIVE_INFINITY, items: [] as ChatSession[] },
  ];
  for (const session of sessions) {
    const time = new Date(session.updatedAt || session.createdAt).getTime();
    const bucket = buckets.find((candidate) => (Number.isNaN(time) ? candidate.from === Number.NEGATIVE_INFINITY : time >= candidate.from));
    bucket?.items.push(session);
  }
  return buckets.filter((bucket) => bucket.items.length > 0);
}

const iconButtonClass =
  "focus-ring grid h-7 w-7 shrink-0 place-items-center rounded text-ink-muted transition-colors hover:bg-white/10 hover:text-white";

function RenameForm({ session, onSubmit, onCancel }: { session: ChatSession; onSubmit: (title: string) => void; onCancel: () => void }) {
  const [title, setTitle] = useState(session.title || "");

  function submit() {
    const value = title.trim();
    if (value && value !== session.title) {
      onSubmit(value);
    }
    onCancel();
  }

  return (
    <form
      className="flex items-center gap-1 py-0.5"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <input
        autoFocus
        className="focus-ring h-8 min-w-0 flex-1 rounded border border-white/15 bg-ink-raised px-2 text-sm text-white outline-none"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && onCancel()}
        onBlur={submit}
        maxLength={255}
        spellCheck={false}
        aria-label="Tên hội thoại"
      />
      <button type="submit" className={iconButtonClass} aria-label="Lưu tên">
        <Check className="h-3.5 w-3.5" />
      </button>
      <button type="button" className={iconButtonClass} aria-label="Hủy" onMouseDown={(event) => event.preventDefault()} onClick={onCancel}>
        <X className="h-3.5 w-3.5" />
      </button>
    </form>
  );
}

function ExportMenu({ onSelect }: { onSelect: (format: ExportFormat) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const close = (event: MouseEvent) => !ref.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        className={iconButtonClass}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Xuất lịch sử"
        title="Xuất lịch sử"
      >
        <Download className="h-3.5 w-3.5" />
      </button>
      {open ? (
        <div className="absolute right-0 top-8 z-20 w-44 rounded-md border border-white/10 bg-ink-raised p-1 shadow-lift">
          {(["pdf", "csv"] as const).map((format) => (
            <button
              key={format}
              type="button"
              className="focus-ring flex h-8 w-full items-center rounded px-2.5 text-left text-sm text-ink-foreground hover:bg-white/10"
              onClick={() => {
                setOpen(false);
                onSelect(format);
              }}
            >
              {format === "pdf" ? "Xuất file PDF" : "Xuất file CSV"}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Conversation history in the sidebar: start, search, open, rename, delete and export. */
export function ConversationList() {
  const sessions = useChatSessions();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const activeId = location.pathname === "/chat" ? params.get(SESSION_PARAM) : null;

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<ExportFormat | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChatSession | null>(null);
  const searching = sessions.query.trim() !== "";

  async function deleteSession(session: ChatSession) {
    await sessions.remove(session.id);
    if (session.id === activeId) {
      navigate("/chat", { replace: true });
    }
  }

  return (
    <>
      <div className="shrink-0 space-y-2 px-3 pb-2">
        <button
          type="button"
          onClick={() => navigate("/chat")}
          className="focus-ring flex h-9 w-full items-center justify-center gap-2 rounded-md bg-accent text-sm font-medium text-white transition-colors hover:bg-accent-strong"
        >
          <Plus className="h-4 w-4" />
          Hội thoại mới
        </button>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            className="focus-ring h-8 w-full rounded-md border border-white/10 bg-ink-raised/60 pl-8 pr-2 text-sm text-white outline-none placeholder:text-ink-muted"
            value={sessions.query}
            onChange={(event) => sessions.setQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Escape" && sessions.setQuery("")}
            maxLength={100}
            placeholder="Tìm hội thoại"
            spellCheck={false}
            aria-label="Tìm hội thoại"
          />
        </label>
      </div>

      <section className="ink-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 pb-3" aria-label="Lịch sử hội thoại">
        <div className="flex items-center justify-between px-2.5 pb-1 pt-2">
          <h2 className="text-xs text-ink-muted">{searching ? "Kết quả tìm kiếm" : "Lịch sử"}</h2>
          <ExportMenu onSelect={setExportFormat} />
        </div>

        {sessions.loading ? <p className="px-2.5 py-2 text-sm text-ink-muted">Đang tải hội thoại...</p> : null}
        {!sessions.loading && sessions.sessions.length === 0 ? (
          <p className="px-2.5 py-2 text-sm leading-6 text-ink-muted">
            {searching ? "Không có hội thoại nào khớp từ khóa." : "Câu hỏi đầu tiên của bạn sẽ được lưu ở đây."}
          </p>
        ) : null}

        {groupByDay(sessions.sessions).map((group) => (
          <div key={group.label} className="mt-2 first:mt-0">
            {searching ? null : <p className="px-2.5 pb-0.5 pt-1 text-[11px] text-ink-muted/80">{group.label}</p>}
            <ul className="grid gap-px">
              {group.items.map((session) => {
                const active = session.id === activeId;
                const title = session.title || UNTITLED_SESSION;
                return (
                  <li key={session.id}>
                    {renamingId === session.id ? (
                      <RenameForm session={session} onSubmit={(value) => sessions.rename(session.id, value)} onCancel={() => setRenamingId(null)} />
                    ) : (
                      <div
                        className={cn(
                          "group relative flex items-center rounded-md transition-colors",
                          active ? "bg-ink-raised" : "hover:bg-ink-raised/60",
                        )}
                      >
                        {active ? <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-accent-secondary" aria-hidden /> : null}
                        <button
                          type="button"
                          className={cn(
                            "focus-ring min-w-0 flex-1 rounded-md py-1.5 pl-2.5 pr-1 text-left text-sm",
                            active ? "text-white" : "text-ink-foreground/85",
                          )}
                          title={title}
                          aria-current={active ? "page" : undefined}
                          onClick={() => navigate(`/chat?${SESSION_PARAM}=${encodeURIComponent(session.id)}`)}
                        >
                          <span className="block truncate">{title}</span>
                        </button>
                        <div className="flex shrink-0 items-center pr-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                          <button type="button" className={iconButtonClass} aria-label={`Đổi tên “${title}”`} title="Đổi tên" onClick={() => setRenamingId(session.id)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            className={cn(iconButtonClass, "hover:text-red-300")}
                            aria-label={`Xóa “${title}”`}
                            title="Xóa"
                            onClick={() => setDeleteTarget(session)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>

      <ExportHistoryModal format={exportFormat} onClose={() => setExportFormat(null)} />
      <DeleteSessionModal session={deleteTarget} onConfirm={deleteSession} onClose={() => setDeleteTarget(null)} />
    </>
  );
}
