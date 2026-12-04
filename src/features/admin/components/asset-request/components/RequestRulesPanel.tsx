"use client";

import { useState } from "react";
import { toast } from "sonner";
import Link from "next/link";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { serverMessage } from "@/features/admin/utils/serverMessage";

type DonorApproval = {
  attached: boolean;
  file_url?: string | null;
  file_name?: string | null;
  reference?: string | null;
  date?: string | null;
  attached_by?: string | null;
  attached_at?: string | null;
} | null;

type FinanceDisposal = {
  in_register: boolean;
  fixed_asset_id?: string;
  disposed: boolean;
  disposal_date?: string | null;
  disposal_amount?: string | null;
  net_book_value?: string | null;
} | null;

// What a movement or disposal request does, and for a disposal the donor's approval (required before
// management approves) and whether Finance has disposed of it yet.
export default function RequestRulesPanel({ request, onChanged }: { request: any; onChanged: () => void }) {
  const type = request?.type;
  if (type === "MOVEMENT") {
    return (
      <div className='p-4 rounded-lg border border-blue-200 bg-blue-50 text-sm text-blue-900'>
        <p className='font-medium'>Asset movement</p>
        <p className='mt-1'>
          The asset&apos;s office and custodian change only when this request is approved (reviewed, authorised, then approved).
          The move is then recorded on the asset&apos;s history. They cannot be changed by editing the asset.
        </p>
        {request?.status === "APPROVED" && (
          <p className='mt-1'>Approved: the asset has moved{request?.to_location?.name ? ` to ${request.to_location.name}` : ""}
            {request?.assignee?.full_name ? `, in the custody of ${request.assignee.full_name}` : ""}.</p>
        )}
      </div>
    );
  }
  if (type !== "DISPOSAL") return null;
  return <DisposalPanel request={request} onChanged={onChanged} />;
}

function DisposalPanel({ request, onChanged }: { request: any; onChanged: () => void }) {
  const donor: DonorApproval = request?.donor_approval || null;
  const fin: FinanceDisposal = request?.finance_disposal || null;
  const [file, setFile] = useState<File | null>(null);
  const [reference, setReference] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const closed = request?.status === "APPROVED" || request?.status === "REJECTED";

  const upload = async () => {
    if (!file) return;
    const fd = new FormData();
    fd.append("document", file);
    if (reference.trim()) fd.append("reference", reference.trim());
    if (date) fd.append("date", date);
    setBusy(true);
    try {
      await AxiosWithToken.post(`/admins/inventory/assets/requests/${request.id}/donor-approval/`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Donor approval attached.");
      setFile(null);
      onChanged();
    } catch (e) {
      toast.error(serverMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className='space-y-4'>
      <div className='p-4 rounded-lg border border-amber-200 bg-amber-50 text-sm'>
        <p className='font-medium text-amber-900'>Donor approval</p>
        <p className='text-amber-900 mt-1'>
          Required before management approves; then Finance disposes of the asset and posts the journal.
        </p>
        {donor?.attached ? (
          <div className='mt-3 grid grid-cols-1 md:grid-cols-4 gap-3 text-gray-900'>
            <div>
              <p className='text-xs text-gray-600'>Document</p>
              {donor.file_url ? (
                <a className='text-blue-700 underline break-all' href={donor.file_url} target='_blank' rel='noreferrer'>
                  {donor.file_name || "Open the donor approval"}
                </a>
              ) : <p>-</p>}
            </div>
            <div><p className='text-xs text-gray-600'>Donor reference</p><p>{donor.reference || "-"}</p></div>
            <div><p className='text-xs text-gray-600'>Date the donor approved</p><p>{donor.date || "-"}</p></div>
            <div><p className='text-xs text-gray-600'>Attached by</p>
              <p>{donor.attached_by || "-"}{donor.attached_at ? `, ${new Date(donor.attached_at).toLocaleDateString()}` : ""}</p></div>
          </div>
        ) : (
          <p className='mt-2 font-medium text-red-700'>Not attached yet: the request cannot be approved until it is.</p>
        )}
      </div>

      {!closed && (
        <div className='p-4 rounded-lg border'>
          <p className='text-sm font-medium mb-3'>{donor?.attached ? "Replace the donor approval" : "Attach the donor approval"}</p>
          <div className='grid grid-cols-1 md:grid-cols-3 gap-3'>
            <div className='space-y-1'>
              <label className='text-xs text-gray-600'>Letter or email from the donor (PDF or image) *</label>
              <Input type='file' accept='.pdf,image/*,.doc,.docx,.msg,.eml' onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </div>
            <div className='space-y-1'>
              <label className='text-xs text-gray-600'>Donor reference</label>
              <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder='e.g. USAID/NG/2026/118' />
            </div>
            <div className='space-y-1'>
              <label className='text-xs text-gray-600'>Date the donor approved</label>
              <Input type='date' value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>
          <div className='mt-3'>
            <Button onClick={upload} disabled={busy || !file} title={!file ? "Choose the donor's approval document first" : undefined}>
              {busy ? "Uploading..." : "Attach"}
            </Button>
            {!file && <p className='text-xs text-gray-600 mt-1'>Choose the donor&apos;s approval document first.</p>}
          </div>
        </div>
      )}

      {request?.status === "APPROVED" && fin && (
        <div className={`p-4 rounded-lg border text-sm ${fin.disposed ? "border-gray-300 bg-gray-50" : "border-blue-200 bg-blue-50"}`}>
          <p className='font-medium'>Finance disposal</p>
          {!fin.in_register ? (
            <p className='mt-1'>The asset is not in Finance&apos;s fixed asset register, so there is no journal to post.</p>
          ) : fin.disposed ? (
            <p className='mt-1'>Disposed by Finance on {fin.disposal_date}{fin.disposal_amount && Number(fin.disposal_amount) > 0 ? ` for NGN ${Number(fin.disposal_amount).toLocaleString()}` : " (no proceeds)"}; the journal is posted.</p>
          ) : (
            <p className='mt-1'>
              Approved for disposal; awaiting Finance to dispose of it and post the journal (net book value NGN {Number(fin.net_book_value || 0).toLocaleString()}).{" "}
              {fin.fixed_asset_id && <Link className='text-blue-700 underline' href={`/dashboard/finance/fixed-assets/${fin.fixed_asset_id}`}>Open it in Fixed Assets</Link>}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
