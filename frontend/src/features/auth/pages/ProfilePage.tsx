import { FormEvent, useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { errorMessage } from "@/shared/api/client";
import { Button } from "@/shared/ui/Button";
import { Field, inputClass } from "@/shared/ui/Field";
import { Notice } from "@/shared/ui/Notice";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Spinner } from "@/shared/ui/Spinner";
import { authApi } from "../api";
import { useAuth, useSignedInUser } from "../AuthProvider";
import { ChangePasswordForm } from "../components/ChangePasswordForm";
import { roleLabel } from "../labels";

/** Settings row: what the section is for on the left, its form on the right. */
function SettingsSection({ id, title, description, children }: { id?: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-20 gap-4 border-b border-border py-8 first:pt-0 last:border-b-0 lg:grid-cols-[18rem_minmax(0,32rem)] lg:gap-10">
      <div>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      <div className="rounded-lg border border-border bg-card p-5 shadow-card">{children}</div>
    </section>
  );
}

function ProfileForm() {
  const { setUser } = useAuth();
  const user = useSignedInUser();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [email, setEmail] = useState(user.email ?? "");

  const updateProfile = useMutation({
    mutationFn: () => authApi.updateProfile({ displayName: displayName, email }),
    onSuccess: setUser,
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateProfile.mutate();
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {updateProfile.isError ? (
        <Notice>{errorMessage(updateProfile.error, "Không thể cập nhật thông tin. Vui lòng thử lại.")}</Notice>
      ) : null}
      {updateProfile.isSuccess ? <Notice tone="success">Đã lưu thông tin cá nhân.</Notice> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tên đăng nhập">
          <input className={inputClass()} value={user.username} type="text" disabled />
        </Field>
        <Field label="Vai trò">
          <input className={inputClass()} value={roleLabel(user.role)} type="text" disabled />
        </Field>
      </div>
      <Field label="Tên hiển thị">
        <input
          className={inputClass()}
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          minLength={2}
          maxLength={100}
          autoComplete="name"
          required
        />
      </Field>
      <Field label="Email" hint="Dùng để nhận mã khi bạn quên mật khẩu.">
        <input
          className={inputClass()}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          type="email"
          autoComplete="email"
          required
        />
      </Field>
      <Button type="submit" variant="primary" disabled={updateProfile.isPending}>
        {updateProfile.isPending ? <Spinner /> : null}
        Lưu thay đổi
      </Button>
    </form>
  );
}

export function ProfilePage() {
  const { hash } = useLocation();

  // /change-password redirects here with #password.
  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }
  }, [hash]);

  return (
    <>
      <PageHeader title="Tài khoản" description="Thông tin cá nhân và mật khẩu đăng nhập của bạn." />
      <SettingsSection title="Thông tin cá nhân" description="Tên hiển thị xuất hiện trong lời chào và trên các bản xuất lịch sử hội thoại.">
        <ProfileForm />
      </SettingsSection>
      <SettingsSection
        id="password"
        title="Mật khẩu"
        description="Sau khi đổi mật khẩu, mọi phiên đăng nhập sẽ kết thúc và bạn cần đăng nhập lại bằng mật khẩu mới."
      >
        <ChangePasswordForm />
      </SettingsSection>
    </>
  );
}
