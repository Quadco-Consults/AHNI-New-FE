"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { FileText, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  APPLICATION_TONE,
  errorMessage,
  fmtDate,
  useAddApplicationDocuments,
  usePartnerApplication,
  type ApplicationDetail,
} from "@/features/partner-portal/api";
import { Loaded, PageHeader, Panel, Pill, applicationLabel } from "@/features/partner-portal/components/ui";

const STEPS = [
  { key: "SUBMITTED", label: "Received" },
  { key: "SHORTLISTED", label: "Shortlisted" },
  { key: "UNDER_ASSESSMENT", label: "Pre-award assessment" },
  { key: "AWARDED", label: "Awarded" },
];

const NEXT: Record<string, string> = {
  SUBMITTED: "AHNi will review applications after the closing date and contact shortlisted organisations.",
  SHORTLISTED: "Your organisation has been shortlisted. AHNi will contact you to arrange the pre-award assessment.",
  UNDER_ASSESSMENT: "AHNi is carrying out the pre-award assessment of your organisation.",
  AWARDED: "Congratulations. Your award, its payments and your financial reports are under Awards & reports.",
  REJECTED: "Thank you for applying. Your organisation was not selected for this sub-grant.",
};

const DETAIL_LABELS: [string, string][] = [
  ["organisation_name", "Organisation"],
  ["organisation_type", "Type"],
  ["address", "Address"],
  ["email", "E-mail"],
  ["phone_number", "Phone"],
  ["web_address", "Website"],
  ["principal_one_name", "Head of organisation"],
  ["principal_one_designaation", "Designation"],
  ["principal_two_name", "Second principal officer"],
  ["principal_two_designation", "Designation"],
  ["duns_number", "UEI / DUNS"],
  ["has_conflict_of_interest", "Conflict of interest declared"],
];

function Progress({ status }: { status: string }) {
  if (status === "REJECTED") return null;
  const at = STEPS.findIndex((s) => s.key === status);
  return (
    <ol className="grid grid-cols-4 gap-2">
      {STEPS.map((s, i) => (
        <li key={s.key} className="text-center">
          <div className={`h-1.5 rounded-full ${i <= at ? "bg-primary" : "bg-gray-200"}`} />
          <p className={`mt-2 text-xs ${i <= at ? "font-medium text-gray-900" : "text-gray-400"}`}>{s.label}</p>
        </li>
      ))}
    </ol>
  );
}

function AddDocuments({ app }: { app: ApplicationDetail }) {
  const add = useAddApplicationDocuments(app.id);
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  return (
    <form
      className="mt-4 flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center"
      onSubmit={(e) => {
        e.preventDefault();
        if (!file) return;
        const f = new FormData();
        f.append("documents", file);
        f.append("document_names", name.trim() || file.name);
        add.mutate(f, {
          onSuccess: () => {
            toast.success("Document added.");
            setName("");
            setFile(null);
          },
          onError: (er) => toast.error(errorMessage(er)),
        });
      }}
    >
      <Input className="sm:max-w-xs" placeholder="Document name" value={name} onChange={(e) => setName(e.target.value)} />
      <label className="flex flex-1 cursor-pointer items-center gap-2 truncate rounded-md border border-dashed px-3 py-2 text-sm text-gray-600 hover:border-primary">
        <Upload className="h-4 w-4 shrink-0" />
        <span className="truncate">{file ? file.name : "Choose file"}</span>
        <input type="file" className="sr-only" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.zip" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      </label>
      <Button type="submit" size="sm" disabled={!file || add.isPending}>
        {add.isPending ? "Uploading…" : "Add document"}
      </Button>
    </form>
  );
}

export default function PartnerApplicationPage() {
  const id = (useParams<{ id: string }>()?.id ?? "") as string;
  const q = usePartnerApplication(id);
  return (
    <Loaded q={q}>
      {(a) => (
        <>
          <PageHeader
            title={a.sub_grant.title}
            subtitle={
              <>
                Application ref. <span className="font-mono">{a.reference}</span> · submitted {fmtDate(a.submitted_on)}
              </>
            }
            back={{ href: "/partner-portal/applications", label: "Applications" }}
            actions={<Pill tone={APPLICATION_TONE[a.status]}>{applicationLabel(a.status, a.status_display)}</Pill>}
          />
          <div className="space-y-6">
            <Panel>
              <Progress status={a.status} />
              <p className="mt-4 text-sm text-gray-700">{NEXT[a.status]}</p>
              {a.award_id && (
                <Button asChild size="sm" className="mt-3">
                  <Link href={`/partner-portal/awards/${a.award_id}`}>Open the award</Link>
                </Button>
              )}
            </Panel>

            <Panel title="Documents">
              {a.documents.length === 0 ? (
                <p className="text-sm text-gray-500">No documents.</p>
              ) : (
                <ul className="divide-y">
                  {a.documents.map((d) => (
                    <li key={d.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <span className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-gray-400" />
                        {d.url ? (
                          <a href={d.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                            {d.name}
                          </a>
                        ) : (
                          d.name
                        )}
                      </span>
                      <span className="text-xs text-gray-500">{fmtDate(d.uploaded_on)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {a.can_add_documents ? (
                <AddDocuments app={a} />
              ) : (
                <p className="mt-4 border-t pt-4 text-xs text-gray-500">
                  Documents can be added until the closing date. After that, send anything AHNi asks for to grants@ahnigeria.org.
                </p>
              )}
            </Panel>

            <Panel title="Details you submitted">
              <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                {DETAIL_LABELS.filter(([k]) => a.details[k] !== "" && a.details[k] !== null && a.details[k] !== undefined).map(([k, label]) => (
                  <div key={k}>
                    <dt className="text-xs text-gray-500">{label}</dt>
                    <dd className="font-medium text-gray-900">
                      {typeof a.details[k] === "boolean" ? (a.details[k] ? "Yes" : "No") : String(a.details[k])}
                    </dd>
                  </div>
                ))}
              </dl>
            </Panel>
          </div>
        </>
      )}
    </Loaded>
  );
}
