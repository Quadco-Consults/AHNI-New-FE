"use client";

// An organisation's application to a sub-grant advert, entered by C&G (nothing could create one). A new
// organisation is added to AHNi's partners; an existing partner can be chosen instead.
import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApiGet } from "@/lib/apiResource";

const TYPES = [
  ["NON_PROFIT", "Not for Profit or Nongovernmental"], ["GOVERNMENT", "Governmental"], ["UNIVERSITY", "University"],
  ["FOR_PROFIT", "For Profit"], ["OTHER", "Other"],
];
const blank = {
  partner: "", organisation_name: "", organisation_type: "NON_PROFIT", principal_one_name: "", principal_one_designaation: "",
  principal_two_name: "", principal_two_designation: "", address: "", phone_number: "", email: "", fax: "", web_address: "",
  duns_number: "", has_conflict_of_interest: false,
};

export default function AddSubmissionDialog({ subGrantId }: { subGrantId: string }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState<any>(blank);
  const partners = useApiGet<any>("projects/partners/", { size: 500 }, open);
  const rows: any[] = partners.data?.results ?? partners.data ?? [];
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e?.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e });
  const choosePartner = (id: string) => {
    const p = rows.find((x) => String(x.id) === id);
    setF({ ...f, partner: id, organisation_name: p?.name || f.organisation_name, email: f.email || p?.email || "",
      phone_number: f.phone_number || p?.phone || "", address: f.address || p?.address || "" });
  };

  const save = async () => {
    for (const [k, label] of [["organisation_name", "the organisation"], ["principal_one_name", "the first principal"],
      ["principal_one_designaation", "the first principal's designation"], ["address", "the address"], ["phone_number", "the phone number"], ["email", "the e-mail"]]) {
      if (!String(f[k] || "").trim()) return toast.error(`Give ${label}.`);
    }
    setSaving(true);
    try {
      const body = Object.fromEntries(Object.entries({ ...f, sub_grant: subGrantId }).filter(([k, v]) => !(k === "partner" && !v)));
      await AxiosWithToken.post("contract-grants/sub-grants/submissions/", body);
      toast.success("Submission added");
      await qc.invalidateQueries({ queryKey: ["subGrantSubmissions"] });
      setF(blank);
      setOpen(false);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "The submission could not be saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}>Add submission</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>Add an organisation&apos;s submission</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Existing partner (optional)</Label>
              <Select value={f.partner} onValueChange={choosePartner}>
                <SelectTrigger><SelectValue placeholder="A new organisation" /></SelectTrigger>
                <SelectContent>{rows.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><Label>Organisation name *</Label><Input value={f.organisation_name} onChange={set("organisation_name")} /></div>
              <div>
                <Label>Organisation type *</Label>
                <Select value={f.organisation_type} onValueChange={set("organisation_type")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>First principal *</Label><Input value={f.principal_one_name} onChange={set("principal_one_name")} /></div>
              <div><Label>Designation *</Label><Input value={f.principal_one_designaation} onChange={set("principal_one_designaation")} /></div>
              <div><Label>Second principal</Label><Input value={f.principal_two_name} onChange={set("principal_two_name")} /></div>
              <div><Label>Designation</Label><Input value={f.principal_two_designation} onChange={set("principal_two_designation")} /></div>
              <div><Label>Phone *</Label><Input value={f.phone_number} onChange={set("phone_number")} /></div>
              <div><Label>E-mail *</Label><Input type="email" value={f.email} onChange={set("email")} /></div>
              <div><Label>Website</Label><Input value={f.web_address} onChange={set("web_address")} /></div>
              <div><Label>DUNS / UEI number</Label><Input value={f.duns_number} onChange={set("duns_number")} /></div>
            </div>
            <div><Label>Address *</Label><Textarea value={f.address} onChange={set("address")} /></div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={f.has_conflict_of_interest} onChange={set("has_conflict_of_interest")} />
              The organisation declared a conflict of interest
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving..." : "Save submission"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
