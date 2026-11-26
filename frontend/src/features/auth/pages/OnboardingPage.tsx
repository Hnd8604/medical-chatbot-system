import { FormEvent, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Navigate, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { errorMessage } from "@/shared/api/client";
import { Button } from "@/shared/ui/Button";
import { Field, inputClass } from "@/shared/ui/Field";
import { Notice } from "@/shared/ui/Notice";
import { Spinner } from "@/shared/ui/Spinner";
import { authApi } from "../api";
import { useAuth, useSignedInUser } from "../AuthProvider";
import { AuthCard, AuthLayout } from "../components/AuthLayout";

function validate(patientId: string, birthDate: string, phone: string): string | null {
  if (!patientId.trim()) {
    return "Vui lòng nhập mã bệnh nhân.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate.trim())) {
    return "Ngày sinh phải có định dạng YYYY-MM-DD.";
  }
  if (!phone.trim()) {
    return "Vui lòng nhập số điện thoại.";
  }
  return null;
}

/** USER accounts prove which FHIR patient they are before they can chat. */
export function OnboardingPage() {
  const { logout, setUser } = useAuth();
  const user = useSignedInUser();
  const navigate = useNavigate();
  const [patientId, setPatientId] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [phone, setPhone] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const linkPatient = useMutation({
    mutationFn: () =>
      authApi.linkPatient({ patientId: patientId.trim(), birthDate: birthDate.trim(), phone: phone.trim() }),
    onSuccess: (linkedUser) => {
      setUser(linkedUser);
      navigate("/chat", { replace: true });
    },
  });

  if (user.role !== "USER" || !user.onboardingRequired) {
    return <Navigate to="/chat" replace />;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = validate(patientId, birthDate, phone);
    setValidationError(problem);
    if (!problem) {
      linkPatient.mutate();
    }
  }

  const error =
    validationError ??
    (linkPatient.isError
      ? errorMessage(linkPatient.error, "Không thể liên kết hồ sơ bệnh nhân. Vui lòng kiểm tra lại thông tin.")
      : null);

  return (
    <AuthLayout
      title="Liên kết hồ sơ bệnh nhân"
      subtitle="Nhập mã bệnh nhân, ngày sinh và số điện thoại như trên hồ sơ tại cơ sở khám. Sau khi xác minh, trợ lý chỉ trả lời về hồ sơ này."
      action={
        <Button type="button" variant="ghost" size="sm" onClick={() => void logout()}>
          <LogOut className="h-4 w-4" />
          Đăng xuất
        </Button>
      }
    >
      <AuthCard>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <Field label="Mã bệnh nhân" hint="Ví dụ: BN2026-00001 hoặc Patient/BN2026-00001.">
            <input
              className={inputClass()}
              value={patientId}
              onChange={(event) => setPatientId(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              required
            />
          </Field>
          <Field label="Ngày sinh">
            <input className={inputClass()} value={birthDate} onChange={(event) => setBirthDate(event.target.value)} type="date" required />
          </Field>
          <Field label="Số điện thoại">
            <input
              className={inputClass()}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              inputMode="tel"
              autoComplete="tel"
              required
            />
          </Field>

          {error ? <Notice>{error}</Notice> : null}

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={linkPatient.isPending}>
            {linkPatient.isPending ? <Spinner /> : null}
            Liên kết hồ sơ
          </Button>
        </form>
      </AuthCard>
      <p className="mt-4 text-sm text-muted-foreground">Đang đăng nhập với tài khoản {user.displayName || user.username}.</p>
    </AuthLayout>
  );
}
