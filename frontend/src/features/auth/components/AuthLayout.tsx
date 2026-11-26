import { cn } from "@/shared/lib/cn";
import { BrandMark } from "@/shared/ui/BrandMark";

const ROLES = [
  { role: "Người dùng", scope: "Hỏi về hồ sơ sức khỏe của chính mình sau khi liên kết mã bệnh nhân." },
  { role: "Bác sĩ", scope: "Tra cứu và hỏi đáp trên hồ sơ của mọi bệnh nhân trong hệ thống." },
  { role: "Quản trị viên", scope: "Theo dõi vận hành, hạn mức, chi phí, nhật ký và sao lưu." },
];

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  /** Top-right control on the form side, e.g. sign out during onboarding. */
  action?: React.ReactNode;
}

/** Split screen shared by sign-in, registration, password reset and onboarding. */
export function AuthLayout({ title, subtitle, children, action }: AuthLayoutProps) {
  return (
    <main className="min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[minmax(22rem,5fr)_7fr]">
      <aside className="hidden flex-col justify-between bg-ink px-10 py-10 text-ink-foreground lg:flex">
        <div className="flex items-center gap-2.5">
          <BrandMark className="h-8 w-8" />
          <span className="text-base font-semibold text-white">Medical Chatbot</span>
        </div>

        <div className="max-w-sm">
          <p className="text-[28px] font-semibold leading-tight text-white">Hỏi đáp trên hồ sơ bệnh án FHIR, đúng phạm vi quyền của bạn.</p>
          <dl className="mt-10 grid gap-5 border-t border-white/10 pt-8">
            {ROLES.map((item) => (
              <div key={item.role}>
                <dt className="text-sm font-medium text-white">{item.role}</dt>
                <dd className="mt-0.5 text-sm leading-6 text-ink-muted">{item.scope}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="text-xs leading-5 text-ink-muted">Câu trả lời chỉ dựa trên dữ liệu hiện có và không thay thế tư vấn của bác sĩ.</p>
      </aside>

      <section className="flex min-h-screen flex-col px-5 py-8 sm:px-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 lg:invisible">
            <BrandMark className="h-7 w-7" />
            <span className="text-sm font-semibold">Medical Chatbot</span>
          </div>
          {action}
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">
            <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{subtitle}</p>
            <div className="mt-7">{children}</div>
          </div>
        </div>
      </section>
    </main>
  );
}

export function AuthCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-lg border border-border bg-card p-6 shadow-card", className)}>{children}</div>;
}
