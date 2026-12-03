"use client";

import { Loading } from "@/components/Loading";
import dynamic from "next/dynamic";

const Step = dynamic(
  () => import("@/features/procurement/components/vendor-management/vendor-registration/Registration"),
  { ssr: false, loading: () => <Loading /> }
);

export default function Page() {
  return <Step />;
}
