"use client";

/**
 * Vendor selection committees (Manual 4.19): management approves a committee of at least five
 * staff, who prequalify suppliers after the Expression of Interest. Only members of an approved
 * committee can approve a supplier's prequalification.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingSpinner } from "@/components/Loading";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  VENDOR_SELECTION_COMMITTEE_MIN,
  VendorSelectionCommittee,
  problemsOf,
  staffName,
  useEoiOptions,
  useFinancialYearOptions,
  useProcurementRole,
  useSaveVendorSelectionCommittee,
  useStaffOptions,
  useVendorSelectionCommitteeAction,
  useVendorSelectionCommittees,
} from "@/features/procurement/controllers/complianceController";
import { Field, InfoNote, PolicyProblems, ReasonButton, SectionCard, StatusBadge, fmtDate, inputClass } from "../ComplianceUi";
import PickList from "./PickList";

function CommitteeDialog({
  open,
  onOpenChange,
  committee,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  committee?: VendorSelectionCommittee | null;
}) {
  const { data: staff = [] } = useStaffOptions();
  const { data: years = [] } = useFinancialYearOptions();
  const { data: eois = [] } = useEoiOptions();
  const save = useSaveVendorSelectionCommittee();
  const [name, setName] = useState(committee?.name || "");
  const [year, setYear] = useState(committee?.financial_year || "");
  const [eoi, setEoi] = useState(committee?.eoi || "");
  const [members, setMembers] = useState<string[]>(committee?.members || []);
  const [problems, setProblems] = useState<string[]>([]);
  const changedMembers =
    !!committee && (members.length !== committee.members.length || members.some((m) => !committee.members.includes(m)));

  const staffOptions = useMemo(
    () =>
      staff.map((u) => ({
        value: u.id,
        label: staffName(u),
        hint: [u?.position?.name ?? u?.position, u?.department?.name ?? u?.department].filter((x) => typeof x === "string" && x).join(", "),
      })),
    [staff]
  );

  const onSave = async () => {
    setProblems([]);
    if (!name.trim()) return setProblems(["Give the committee a name."]);
    if (members.length < VENDOR_SELECTION_COMMITTEE_MIN)
      return setProblems([
        `Choose at least ${VENDOR_SELECTION_COMMITTEE_MIN} staff: the vendor selection committee has at least ${VENDOR_SELECTION_COMMITTEE_MIN} members (Manual 4.19).`,
      ]);
    try {
      await save.mutateAsync({
        id: committee?.id,
        payload: { name: name.trim(), financial_year: year || null, eoi: eoi || null, members },
      });
      toast.success(committee ? "Committee saved." : "Committee created. Management approves it once it has at least five members.");
      onOpenChange(false);
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{committee ? "Edit vendor selection committee" : "New vendor selection committee"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <PolicyProblems problems={problems} title="The committee was not saved" />
          <Field label="Name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Vendor selection committee 2027" />
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Financial year" help="Leave blank for a standing committee.">
              <select className={inputClass} value={year} onChange={(e) => setYear(e.target.value)}>
                <option value="">Any year</option>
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
          <Field
            label="Members"
            required
            help={`At least ${VENDOR_SELECTION_COMMITTEE_MIN} staff (Manual 4.19).`}
            error={members.length > 0 && members.length < VENDOR_SELECTION_COMMITTEE_MIN ? `${members.length} chosen; management can only approve a committee of at least ${VENDOR_SELECTION_COMMITTEE_MIN}.` : null}
          >
            <PickList options={staffOptions} value={members} onChange={setMembers} placeholder="Search staff" />
          </Field>
          {committee?.status === "APPROVED" && changedMembers && (
            <InfoNote>Changing the members sends the committee back to management for approval (Manual 4.14, 4.19).</InfoNote>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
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

export default function VendorSelectionCommittees() {
  const { data = [], isLoading, error } = useVendorSelectionCommittees();
  const role = useProcurementRole();
  const act = useVendorSelectionCommitteeAction();
  const [editing, setEditing] = useState<VendorSelectionCommittee | null | undefined>(undefined);
  const [problems, setProblems] = useState<string[]>([]);

  const approve = async (c: VendorSelectionCommittee) => {
    setProblems([]);
    try {
      const res = await act.mutateAsync({ id: c.id, action: "approve" });
      toast.success(res.message || "Committee approved.");
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  return (
    <div className="space-y-5 p-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Vendor selection committees</h1>
          <p className="text-sm text-gray-500">
            Management approves a committee of at least {VENDOR_SELECTION_COMMITTEE_MIN} staff; its members prequalify
            suppliers after the Expression of Interest and submit the prequalified vendor list (Manual 4.19).
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/procurement/compliance/prequalified-vendor-lists">
            <Button variant="outline">Prequalified vendor lists</Button>
          </Link>
          <Button className="gap-2" onClick={() => setEditing(null)}>
            <Plus size={16} /> New committee
          </Button>
        </div>
      </div>

      <PolicyProblems problems={problems} title="The action was refused" onDismiss={() => setProblems([])} />

      {isLoading ? (
        <LoadingSpinner />
      ) : error ? (
        <p className="text-sm text-red-700">{(error as Error).message}</p>
      ) : data.length === 0 ? (
        <p className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500">No committee yet.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.map((c) => {
            const n = c.members?.length || 0;
            const approveReason =
              c.status === "APPROVED"
                ? null
                : !role.isManagement
                ? "Management approves the vendor selection committee (Manual 4.19)."
                : n < VENDOR_SELECTION_COMMITTEE_MIN
                ? `It has ${n} member${n === 1 ? "" : "s"}; at least ${VENDOR_SELECTION_COMMITTEE_MIN} are needed (Manual 4.19).`
                : null;
            return (
              <SectionCard
                key={c.id}
                title={
                  <span className="flex items-center gap-2">
                    <Users size={16} /> {c.name}
                  </span>
                }
                subtitle={c.approved_at ? `Approved by ${c.approved_by_name || "management"} on ${fmtDate(c.approved_at)}` : "Awaiting management approval"}
                actions={<StatusBadge status={c.status} />}
              >
                <p className="mb-2 text-sm text-gray-600">
                  {n} member{n === 1 ? "" : "s"}
                  {n < VENDOR_SELECTION_COMMITTEE_MIN && <span className="text-amber-700"> (at least {VENDOR_SELECTION_COMMITTEE_MIN} needed)</span>}
                </p>
                <ul className="mb-4 flex flex-wrap gap-1.5">
                  {(c.member_names || []).map((m, i) => (
                    <li key={i} className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-800">
                      {m}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-3">
                  <Button variant="outline" size="sm" onClick={() => setEditing(c)}>
                    Edit
                  </Button>
                  {c.status !== "APPROVED" && (
                    <ReasonButton size="sm" disabledReason={approveReason} onClick={() => approve(c)} disabled={act.isPending}>
                      Approve (management)
                    </ReasonButton>
                  )}
                </div>
              </SectionCard>
            );
          })}
        </div>
      )}

      {editing !== undefined && (
        <CommitteeDialog
          key={editing?.id || "new"}
          open
          committee={editing}
          onOpenChange={(o) => {
            if (!o) setEditing(undefined);
          }}
        />
      )}
    </div>
  );
}
