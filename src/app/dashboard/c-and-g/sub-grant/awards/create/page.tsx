"use client";

// Old copy of the sub-grant form: sub-grants are created and edited on Create sub-grant.
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loading } from "@/components/Loading";

export default function SubGrantAwardsCreatePage() {
  const router = useRouter();
  const id = useSearchParams()?.get("id");
  useEffect(() => {
    router.replace(`/dashboard/c-and-g/sub-grant/create-sub-grant${id ? `?editId=${id}` : ""}`);
  }, [id, router]);
  return <Loading />;
}
