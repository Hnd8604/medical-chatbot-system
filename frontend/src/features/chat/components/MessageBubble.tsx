import { AlertCircle } from "lucide-react";
import { genderLabel } from "@/features/patients/fhir";
import type { PatientCandidate } from "@/features/patients/types";
import { cn } from "@/shared/lib/cn";
import { formatDateTime, prettyJson } from "@/shared/lib/format";
import { BrandMark } from "@/shared/ui/BrandMark";
import { Spinner } from "@/shared/ui/Spinner";
import type { MessageView, ResponseOutcome } from "../types";
import { MessageRating } from "./MessageRating";

interface Notice {
  tone: "warning" | "danger" | "muted";
  text: string;
}

/** Caveats for answers that are not complete or not fully verified; empty for normal answers. */
function responseNotices(outcome: ResponseOutcome | undefined): Notice[] {
  if (!outcome) {
    return [];
  }
  const notices: Notice[] = [];
  if (outcome.responseStatus === "tool_error") {
    notices.push({ tone: "danger", text: "Không truy xuất được dữ liệu do sự cố hệ thống." });
  } else if (outcome.responseStatus === "partial") {
    notices.push({ tone: "warning", text: "Một phần dữ liệu chưa truy xuất được; câu trả lời có thể chưa đầy đủ." });
  } else if (outcome.llmUnavailableReason) {
    notices.push({ tone: "muted", text: "Trả lời ở chế độ rút gọn (không dùng AI) do dịch vụ AI tạm không khả dụng." });
  }
  // Only a failed check is reported: cached and template answers are not re-checked, so a
  // "verified" label would come and go for the same answer.
  if (outcome.grounding?.checked && outcome.grounding.passed === false) {
    notices.push(
      outcome.answerSource === "template_grounding_fallback"
        ? {
            tone: "muted",
            text: "Câu trả lời do AI viết có dữ kiện không khớp hồ sơ nên đã được thay bằng nội dung lấy trực tiếp từ dữ liệu.",
          }
        : {
            tone: "warning",
            text: "Câu trả lời có số liệu, ngày hoặc mã chưa đối chiếu được với hồ sơ. Vui lòng kiểm tra lại với dữ liệu gốc.",
          },
    );
  }
  return notices;
}

function ResponseNotices({ outcome }: { outcome: ResponseOutcome | undefined }) {
  const notices = responseNotices(outcome);
  if (notices.length === 0) {
    return null;
  }
  return (
    <div className="mt-3 grid gap-2">
      {notices.map((notice, index) => (
        <div
          key={notice.text}
          className={cn(
            "border-l-2 py-1 pl-3 text-xs leading-5",
            notice.tone === "danger" && "border-danger text-danger",
            notice.tone === "warning" && "border-warning text-foreground",
            notice.tone === "muted" && "border-border text-muted-foreground",
          )}
        >
          <p>{notice.text}</p>
          {index === 0 && outcome?.traceId ? (
            <p className="mt-0.5 text-muted-foreground">
              Mã tra cứu <span className="font-mono">{outcome.traceId}</span>
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function candidateDetails(candidate: PatientCandidate): string {
  return [
    candidate.gender ? genderLabel(candidate.gender) : null,
    candidate.birth_date ? `sinh ${candidate.birth_date}` : null,
    candidate.phone ? `SĐT ${candidate.phone}` : null,
    candidate.identifier ? `mã ${candidate.identifier}` : null,
  ]
    .filter(Boolean)
    .join(", ");
}

function PatientChoice({
  choice,
  disabled,
  onSelect,
}: {
  choice: NonNullable<MessageView["patientChoice"]>;
  disabled: boolean;
  onSelect: (candidate: PatientCandidate, pendingQuestion: string | null) => void;
}) {
  return (
    <div className="mt-3">
      <p className="mb-1.5 text-xs text-muted-foreground">Chọn bệnh nhân để tiếp tục:</p>
      {choice.candidates.length > 0 ? (
        <ul className="overflow-hidden rounded-md border border-border bg-card">
          {choice.candidates.map((candidate) => (
            <li key={candidate.id} className="border-b border-border last:border-b-0">
              <button
                type="button"
                className="focus-ring w-full px-3 py-2.5 text-left transition-colors hover:bg-accent-soft disabled:opacity-60"
                disabled={disabled}
                onClick={() => onSelect(candidate, choice.pendingQuestion)}
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-foreground">{candidate.name || "Không rõ tên"}</span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">Patient/{candidate.id}</span>
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{candidateDetails(candidate) || "Chưa có thông tin bổ sung"}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-xs">{prettyJson(choice.raw)}</pre>
      )}
    </div>
  );
}

interface MessageBubbleProps {
  message: MessageView;
  sending: boolean;
  onSelectCandidate: (candidate: PatientCandidate, pendingQuestion: string | null) => void;
  onRate: (messageId: string, rating: number, comment: string) => Promise<void>;
  onRemoveRating: (messageId: string) => Promise<void>;
}

/** User questions sit in a tinted bubble on the right; answers read like a note, full width. */
export function MessageBubble({ message, sending, onSelectCandidate, onRate, onRemoveRating }: MessageBubbleProps) {
  if (message.role === "user") {
    return (
      <article className="flex justify-end">
        <div className="max-w-[80%] rounded-lg rounded-br-sm bg-accent-soft px-3.5 py-2.5 text-foreground">
          <p className="whitespace-pre-wrap break-words text-[15px] leading-7">{message.content}</p>
        </div>
      </article>
    );
  }

  const isError = message.role === "error";

  return (
    <article className="flex gap-3">
      <div className="pt-0.5">
        {isError ? <AlertCircle className="h-7 w-7 text-danger" aria-hidden /> : <BrandMark className="h-7 w-7" />}
      </div>
      <div className="min-w-0 flex-1">
        {message.pending ? (
          <p className="flex items-center gap-2 py-1 text-sm text-muted-foreground">
            <Spinner className="h-3.5 w-3.5 text-accent" />
            Đang tra cứu hồ sơ...
          </p>
        ) : (
          <p className={cn("whitespace-pre-wrap break-words text-[15px] leading-7", isError ? "text-danger" : "text-foreground")}>
            {message.content}
          </p>
        )}
        {!isError ? <ResponseNotices outcome={message.outcome} /> : null}
        {message.patientChoice ? <PatientChoice choice={message.patientChoice} disabled={sending} onSelect={onSelectCandidate} /> : null}
        {!message.pending ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {message.createdAt ? <time dateTime={message.createdAt}>{formatDateTime(message.createdAt)}</time> : null}
            {!isError && message.rateable ? (
              <MessageRating messageId={message.id} feedback={message.feedback ?? null} onRate={onRate} onRemove={onRemoveRating} />
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
