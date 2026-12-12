"use client";
import { cbaBase, cbaRoute } from "@/features/procurement/utils/solicitationRoutes";

/**
 * Where a CBA stands against the procurement manual (GET cba/{id}/compliance/): its 4.22 band,
 * what still blocks review and approval, the evaluators' declarations, the committee minutes,
 * the open tender shortlist and the due diligence on the recommended supplier.
 *
 * An add-on to the CBA screen; it does not touch the CBA comparison table or its report.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ClipboardCheck, FileSignature, ListOrdered, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingSpinner } from "@/components/Loading";
import {
  problemsOf,
  useBidSubmission,
  useBuildCbaShortlist,
  useCbaCompliance,
  useCbaDeclarations,
  useProcurementRole,
  useUpdateCbaMinutes,
} from "@/features/procurement/controllers/complianceController";
import { BandDetails } from "../ProcurementBandPanel";
import { InfoNote, OkNote, PolicyProblems, ReasonButton, SectionCard, StatusBadge, fmtDateTime } from "../ComplianceUi";
import { DeclarationDialog } from "./CbaDeclaration";
import { SupplierDueDiligenceSummary } from "../due-diligence/DueDiligenceList";
import { LinkedJustifications } from "../justifications/JustificationList";

export default function CbaCompliancePanel({
  cbaId,
  cba,
  tenderType,
  purchaseRequestId,
  solicitationId,
  refusal,
  onDismissRefusal,
}: {
  cbaId: string;
  cba?: any;
  tenderType?: string | null;
  purchaseRequestId?: string | null;
  solicitationId?: string | null;
  /** problems[] from a refused submit_for_review / approve */
  refusal?: string[] | null;
  onDismissRefusal?: () => void;
}) {
  const role = useProcurementRole();
  const { data: c, isLoading, error } = useCbaCompliance(cbaId);
  const { data: declarations = [] } = useCbaDeclarations(cbaId);
  const shortlist = useBuildCbaShortlist(cbaId);
  const minutes = useUpdateCbaMinutes(cbaId);
  const { data: bid } = useBidSubmission(cba?.selected_bid_submission);
  const [signing, setSigning] = useState(false);
  const [minutesUrl, setMinutesUrl] = useState<string>(cba?.minutes_document || "");
  const [problems, setProblems] = useState<string[]>([]);
  const [shortlistNote, setShortlistNote] = useState<string | null>(null);

  useEffect(() => {
    setMinutesUrl(cba?.minutes_document || "");
  }, [cba?.minutes_document]);

  if (isLoading) {
    return (
      <SectionCard title="Procurement compliance">
        <LoadingSpinner />
      </SectionCard>
    );
  }
  if (error || !c) {
    return (
      <SectionCard title="Procurement compliance">
        <p className="text-sm text-red-700">{(error as Error)?.message || "The compliance check could not be loaded."}</p>
      </SectionCard>
    );
  }

  const band = c.band;
  const status = String(cba?.status || "").toUpperCase();
  const pending = status === "PENDING";
  const approvalOnly = c.approval_problems.filter((p) => !c.review_problems.includes(p));
  const mine = declarations.find((d) => d.user === role.userId);
  const signedCount = declarations.filter((d) => d.signed && !d.has_conflict).length;
  const openTender = String(tenderType || "").toUpperCase() === "NATIONAL OPEN TENDER";
  const vendor = bid?.vendor && typeof bid.vendor === "object" ? bid.vendor : null;
  const vendorId = vendor?.id || (typeof bid?.vendor === "string" ? bid.vendor : null);

  const saveMinutes = async () => {
    setProblems([]);
    const v = minutesUrl.trim();
    if (v && !/^https?:\/\//i.test(v)) {
      setProblems(["Give the minutes as a web link starting with http:// or https://."]);
      return;
    }
    try {
      await minutes.mutateAsync(v || null);
      toast.success(v ? "Minutes attached." : "Minutes removed.");
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  const buildShortlist = async () => {
    setProblems([]);
    try {
      const res = await shortlist.mutateAsync();
      setShortlistNote(res.message);
      toast.success(res.message);
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  return (
    <div className="space-y-4">
      <PolicyProblems
        problems={refusal}
        title="The CBA was not moved on: these points of the procurement manual are not met"
        onDismiss={onDismissRefusal}
      />
      <SectionCard
        title={
          <span className="flex items-center gap-2">
            <ClipboardCheck size={18} /> Procurement compliance (Manual chapter 4)
          </span>
        }
        subtitle="Checked by the system before the CBA can go to review and before it can be approved."
        actions={
          <>
            <StatusBadge status={c.ready_for_review ? "APPROVED" : "PENDING"} label={c.ready_for_review ? "Ready for review" : "Not ready for review"} />
            <StatusBadge status={c.ready_for_approval ? "APPROVED" : "PENDING"} label={c.ready_for_approval ? "Ready for approval" : "Not ready for approval"} />
          </>
        }
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            {band ? (
              <BandDetails band={{ ...band, has_approved_exception: c.has_approved_exception }} compact />
            ) : (
              <p className="text-sm text-gray-600">No procurement band: the solicitation has no purchase request.</p>
            )}
            <dl className="grid grid-cols-3 gap-3 text-center text-sm">
              <div className="rounded-lg bg-gray-50 p-2">
                <dt className="text-xs text-gray-500">Submitted bids</dt>
                <dd className="text-lg font-semibold">
                  {c.submitted_bids}
                  {band && band.method !== "REFER_TO_HEAD_OFFICE" && <span className="text-xs font-normal text-gray-500"> / {band.min_quotations} min.</span>}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 p-2">
                <dt className="text-xs text-gray-500">Committee</dt>
                <dd className="text-lg font-semibold">
                  {c.committee_size}
                  {band?.committee_min ? <span className="text-xs font-normal text-gray-500"> / {band.committee_sizes?.length ? band.committee_sizes.join(" or ") : `${band.committee_min}+`}</span> : null}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 p-2">
                <dt className="text-xs text-gray-500">Declarations</dt>
                <dd className="text-lg font-semibold">
                  {signedCount}
                  <span className="text-xs font-normal text-gray-500"> / {declarations.length}</span>
                </dd>
              </div>
            </dl>
          </div>
          <div className="space-y-3">
            {c.review_problems.length === 0 && approvalOnly.length === 0 ? (
              <OkNote>Nothing is missing: the CBA meets the manual for review and approval.</OkNote>
            ) : (
              <>
                {c.review_problems.length > 0 && (
                  <PolicyProblems tone="warning" title="Still missing before review" problems={c.review_problems} />
                )}
                {approvalOnly.length > 0 && (
                  <PolicyProblems tone="warning" title="Also needed before approval" problems={approvalOnly} />
                )}
              </>
            )}
          </div>
        </div>
      </SectionCard>

      <PolicyProblems problems={problems} title="The change was refused" onDismiss={() => setProblems([])} />

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title={
            <span className="flex items-center gap-2">
              <FileSignature size={16} /> Non-disclosure / conflict-of-interest declarations
            </span>
          }
          subtitle={band && !band.nda_required ? "Not required in this band." : "Every committee member and the analysing officer signs before evaluating bids (Manual 4.5.1, 4.14, 4.22)."}
          actions={
            mine && !mine.signed ? (
              <Button size="sm" onClick={() => setSigning(true)}>
                Sign my declaration
              </Button>
            ) : undefined
          }
        >
          {declarations.length === 0 ? (
            <p className="text-sm text-gray-500">No evaluators on this CBA yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100 text-sm">
              {declarations.map((d) => (
                <li key={d.user} className="flex items-start justify-between gap-3 py-2">
                  <div>
                    <p className="font-medium text-gray-900">{d.name}</p>
                    {d.declared_at && <p className="text-xs text-gray-500">Signed {fmtDateTime(d.declared_at)}</p>}
                    {d.has_conflict && <p className="text-xs text-red-700">Conflict: {d.conflict_details || "declared"}. Must be replaced (Manual 4.14 b).</p>}
                  </div>
                  {d.has_conflict ? (
                    <StatusBadge status="REJECTED" label="Conflict declared" />
                  ) : d.signed ? (
                    <StatusBadge status="APPROVED" label="Signed" />
                  ) : (
                    <StatusBadge status="PENDING" label="Not signed" />
                  )}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title={
            <span className="flex items-center gap-2">
              <ScrollText size={16} /> Committee minutes
            </span>
          }
          subtitle={
            band?.minutes_required
              ? "Required: attach the signed minutes of the procurement committee before approval (Manual 4.10.11, 4.22)."
              : "Not required in this band; attach them if the committee met."
          }
        >
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                value={minutesUrl}
                onChange={(e) => setMinutesUrl(e.target.value)}
                placeholder="Link to the signed minutes (https://...)"
                disabled={!pending && status !== "UNDER_REVIEW"}
              />
              <Button onClick={saveMinutes} disabled={minutes.isPending || (!pending && status !== "UNDER_REVIEW")}>
                {minutes.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
            {cba?.minutes_document ? (
              <a href={cba.minutes_document} target="_blank" rel="noreferrer" className="text-sm text-blue-700 underline">
                Open the attached minutes
              </a>
            ) : (
              <p className="text-xs text-gray-500">No minutes attached.</p>
            )}
            {!pending && status !== "UNDER_REVIEW" && <p className="text-xs text-gray-500">The minutes can be changed while the CBA is pending or under review.</p>}
            <p className="text-xs text-gray-500">Upload the scanned minutes to the document store and paste its link here; the CBA keeps a link, not a file.</p>
          </div>
        </SectionCard>

        {openTender && (
          <SectionCard
            title={
              <span className="flex items-center gap-2">
                <ListOrdered size={16} /> Open tender shortlist
              </span>
            }
            subtitle="An open tender takes the 3 to 8 lowest-priced technically acceptable, complete bids into the CBA (Manual 4.9.1, 4.10.2)."
          >
            <div className="space-y-3 text-sm">
              <p>
                {c.shortlisted_bids.length} bid{c.shortlisted_bids.length === 1 ? "" : "s"} shortlisted into this CBA.
              </p>
              {shortlistNote && <InfoNote>{shortlistNote}</InfoNote>}
              <ReasonButton
                onClick={buildShortlist}
                disabled={shortlist.isPending}
                disabledReason={!pending ? "The shortlist can only change while the CBA is pending." : null}
              >
                {shortlist.isPending ? "Building..." : c.shortlisted_bids.length ? "Rebuild shortlist" : "Build shortlist"}
              </ReasonButton>
            </div>
          </SectionCard>
        )}

        {vendorId ? (
          <SupplierDueDiligenceSummary
            vendor={vendorId}
            vendorName={vendor?.company_name}
            cba={cbaId}
            solicitation={solicitationId}
            purchaseRequest={purchaseRequestId}
            awardValue={cba?.selected_total || bid?.total_amount}
            returnTo={`${cbaBase()}/${cbaId}`}
          />
        ) : (
          <SectionCard title="Supplier due diligence" subtitle="Manual 4.10.10, 4.22">
            <p className="text-sm text-gray-500">Recommend a bid first; the due diligence is recorded on the supplier to be awarded.</p>
          </SectionCard>
        )}
      </div>

      {solicitationId && (
        <LinkedJustifications
          solicitation={solicitationId}
          purchaseRequest={purchaseRequestId}
          suggest={["SINGLE_SOURCE", "NOTE_TO_FILE"]}
          note="If competition was run but too few bids came in, a single source justification approved by the Managing Director lets the award go ahead (Manual 4.10.8)."
        />
      )}

      {mine && <DeclarationDialog cbaId={cbaId} open={signing} onOpenChange={setSigning} defaultName={role.name} />}
    </div>
  );
}
