"use client";

import React, { FormEvent, useState } from "react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import FormButton from "@/components/FormButton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useAppDispatch } from "@/hooks/useStore";
import { closeDialog } from "@/store/ui";

interface AssignPurchaseRequestModalProps {
  id: string;
  assignedTo?: string;
  onClose?: () => void;
}

type Officer = { id: string; name: string; email: string; position: string; department: string };

/**
 * Assign the procurement officer for an approved purchase request. The officer handles it to the end
 * (RFQ, bid analysis, purchase order, delivery, payment), is emailed, and is named on the GRN form.
 */
export default function AssignPurchaseRequestModal({ id, assignedTo: prevAssignedTo, onClose }: AssignPurchaseRequestModalProps) {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const [assignedTo, setAssignedTo] = useState(prevAssignedTo || "");
  const [saving, setSaving] = useState(false);

  const { data, isLoading, error } = useQuery({
    // services and works are bought by Admin: the list is the officers who may buy this request
    queryKey: ["procurement-officers", id],
    queryFn: async () => (await AxiosWithToken.get("/procurements/purchase-request/procurement-officers/", { params: { purchase_request: id } })).data,
  });
  const officers: Officer[] = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
  const close = () => {
    dispatch(closeDialog());
    onClose?.();
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!assignedTo) {
      toast.error("Choose the officer.");
      return;
    }
    setSaving(true);
    try {
      const res = await AxiosWithToken.post(`/procurements/purchase-request/${id}/assign-officer/`, { assigned_to: assignedTo });
      const body = res.data?.data ?? res.data;
      toast.success(`${body?.assigned_to?.name || "The officer"} now handles ${body?.ref_number || "this request"} and has been emailed.`);
      await queryClient.invalidateQueries({ predicate: (q) => JSON.stringify(q.queryKey).toLowerCase().includes("purchase") });
      close();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.response?.data?.message || "The officer could not be assigned.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="w-full space-y-5">
      <div>
        <h2 className="text-lg font-bold">Assign the buying officer</h2>
        <p className="mt-1 text-xs text-gray-500">
          Goods are bought by a procurement officer; services and works by an Admin or procurement officer. A state office buys its own requests up to N1,814,000.
        </p>
        <p className="mt-1 text-sm text-gray-600">
          The officer handles this request to the end: RFQ, bid analysis, purchase order, delivery and payment.
          They are emailed and named on the purchase order and goods received note.
        </p>
      </div>

      {isLoading ? (
        <p className="py-4 text-center text-sm text-gray-500">Loading procurement officers...</p>
      ) : error ? (
        <p className="py-4 text-center text-sm text-red-600">The list of procurement officers could not be loaded.</p>
      ) : officers.length === 0 ? (
        <p className="rounded border border-amber-200 bg-amber-50 py-4 text-center text-sm text-amber-700">
          No officer found for this request: procurement staff buy goods, Admin staff buy services and works.
        </p>
      ) : (
        <Select value={assignedTo} onValueChange={setAssignedTo} disabled={saving}>
          <SelectTrigger aria-label="Procurement officer">
            <SelectValue placeholder="Choose the officer" />
          </SelectTrigger>
          <SelectContent className="max-h-[300px] overflow-auto">
            {officers.map((o) => (
              <SelectItem key={o.id} value={o.id}>
                {o.name}{o.position ? ` - ${o.position}` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <div className="flex justify-end gap-2">
        <FormButton type="button" variant="outline" onClick={close} disabled={saving}>Cancel</FormButton>
        <FormButton type="submit" loading={saving} disabled={isLoading || !officers.length}>Assign</FormButton>
      </div>
    </form>
  );
}
