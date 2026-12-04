"use client";

import { Suspense } from "react";
import ItemRequisitionDocument from "@/features/admin/components/item-requisition/ItemRequisitionDocument";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ItemRequisitionDocument />
    </Suspense>
  );
}
