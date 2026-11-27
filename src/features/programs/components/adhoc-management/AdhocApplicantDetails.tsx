"use client";

import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import PersonIcon from "@/components/icons/Person";
import { LoadingSpinner } from "@/components/Loading";
import Card from "@/components/Card";
import { toast } from "sonner";
import { useState } from "react";
import BackNavigation from "@/components/BackNavigation";
import {
  useGetSingleAdhocApplicant,
  useShortlistApplicants,
} from "@/features/programs/controllers/adhocApplicantController";
import AdhocApplicantDetailsView from "./AdhocApplicantDetailsView";
import { StatusPill } from "@/components/ui/status-pill";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

export default function AdhocApplicantDetails() {
  const params = useParams();
  const applicantId = params?.applicantId as string;
  const adhocId = params?.id as string;

  const router = useRouter();

  const { data: applicantData, isLoading } = useGetSingleAdhocApplicant(applicantId, !!applicantId);
  const shortlistMutation = useShortlistApplicants();

  // Debug logging for applicant details
  if (process.env.NODE_ENV === 'development') {
    console.log("📄 AdHoc Applicant Details Debug:");
    console.log("- ApplicantId:", applicantId);
    console.log("- AdHocId:", adhocId);
    console.log("- Has Data:", !!applicantData);
    console.log("- Status:", applicantData?.data?.status);
    console.log("- Full Data:", applicantData);
  }

  const [isModifyLoading, setIsModifyLoading] = useState(false);

  const handleShortListing = async () => {
    setIsModifyLoading(true);
    try {
      await shortlistMutation.mutateAsync({
        applicant_ids: [applicantId],
      });
      toast.success("Applicant Shortlisted Successfully");
      router.back();
    } catch (error: any) {
      console.error("Shortlisting error:", error);
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Something went wrong"
      );
    } finally {
      setIsModifyLoading(false);
    }
  };

  // Hire & issue contract: terms come from the advert, HR confirms or changes them
  const qc = useQueryClient();
  const advertId = (applicantData?.data as any)?.advertisement_details?.id ?? (applicantData?.data as any)?.advertisement;
  const { data: advert } = useQuery({
    queryKey: ["adhoc-advert-terms", advertId],
    enabled: !!advertId,
    queryFn: async () => {
      const r = await AxiosWithToken.get(`programs/adhoc/advertisements/${advertId}/`);
      let d: any = r.data;
      while (d && !d.id && d.data) d = d.data;
      return d;
    },
  });
  const [hireOpen, setHireOpen] = useState(false);
  const [terms, setTerms] = useState({ start: "", end: "", salary: "", contractNo: "" });
  const openHire = () => {
    setTerms({
      start: advert?.start_date ?? "",
      end: advert?.end_date ?? "",
      salary: advert?.proposed_salary ? String(Number(advert.proposed_salary)) : "",
      contractNo: "",
    });
    setHireOpen(true);
  };

  const handleContractIssuance = async () => {
    if (!terms.start || !terms.end) return void toast.error("Enter the contract start and end dates.");
    if (terms.end <= terms.start) return void toast.error("The end date must be after the start date.");
    if (!terms.salary || Number(terms.salary) <= 0) return void toast.error("Enter the monthly pay.");
    setIsModifyLoading(true);
    const post = (url: string, body: object) => AxiosWithToken.post(`programs/adhoc/applicants/${url}/`, body);
    try {
      // INTERVIEWED -> SELECTED -> HIRED (contract terms) -> CONTRACT_ISSUED
      if (currentStatus === "INTERVIEWED" || currentStatus === "SHORTLISTED") {
        await post("select", { applicant_id: applicantId });
      }
      await post("hire", {
        applicant_id: applicantId,
        contract_start_date: terms.start,
        contract_end_date: terms.end,
        actual_salary: terms.salary,
        ...(terms.contractNo.trim() ? { contract_number: terms.contractNo.trim() } : {}),
      });
      await post("issue-contract", { applicant_id: applicantId });
      toast.success("Contract issued. Record the candidate's acceptance under Contract Recipients.");
      setHireOpen(false);
      qc.invalidateQueries({ queryKey: ["adhocApplicant"] });
      qc.invalidateQueries({ queryKey: ["adhocApplicants"] });
      qc.invalidateQueries({ queryKey: ["adhocApplicantsByAd"] });
      router.push(`/dashboard/hr/adhoc/contract-recipients`);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "The contract could not be issued.");
      qc.invalidateQueries({ queryKey: ["adhocApplicant"] });
    } finally {
      setIsModifyLoading(false);
    }
  };

  // Get current status to show appropriate actions
  const currentStatus = applicantData?.data?.status;

  // One primary (AHNi red) action per stage; later stages show where the candidate is.
  const issueOnly = async () => {
    setIsModifyLoading(true);
    try {
      await AxiosWithToken.post("programs/adhoc/applicants/issue-contract/", { applicant_id: applicantId });
      toast.success("Contract issued. Record the candidate's acceptance under Contract Recipients.");
      qc.invalidateQueries({ queryKey: ["adhocApplicant"] });
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "The contract could not be issued.");
    } finally {
      setIsModifyLoading(false);
    }
  };

  // one-time "set up your portal account" link (password + bank details), also e-mailed to them
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupLink, setSetupLink] = useState<{ url: string; message: string } | null>(null);
  const createSetupLink = async () => {
    setSetupBusy(true);
    try {
      const r = await AxiosWithToken.post(`programs/adhoc/applicants/${applicantId}/portal-setup-link/`);
      let d: any = r.data;
      while (d && !d.url && d.data) d = d.data;
      setSetupLink({ url: d?.url ?? "", message: r.data?.message ?? "" });
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "The setup link could not be created.");
    } finally {
      setSetupBusy(false);
    }
  };

  const renderActionButton = () => {
    const action = (label: string, onClick: () => void) => (
      <Button className='flex gap-x-[.5rem] items-center' disabled={isModifyLoading} onClick={onClick}>
        <PersonIcon />
        <span>{label}</span>
      </Button>
    );
    switch (currentStatus as string | undefined) {
      case "APPLIED":
      case "UNDER_REVIEW":
        return action("Shortlist applicant", handleShortListing);
      case "SHORTLISTED":
        return action("Score interview", () =>
          router.push(`${window.location.pathname.replace(/\/details\/?$/, '')}/adhoc-interview`));
      case "INTERVIEWED":
      case "SELECTED":
        return action("Hire & issue contract", openHire);
      case "HIRED":
        return action("Issue contract", issueOnly);
      case "CONTRACT_ISSUED":
        return (
          <div className="flex items-center gap-3">
            <StatusPill status={currentStatus} />
            <Button variant="outline" onClick={() => router.push(`/dashboard/hr/adhoc/acceptance/applicant/${applicantId}`)}>
              Record acceptance
            </Button>
          </div>
        );
      case "APPROVED":
        // contract accepted: the new staff member sets their password and bank details from a one-time link
        return (
          <div className="flex items-center gap-3">
            <StatusPill status={currentStatus} />
            <Button variant="outline" onClick={createSetupLink} disabled={setupBusy}>
              {setupBusy ? "Creating link…" : "Portal setup link"}
            </Button>
          </div>
        );
      default:
        return currentStatus ? <StatusPill status={currentStatus} /> : null;
    }
  };

  return (
    <section className=''>
      <div className='flex items-center justify-between'>
        <BackNavigation />
        {renderActionButton()}
      </div>

      <Dialog open={hireOpen} onOpenChange={(o) => !isModifyLoading && setHireOpen(o)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Hire & issue contract</DialogTitle>
            <DialogDescription>
              Confirm the contract terms. They default to the advert ({advert?.advertisement_number ?? "…"}).
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <label className="text-sm">
              <span className="mb-1 block font-medium">Start date *</span>
              <input type="date" className="w-full rounded-md border px-3 py-2" value={terms.start}
                onChange={(e) => setTerms((t) => ({ ...t, start: e.target.value }))} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block font-medium">End date *</span>
              <input type="date" className="w-full rounded-md border px-3 py-2" value={terms.end}
                onChange={(e) => setTerms((t) => ({ ...t, end: e.target.value }))} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block font-medium">Monthly pay ({advert?.currency ?? "NGN"}) *</span>
              <input type="number" min={0} className="w-full rounded-md border px-3 py-2" value={terms.salary}
                onChange={(e) => setTerms((t) => ({ ...t, salary: e.target.value }))} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block font-medium">Contract number</span>
              <input className="w-full rounded-md border px-3 py-2" placeholder="Optional" value={terms.contractNo}
                onChange={(e) => setTerms((t) => ({ ...t, contractNo: e.target.value }))} />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setHireOpen(false)} disabled={isModifyLoading}>Cancel</Button>
            <Button onClick={handleContractIssuance} disabled={isModifyLoading}>
              {isModifyLoading ? "Issuing…" : "Issue contract"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!setupLink} onOpenChange={(o) => !o && setSetupLink(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Portal setup link</DialogTitle>
            <DialogDescription>
              {setupLink?.message} The person uses it once to set their password and add their bank details. It
              expires in 7 days; creating a new link replaces this one.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-md border bg-gray-50 p-3 font-mono text-xs break-all">{setupLink?.url}</div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSetupLink(null)}>Close</Button>
            <Button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(setupLink?.url ?? "");
                  toast.success("Link copied.");
                } catch {
                  toast.error("Copy failed - select the link and copy it.");
                }
              }}
            >
              Copy link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {isLoading ? (
        <LoadingSpinner />
      ) : (
        applicantData && (
          <Card>
            <AdhocApplicantDetailsView
              {...(applicantData?.data as any)}
              id={applicantId}
            />
          </Card>
        )
      )}
    </section>
  );
}
