import { ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { buttonVariants } from "@/shared/ui/Button";

export function ForbiddenPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <section className="w-full max-w-xl rounded-lg border border-border bg-card p-8 text-center shadow-card">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-lg bg-danger/10 text-danger">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-2xl font-semibold text-foreground">Bạn không thể truy cập trang này</h1>
        <p className="mt-3 text-muted-foreground">
          Khu vực này chỉ dành cho quản trị viên. Hãy quay lại trang chat hoặc đăng nhập bằng tài khoản phù hợp.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/chat" className={buttonVariants({ variant: "primary" })}>
            Quay về chat
          </Link>
          <Link to="/usage" className={buttonVariants({ variant: "secondary" })}>
            Xem mức sử dụng
          </Link>
        </div>
      </section>
    </main>
  );
}
