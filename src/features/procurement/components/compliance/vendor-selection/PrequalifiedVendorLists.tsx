"use client";

/**
 * Prequalified vendor lists (Manual 4.19): the vendor selection committee submits its report and
 * list to management, who approve it or return it for changes. Suppliers a committee member
 * approves in the prequalification review are added to the committee's open list automatically.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ListChecks, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LoadingSpinner } from "@/components/Loading";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  PrequalifiedVendorList,
  problemsOf,
  useEoiOptions,
  useFinancialYearOptions,
  usePrequalifiedVendorListAction,
  usePrequalifiedVendorLists,
  useProcurementRole,
  useSavePrequalifiedVendorList,
  useVendorOptions,
  useVendorSelectionCommittees,
} from "@/features/procurement/controllers/complianceController";
import { Field, InfoNote, PolicyProblems, ReasonButton, SectionCard, StatusBadge, fmtDate, inputClass } from "../ComplianceUi";
import PickList from "./PickList";

function ListDialog({ list, onClose }: { list: PrequalifiedVendorList | null; onClose: () => void }) {
  const { data: committees = [] } = useVendorSelectionCommittees();
  const { data: vendors = [] } = useVendorOptions();
  const { data: years = [] } = useFinancialYearOptions();
  const { data: eois = [] } = useEoiOptions();
  const save = useSavePrequalifiedVendorList();
  const [title, setTitle] = useState(list?.title || "");
  const [committee, setCommittee] = useState(list?.committee || "");
  const [year, setYear] = useState(list?.financial_year || "");
  const [eoi, setEoi] = useState(list?.eoi || "");
  const [chosen, setChosen] = useState<string[]>(list?.vendors || []);
  const [report, setReport] = useState(list?.report || "");
  const [reportUrl, setReportUrl] = useState(list?.report_document || "");
  const [file, setFile] = useState<File | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const approvedCommittees = committees.filter((c) => c.status === "APPROVED");
  const vendorOptions = useMemo(
    () => vendors.map((v) => ({ value: v.id, label: v.company_name, hint: v.status })),
    [vendors]
  );

  const onSave = async () => {
    setProblems([]);
    if (!title.trim()) return setProblems(["Give the list a title."]);
    if (!committee) return setProblems(["Choose the vendor selection committee that prepared the list."]);
    const payload: Record<string, any> = {
      title: title.trim(),
      committee,
      financial_year: year || null,
      eoi: eoi || null,
      vendors: chosen,
      report: report.trim() || null,
      report_document: reportUrl.trim() || null,
    };
    if (file) payload.report_file = file;
    try {
      await save.mutateAsync({ id: list?.id, payload });
      toast.success("List saved.");
      onClose();
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{list ? "Edit prequalified vendor list" : "New prequalified vendor list"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <PolicyProblems problems={problems} title="The list was not saved" />
          <Field label="Title" required>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field
            label="Vendor selection committee"
            required
            help="Only committees management has approved are listed (Manual 4.19)."
          >
            <select className={inputClass} value={committee} onChange={(e) => setCommittee(e.target.value)}>
              <option value="">Choose the committee</option>
              {approvedCommittees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          {approvedCommittees.length === 0 && (
            <InfoNote>
              No approved committee yet. <Link className="underline" href="/dashboard/procurement/compliance/vendor-selection-committees">Set one up</Link> and have
              management approve it first.
            </InfoNote>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Financial year">
              <select className={inputClass} value={year} onChange={(e) => setYear(e.target.value)}>
                <option value="">None</option>
                {years.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.year}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Expression of Interest">
              <select className={inputClass} value={eoi} onChange={(e) => setEoi(e.target.value)}>
                <option value="">None</option>
                {eois.map((x: any) => (
                  <option key={x.id} value={x.id}>
                    {x.eoi_number ? `${x.eoi_number} - ` : ""}
                    {x.name || x.title || x.id}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Prequalified suppliers" required>
            <PickList options={vendorOptions} value={chosen} onChange={setChosen} placeholder="Search suppliers" />
          </Field>
          <Field label="Committee's report" help="The report or a document is needed before the list can be submitted (Manual 4.19).">
            <Textarea rows={4} value={report} onChange={(e) => setReport(e.target.value)} />
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Report document (upload)">
              <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm" />
            </Field>
            <Field label="Or a link to the report">
              <Input value={reportUrl} onChange={(e) => setReportUrl(e.target.value)} placeholder="https://" />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={onSave} disabled={save.isPending}>
              {save.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function PrequalifiedVendorLists() {
  const { data = [], isLoading, error } = usePrequalifiedVendorLists();
  const { data: committees = [] } = useVendorSelectionCommittees();
  const role = useProcurementRole();
  const act = usePrequalifiedVendorListAction();
  const [editing, setEditing] = useState<PrequalifiedVendorList | null | undefined>(undefined);
  const [problems, setProblems] = useState<string[]>([]);
  const [comments, setComments] = useState<Record<string, string>>({});

  const run = async (l: PrequalifiedVendorList, action: string, payload?: Record<string, any>) => {
    setProblems([]);
    try {
      const res = await act.mutateAsync({ id: l.id, action, payload });
      toast.success(res.message || "Done.");
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  return (
    <div className="space-y-5 p-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Prequalified vendor lists</h1>
          <p className="text-sm text-gray-500">
            The vendor selection committee submits its report and list; management approves it or returns it for changes
            (Manual 4.19).
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/procurement/compliance/vendor-selection-committees">
            <Button variant="outline">Committees</Button>
          </Link>
          <Button className="gap-2" onClick={() => setEditing(null)}>
            <Plus size={16} /> New list
          </Button>
        </div>
      </div>

      <PolicyProblems problems={problems} title="The action was refused" onDismiss={() => setProblems([])} />

      {isLoading ? (
        <LoadingSpinner />
      ) : error ? (
        <p className="text-sm text-red-700">{(error as Error).message}</p>
      ) : data.length === 0 ? (
        <p className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500">No list yet.</p>
      ) : (
        <div className="space-y-4">
          {data.map((l) => {
            const committee = committees.find((c) => c.id === l.committee);
            const isMember = !!role.userId && !!committee?.members?.includes(role.userId);
            const editable = l.status === "DRAFT" || l.status === "RETURNED";
            const note = comments[l.id] || "";
            const submitReason = !editable
              ? null
              : committee && !isMember
              ? "A member of the vendor selection committee submits its list (Manual 4.19)."
              : !(l.report || l.report_document)
              ? "Attach the committee's report first (Manual 4.19)."
              : !l.vendors?.length
              ? "The list has no suppliers."
              : null;
            const decideReason =
              l.status !== "SUBMITTED"
                ? "Only a submitted list can be decided."
                : !role.isManagement
                ? "Management approves the prequalified vendor list (Manual 4.19)."
                : null;
            return (
              <SectionCard
                key={l.id}
                title={
                  <span className="flex items-center gap-2">
                    <ListChecks size={16} /> {l.title}
                  </span>
                }
                subtitle={`${l.committee_name || committee?.name || "Committee"}${l.submitted_at ? `; submitted ${fmtDate(l.submitted_at)}` : ""}${l.approved_at ? `; approved ${fmtDate(l.approved_at)}` : ""}`}
                actions={<StatusBadge status={l.status} />}
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Suppliers ({l.vendor_names?.length || 0})</p>
                    <ul className="flex flex-wrap gap-1.5">
                      {(l.vendor_names || []).map((v, i) => (
                        <li key={i} className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-800">
                          {v}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-1 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Report</p>
                    {l.report ? <p className="whitespace-pre-wrap text-gray-800">{l.report}</p> : <p className="text-gray-500">No report text.</p>}
                    {l.report_document && (
                      <a href={l.report_document} target="_blank" rel="noreferrer" className="text-blue-700 underline">
                        Report document
                      </a>
                    )}
                    {l.decision_comments && (
                      <p className="mt-2 rounded-md bg-amber-50 p-2 text-amber-900">Management: {l.decision_comments}</p>
                    )}
                  </div>
                </div>
                <div className="mt-4 space-y-3">
                  {l.status === "SUBMITTED" && (
                    <Textarea
                      rows={2}
                      placeholder="Comments (required to return the list)"
                      value={note}
                      onChange={(e) => setComments((c) => ({ ...c, [l.id]: e.target.value }))}
                    />
                  )}
                  <div className="flex flex-wrap gap-3">
                    {editable && (
                      <>
                        <Button variant="outline" size="sm" onClick={() => setEditing(l)}>
                          Edit
                        </Button>
                        <ReasonButton size="sm" disabledReason={submitReason} onClick={() => run(l, "submit")} disabled={act.isPending}>
                          Submit to management
                        </ReasonButton>
                      </>
                    )}
                    {l.status === "SUBMITTED" && (
                      <>
                        <ReasonButton
                          size="sm"
                          className="bg-green-700 hover:bg-green-800"
                          disabledReason={decideReason}
                          onClick={() => run(l, "approve", { comments: note })}
                          disabled={act.isPending}
                        >
                          Approve
                        </ReasonButton>
                        <ReasonButton
                          size="sm"
                          variant="outline"
                          disabledReason={decideReason || (!note.trim() ? "Say what the committee should change." : null)}
                          onClick={() => run(l, "return", { comments: note })}
                          disabled={act.isPending}
                        >
                          Return to the committee
                        </ReasonButton>
                      </>
                    )}
                  </div>
                </div>
              </SectionCard>
            );
          })}
        </div>
      )}

      {editing !== undefined && <ListDialog key={editing?.id || "new"} list={editing} onClose={() => setEditing(undefined)} />}
    </div>
  );
}
