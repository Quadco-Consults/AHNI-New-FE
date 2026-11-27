"use client";

import { FileText, Info } from "lucide-react";

export interface TermsDoc {
  version?: number;
  title: string;
  introduction?: string;
  summary?: string[];
  sections?: { heading: string; text: string }[];
  acceptance_statement?: string;
  conditions?: string[]; // version-1 layout
  is_placeholder?: boolean;
}

const CLAUSE = /^\(([a-z]|[ivx]+)\)\s*/i;

/** A section's text: paragraphs, with lines starting "(a)", "(b)"… shown as sub-clauses
 *  (same look as the Standard Purchase Order Terms and Conditions). */
const SectionText = ({ text }: { text: string }) => (
  <div className="space-y-1.5">
    {text
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, i) =>
        CLAUSE.test(line) ? (
          <p key={i} className="pl-4 text-[13px] leading-6">
            {line}
          </p>
        ) : (
          <p key={i} className="text-[13px] leading-6">
            {line}
          </p>
        )
      )}
  </div>
);

/** Summary of key terms (like the "TERMS & CONDITIONS (Summary)" box on a Purchase Order). */
export const TermsSummary = ({ doc, onViewFull }: { doc: TermsDoc; onViewFull?: () => void }) =>
  doc.summary && doc.summary.length > 0 ? (
    <div className="rounded-lg border-2 border-gray-200 bg-gray-50 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-lg font-bold text-gray-800">
          <FileText size={16} /> TERMS &amp; CONDITIONS (Summary)
        </h3>
        {onViewFull && (
          <button
            type="button"
            onClick={onViewFull}
            className="rounded-md border border-primary px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary hover:text-white print:hidden"
          >
            View Full Terms &amp; Conditions
          </button>
        )}
      </div>
      <div className="rounded-lg border border-gray-300 bg-white p-5">
        <p className="mb-4 flex items-center gap-2 rounded-md border border-primary/20 bg-primary/5 p-3 text-xs italic text-gray-600">
          <Info size={16} className="shrink-0" />
          The following are key highlights. The full terms and conditions apply.
        </p>
        <ul className="space-y-2.5 text-sm leading-relaxed text-gray-700">
          {doc.summary.map((s, i) => (
            <li key={i} className="flex gap-2">
              <span className="min-w-[20px] font-bold text-primary">{i + 1}.</span>
              <span>{s}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  ) : null;

/** The full document, laid out like the Standard Purchase Order Terms and Conditions. */
const TermsDocument = ({ doc }: { doc: TermsDoc }) => {
  const sections = doc.sections || [];
  const half = Math.ceil(sections.length / 2);
  const column = (items: typeof sections, offset: number) => (
    <div className="flex-1 space-y-2">
      {items.map((s, i) => (
        <div key={i}>
          <h4 className="my-3 text-[14px] font-bold underline">
            {offset + i + 1}. {s.heading.toUpperCase()}:
          </h4>
          <SectionText text={s.text} />
        </div>
      ))}
    </div>
  );

  return (
    <div className="py-2">
      {doc.is_placeholder && (
        <p className="mb-4 rounded border border-amber-300 bg-amber-50 p-2 text-center text-xs text-amber-900">
          Draft text – AHNi HR has not yet published the approved terms.
        </p>
      )}
      <h3 className="mb-1 text-center text-[20px] font-semibold uppercase">
        {/^ahni/i.test(doc.title) ? doc.title : `AHNi ${doc.title}`}
      </h3>
      {doc.version && <p className="mb-6 text-center text-xs text-muted-foreground">Version {doc.version}</p>}
      {doc.introduction && (
        <div className="mb-4">
          <SectionText text={doc.introduction} />
        </div>
      )}
      {sections.length > 0 ? (
        <div className="flex flex-col gap-8 lg:flex-row">
          {column(sections.slice(0, half), 0)}
          {column(sections.slice(half), half)}
        </div>
      ) : (
        // version-1 layout: a numbered list of conditions
        <ol className="list-decimal space-y-2 pl-5 text-[13px] leading-6">
          {(doc.conditions || []).map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ol>
      )}
      {doc.acceptance_statement && (
        <p className="mt-6 border-t pt-4 text-center text-xs text-gray-600">{doc.acceptance_statement}</p>
      )}
    </div>
  );
};

export default TermsDocument;
