"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Card from "@/components/Card";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useApiGet } from "@/lib/apiResource";

// Who may authorise petty cash. There was no screen to set them up (only Django admin), so the
// "Choose an authorizer" list was empty and no petty cash certificate could be raised.
export default function PettyCashAuthorizersCard() {
  const qc = useQueryClient();
  const auth = useApiGet<any>("finance/petty-cash/authorizers/");
  const users = useApiGet<any>("users/", { page: 1, size: 1000 });
  const list: any[] = Array.isArray(auth.data) ? auth.data : auth.data?.results ?? [];
  const staff: any[] = (users.data?.results ?? users.data ?? []) as any[];
  const [user, setUser] = useState("");
  const [limit, setLimit] = useState("10000");
  const [busy, setBusy] = useState(false);
  const name = (u: any) => [u.first_name, u.last_name].filter(Boolean).join(" ") || u.email;

  const refresh = () => qc.invalidateQueries({ queryKey: ["finance/petty-cash/authorizers/"] });
  const add = async () => {
    if (!user) return toast.error("Choose the person.");
    setBusy(true);
    try {
      await AxiosWithToken.post("finance/petty-cash/authorizers/", { user, approval_limit: limit });
      toast.success("Authoriser added.");
      setUser("");
      refresh();
      qc.invalidateQueries({ queryKey: ["petty-cash-authorizers"] });
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Could not add them.");
    } finally {
      setBusy(false);
    }
  };
  const remove = async (id: string) => {
    try {
      await AxiosWithToken.post(`finance/petty-cash/authorizers/${id}/remove/`);
      refresh();
      qc.invalidateQueries({ queryKey: ["petty-cash-authorizers"] });
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Could not remove them.");
    }
  };

  return (
    <Card className="p-4">
      <h3 className="text-base font-semibold">Petty cash authorisers</h3>
      <p className="mb-3 text-xs text-gray-600">Each petty cash certificate is authorised by one of these people, up to their limit.</p>
      {list.length === 0 ? (
        <p className="mb-3 text-sm text-amber-700">Nobody is set up yet, so no certificate can be raised. Add at least one.</p>
      ) : (
        <ul className="mb-3 space-y-1 text-sm">
          {list.map((a) => (
            <li key={a.id} className="flex items-center justify-between border-b py-1 last:border-0">
              <span>{a.name} <span className="text-gray-500">({a.designation}, up to ₦{Number(a.approval_limit).toLocaleString()})</span></span>
              <Button size="sm" variant="ghost" onClick={() => remove(a.id)}>Remove</Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[240px] flex-1">
          <label className="text-xs text-gray-600">Person</label>
          <select name="authorizer_user" className="w-full rounded-md border px-3 py-2 text-sm" value={user} onChange={(e) => setUser(e.target.value)}>
            <option value="">Choose…</option>
            {staff.filter((u) => u.department && !list.some((a) => String(a.user) === String(u.id)))
              .sort((a, b) => name(a).localeCompare(name(b)))
              .map((u) => <option key={u.id} value={u.id}>{name(u)}{u.position?.name ? ` - ${u.position.name}` : ""}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-600">Limit (₦)</label>
          <Input name="approval_limit" type="number" className="h-9 w-32" value={limit} onChange={(e) => setLimit(e.target.value)} />
        </div>
        <Button size="sm" onClick={add} disabled={busy}>{busy ? "Adding..." : "Add authoriser"}</Button>
      </div>
    </Card>
  );
}
