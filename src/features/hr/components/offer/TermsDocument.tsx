"use client";

import { DOC_FONT } from "@/components/documents/DocumentShell";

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
    <div className="border border-black bg-white p-4 text-black" style={{ fontFamily: DOC_FONT }}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[15px] font-bold uppercase">
          Terms &amp; Conditions (Summary)
        </h3>
        {onViewFull && (
          <button
            type="button"
            onClick={onViewFull}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50 print:hidden"
          >
            View Full Terms &amp; Conditions
          </button>
        )}
      </div>
      <div>
        <p className="mb-3 text-[13px] italic">
          The following are key highlights. The full terms and conditions apply.
        </p>
        <ul className="space-y-2 text-[14px] leading-relaxed">
          {doc.summary.map((s, i) => (
            <li key={i} className="flex gap-2">
              <span className="min-w-[20px] font-bold">{i + 1}.</span>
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
    <div className="bg-white py-2 text-black" style={{ fontFamily: DOC_FONT }}>
      {doc.is_placeholder && (
        <p className="mb-4 border border-black p-2 text-center text-xs font-bold uppercase">
          Draft text – AHNi HR has not yet published the approved terms.
        </p>
      )}
      <h3 className="mb-1 text-center text-[18px] font-bold uppercase">
        {/^ahni/i.test(doc.title) ? doc.title : `AHNi ${doc.title}`}
      </h3>
      {doc.version && <p className="mb-6 text-center text-xs">Version {doc.version}</p>}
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
        <p className="mt-6 border-t border-black pt-3 text-center text-xs">{doc.acceptance_statement}</p>
      )}
    </div>
  );
};

export default TermsDocument;
