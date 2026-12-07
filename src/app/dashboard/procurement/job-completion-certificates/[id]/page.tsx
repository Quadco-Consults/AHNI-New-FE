"use client";

import { useParams } from "next/navigation";
import JobCompletionCertificate from "@/features/procurement/components/service-order/JobCompletionCertificate";

export default function JobCompletionCertificatePage() {
  const params = useParams();
  return <JobCompletionCertificate id={params?.id as string} />;
}
