"use client";

/** Downloads of each committee member's CBA evaluation (one PDF per member, or all in one). */
import { useQuery } from "@tanstack/react-query";
import PdfDownloadButton from "@/components/PdfDownloadButton";
import {
  downloadAllMemberEvaluations,
  downloadMemberEvaluation,
  listMemberEvaluations,
} from "@/features/procurement/utils/cbaMemberEvaluations";

export default function CbaEvaluationDownloads({ cbaId, compact = false }: { cbaId: string; compact?: boolean }) {
  const { data = [] } = useQuery({
    queryKey: ["cba-member-evaluation-downloads", cbaId],
    queryFn: () => listMemberEvaluations(cbaId),
    enabled: !!cbaId,
    refetchOnWindowFocus: false,
  });
  if (!data.length) return null;
  if (compact) return <PdfDownloadButton label="Member evaluations" make={() => downloadAllMemberEvaluations(cbaId)} />;
  return (
    <div className="rounded-lg border bg-white p-4 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-gray-900">Committee member evaluations</p>
          <p className="text-xs text-gray-500">
            {data.length} submitted. Each member&apos;s scores, recommendation and justification as a PDF.
          </p>
        </div>
        <PdfDownloadButton label="Download all evaluations" make={() => downloadAllMemberEvaluations(cbaId)} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {data.map((e) => (
          <PdfDownloadButton key={e.id} label={e.name} variant="ghost" make={() => downloadMemberEvaluation(cbaId, e.id)} />
        ))}
      </div>
    </div>
  );
}
