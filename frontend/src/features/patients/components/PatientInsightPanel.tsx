import { useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/Button";
import { inputClass } from "@/shared/ui/Field";
import { Spinner } from "@/shared/ui/Spinner";
import {
  ageInYears,
  codeText,
  genderLabel,
  patientBirthDate,
  patientIdentifier,
  patientName,
  patientPhone,
  resourceDetail,
  resourceWhen,
  shortDate,
} from "../fhir";
import type { PatientPanelState } from "../hooks";
import type { ClinicalResourceKind, FhirResource } from "../types";

const COLLAPSED_ROWS = 4;

/** The record in the order a clinician reads a summary: problems, treatment, measurements, visits. */
const RECORD_SECTIONS: Array<{ kind: ClinicalResourceKind; title: string; key: "conditions" | "medications" | "observations" | "encounters" }> = [
  { kind: "condition", title: "Chẩn đoán", key: "conditions" },
  { kind: "medication", title: "Thuốc đang dùng", key: "medications" },
  { kind: "observation", title: "Chỉ số gần đây", key: "observations" },
  { kind: "encounter", title: "Lần khám gần đây", key: "encounters" },
];

/** Name, record id and demographics: the header of the chart. */
function ChartBand({ patient }: { patient: FhirResource }) {
  const birthDate = patientBirthDate(patient);
  const age = ageInYears(birthDate);
  const facts = [
    { label: "Giới tính, tuổi", value: [genderLabel(patient.gender), age !== null ? `${age} tuổi` : null].filter(Boolean).join(", ") },
    { label: "Ngày sinh", value: shortDate(birthDate) || "-" },
    { label: "Điện thoại", value: patientPhone(patient) || "-" },
    { label: "Mã định danh", value: patientIdentifier(patient) || "-" },
  ];

  return (
    <section className="border-b border-border bg-accent-soft/60 px-4 pb-4 pt-4">
      <p className="text-xl font-semibold leading-snug text-foreground">{patientName(patient)}</p>
      {patient.id ? <p className="mt-0.5 font-mono text-xs text-muted-foreground">Patient/{patient.id}</p> : null}
      <dl className="mt-3 grid grid-cols-2 overflow-hidden rounded-md border border-accent/15 bg-card">
        {facts.map((fact, index) => (
          <div key={fact.label} className={cn("min-w-0 px-3 py-2", index % 2 === 1 && "border-l border-border", index > 1 && "border-t border-border")}>
            <dt className="text-xs text-muted-foreground">{fact.label}</dt>
            <dd className="mt-0.5 truncate text-sm font-medium text-foreground" title={fact.value}>
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function RecordSection({ title, kind, items }: { title: string; kind: ClinicalResourceKind; items: FhirResource[] }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0, COLLAPSED_ROWS);
  const hidden = items.length - visible.length;

  return (
    <section className="border-b border-border px-4 py-3.5 last:border-b-0">
      <h3 className="flex items-baseline justify-between text-sm font-semibold text-foreground">
        {title}
        <span className="text-xs font-normal tabular-nums text-muted-foreground">{items.length}</span>
      </h3>
      {items.length === 0 ? (
        <p className="mt-1.5 text-sm text-muted-foreground">Không có bản ghi.</p>
      ) : (
        <ul className="mt-2 grid gap-2.5">
          {visible.map((item, index) => {
            // Conditions and visits carry only a date; observations a value, medications a dosage.
            const when = resourceWhen(item);
            const detail = kind === "observation" || kind === "medication" ? resourceDetail(item, kind) : "";
            return (
              <li key={`${item.resourceType}-${item.id || index}`} className="text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 font-medium text-foreground">{codeText(item)}</span>
                  {kind === "observation" ? <span className="shrink-0 font-semibold tabular-nums text-foreground">{detail}</span> : null}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{kind === "observation" ? when || "-" : [detail, when].filter(Boolean).join(", ")}</p>
              </li>
            );
          })}
        </ul>
      )}
      {hidden > 0 || expanded ? (
        <button type="button" className="focus-ring mt-2 rounded text-xs font-medium text-accent hover:underline" onClick={() => setExpanded((value) => !value)}>
          {expanded ? "Thu gọn" : `Xem thêm ${hidden} bản ghi`}
        </button>
      ) : null}
    </section>
  );
}

function PatientSearch({ panel }: { panel: PatientPanelState }) {
  return (
    <div className="border-b border-border px-4 py-3">
      <form
        className="flex gap-2"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          panel.submitSearch();
        }}
      >
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            className={inputClass("h-9 pl-9")}
            value={panel.searchTerm}
            onChange={(event) => panel.changeSearchTerm(event.target.value)}
            placeholder="Tên, số điện thoại hoặc ngày sinh"
            aria-label="Tìm bệnh nhân"
            spellCheck={false}
          />
        </div>
        <Button type="submit" size="sm" className="h-9" disabled={panel.searching || !panel.searchTerm.trim()}>
          {panel.searching ? <Spinner className="h-3.5 w-3.5" /> : null}
          Tìm
        </Button>
      </form>
      {panel.searchResults.length > 0 ? (
        <ul className="mt-2 overflow-hidden rounded-md border border-border">
          {panel.searchResults.map((patient) => (
            <li key={patient.id} className="border-b border-border last:border-b-0">
              <button
                type="button"
                className="focus-ring flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/60"
                onClick={() => panel.selectPatient(patient.id)}
              >
                <span className="min-w-0 truncate text-sm font-medium">{patientName(patient)}</span>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">{patient.id}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

interface PatientInsightPanelProps {
  staff: boolean;
  panel: PatientPanelState;
  /** Shown for USER accounts until their linked record has loaded. */
  fallbackPatient: FhirResource | null;
  /** Renders a close button, for the drawer on small screens. */
  onClose?: () => void;
  className?: string;
}

/** The record the conversation is about: any patient for staff, the user's own record otherwise. */
export function PatientInsightPanel({ staff, panel, fallbackPatient, onClose, className }: PatientInsightPanelProps) {
  const { profile } = panel;
  const patient = profile.patient ?? (staff ? null : fallbackPatient);

  return (
    <aside className={cn("flex min-h-0 flex-col bg-card", className)} aria-label={staff ? "Hồ sơ bệnh nhân" : "Hồ sơ của tôi"}>
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border px-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          {staff ? "Hồ sơ bệnh nhân" : "Hồ sơ của tôi"}
          {panel.loadingProfile ? <Spinner className="h-3.5 w-3.5 text-accent" /> : null}
        </h2>
        {onClose ? (
          <Button type="button" variant="ghost" size="icon" className="-mr-2" onClick={onClose} aria-label="Đóng hồ sơ">
            <X className="h-4 w-4" />
          </Button>
        ) : null}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {staff ? <PatientSearch panel={panel} /> : null}

        {patient ? (
          <>
            <ChartBand patient={patient} />
            {RECORD_SECTIONS.map((section) => (
              <RecordSection key={section.key} title={section.title} kind={section.kind} items={profile[section.key]} />
            ))}
          </>
        ) : (
          <div className="px-4 py-8 text-sm leading-6 text-muted-foreground">
            {panel.loadingProfile ? (
              "Đang tải hồ sơ..."
            ) : staff ? (
              <>
                <p className="font-medium text-foreground">Chưa chọn bệnh nhân</p>
                <p className="mt-1">
                  Tìm bệnh nhân ở ô phía trên, hoặc hỏi trợ lý về một người cụ thể. Khi đã chọn, các câu hỏi tiếp theo chỉ áp dụng cho
                  bệnh nhân đó.
                </p>
              </>
            ) : (
              "Không tải được hồ sơ của bạn. Hãy thử tải lại trang."
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
