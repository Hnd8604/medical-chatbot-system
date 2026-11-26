import { FormEvent, KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import type { PatientCandidate } from "@/features/patients/types";
import { Spinner } from "@/shared/ui/Spinner";
import { STAFF_QUICK_PROMPTS, USER_QUICK_PROMPTS } from "../constants";
import type { MessageView } from "../types";
import { MessageBubble } from "./MessageBubble";

const MAX_COMPOSER_HEIGHT = 200;

interface ChatWindowProps {
  staff: boolean;
  displayName: string;
  messages: MessageView[];
  sending: boolean;
  onSubmitMessage: (message: string) => void;
  onSelectCandidate: (candidate: PatientCandidate, pendingQuestion: string | null) => void;
  onRate: (messageId: string, rating: number, comment: string) => Promise<void>;
  onRemoveRating: (messageId: string) => Promise<void>;
}

function Welcome({ staff, displayName, prompts, disabled, onPick }: { staff: boolean; displayName: string; prompts: string[]; disabled: boolean; onPick: (prompt: string) => void }) {
  return (
    <div className="mx-auto w-full max-w-2xl pb-8 pt-[10vh]">
      <h2 className="text-2xl font-semibold text-foreground">Chào {displayName}</h2>
      <p className="mt-2 max-w-xl text-[15px] leading-7 text-muted-foreground">
        {staff
          ? "Hỏi về hồ sơ của bất kỳ bệnh nhân nào. Khi đã chọn một bệnh nhân ở bảng hồ sơ, các câu hỏi tiếp theo chỉ áp dụng cho người đó."
          : "Hỏi về hồ sơ sức khỏe của bạn: các lần khám, chẩn đoán, thuốc đang dùng và chỉ số gần đây."}
      </p>

      <p className="mt-8 text-sm font-medium text-foreground">Bắt đầu với một câu hỏi</p>
      <ul className="mt-2 overflow-hidden rounded-lg border border-border bg-card">
        {prompts.map((prompt) => (
          <li key={prompt} className="border-b border-border last:border-b-0">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(prompt)}
              className="focus-ring w-full px-4 py-3 text-left text-sm text-foreground transition-colors hover:bg-accent-soft/60 disabled:opacity-50"
            >
              {prompt}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ChatWindow({
  staff,
  displayName,
  messages,
  sending,
  onSubmitMessage,
  onSelectCandidate,
  onRate,
  onRemoveRating,
}: ChatWindowProps) {
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const quickPrompts = staff ? STAFF_QUICK_PROMPTS : USER_QUICK_PROMPTS;
  const hasConversation = messages.length > 0;

  useEffect(() => {
    if (hasConversation) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [messages, hasConversation]);

  // The composer grows with its content up to a cap, then scrolls.
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (input) {
      input.style.height = "auto";
      input.style.height = `${Math.min(input.scrollHeight, MAX_COMPOSER_HEIGHT)}px`;
    }
  }, [draft]);

  function submit(value: string) {
    const message = value.trim();
    if (!message || sending) {
      return;
    }
    setDraft("");
    onSubmitMessage(message);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(draft);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit(draft);
    }
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6">
        {hasConversation ? (
          <div className="mx-auto grid w-full max-w-3xl content-start gap-6 py-6" aria-live="polite">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                sending={sending}
                onSelectCandidate={onSelectCandidate}
                onRate={onRate}
                onRemoveRating={onRemoveRating}
              />
            ))}
          </div>
        ) : (
          <Welcome staff={staff} displayName={displayName} prompts={quickPrompts.slice(0, 5)} disabled={sending} onPick={submit} />
        )}
      </div>

      <footer className="shrink-0 px-4 pb-3 pt-2 sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
          {hasConversation && !draft ? (
            <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto" aria-label="Câu hỏi gợi ý">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="focus-ring shrink-0 rounded-md border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground disabled:opacity-50"
                  disabled={sending}
                  onClick={() => submit(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          ) : null}
          <form
            className="flex items-end gap-2 rounded-lg border border-border bg-card p-2 pl-3.5 shadow-card transition-colors focus-within:border-accent/50"
            onSubmit={handleSubmit}
          >
            <textarea
              ref={inputRef}
              className="min-h-9 flex-1 resize-none border-0 bg-transparent py-1.5 text-[15px] leading-6 outline-none placeholder:text-muted-foreground/70"
              value={draft}
              rows={1}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={staff ? "Hỏi về hồ sơ bệnh nhân" : "Hỏi về hồ sơ sức khỏe của bạn"}
              aria-label="Câu hỏi"
              disabled={sending}
              required
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              aria-label="Gửi câu hỏi"
              title="Gửi (Enter)"
              className="focus-ring grid h-9 w-9 shrink-0 place-items-center rounded-md bg-accent text-white transition-colors hover:bg-accent-strong disabled:bg-muted disabled:text-muted-foreground/60"
            >
              {sending ? <Spinner className="text-current" /> : <ArrowUp className="h-[18px] w-[18px]" />}
            </button>
          </form>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Câu trả lời chỉ dựa trên dữ liệu FHIR hiện có và không thay thế tư vấn của bác sĩ.
          </p>
        </div>
      </footer>
    </section>
  );
}
