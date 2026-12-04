"use client";

/**
 * AHNi's own Honour Certificate form ("N3,000 & Below" template), used for petty cash
 * certificates: logo, organisation name, "HONOUR CERTIFICATE", a right-aligned date, dotted
 * leader lines for payee, purpose and amount, and Authorized by / Payee signature lines.
 * Times New Roman, no tables, boxes or colour. A small grey reference line (certificate number,
 * project, class) sits at the foot for filing. Render inside <DocumentPage> so dialog printing works.
 */
import type { ReactNode } from "react";
import logoPng from "assets/imgs/logo.png";
import { docDate, docMoney } from "./DocumentShell";

const DOTS = ".".repeat(400);

/** Dots that fill the rest of the line (cut off at the line end). */
function Leader({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`min-w-[2rem] flex-1 overflow-hidden whitespace-nowrap ${className}`}>
      {DOTS}
    </span>
  );
}

function LeaderLine({ label, value, lead = "......" }: { label: string; value: ReactNode; lead?: string }) {
  return (
    <p className="flex items-baseline">
      <span className="shrink-0 whitespace-pre">{label} {lead}</span>
      <span className="min-w-0 break-words font-bold">{value}</span>
      <Leader />
    </p>
  );
}

function SignatureLine({ above, label }: { above?: ReactNode; label: string }) {
  return (
    <div>
      <p className="min-h-[1.4em] text-[15px]">{above || " "}</p>
      <p className="flex"><Leader /></p>
      <p className="font-bold">{label}</p>
    </div>
  );
}

export function honourAmount(amount: unknown, currency?: string | null): string {
  const cur = (currency || "NGN").toUpperCase();
  return cur === "NGN" ? docMoney(amount, "₦") : docMoney(amount, `${cur} `);
}

export function HonourCertificateForm({
  date,
  payee,
  purpose,
  amount,
  amountWords,
  currency,
  authorizedBy,
  authorizedDate,
  reference,
}: {
  date?: string | Date | null;
  payee?: ReactNode;
  purpose?: ReactNode;
  amount: unknown;
  amountWords?: ReactNode;
  currency?: string | null;
  /** authoriser's name, printed above the line once approved */
  authorizedBy?: ReactNode;
  authorizedDate?: string | Date | null;
  /** small grey filing line at the foot, e.g. ["Certificate No. PC-2026-0004", "Project: X"] */
  reference?: (ReactNode | null | undefined | false)[];
}) {
  const refs = (reference || []).filter(Boolean);
  const authorised = authorizedBy ? (
    <>
      {authorizedBy}
      {authorizedDate && <span className="ml-3">{docDate(authorizedDate)}</span>}
    </>
  ) : null;
  return (
    <div className="px-2 text-[16px] leading-normal">
      <div className="flex justify-center pt-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={(logoPng as any).src || (logoPng as any)} alt="AHNi" width={180} />
      </div>
      <h1 className="mt-6 text-center text-[21px] font-bold">ACHIEVING HEALTH NIGERIA INITIATIVE [AHNI]</h1>
      <h2 className="mt-3 text-center text-[19px] font-bold">HONOUR CERTIFICATE</h2>
      <p className="mt-10 text-right">Date: {docDate(date)}</p>

      <div className="mt-10 space-y-8">
        <LeaderLine label="Name of Payee:" value={payee} />
        <div>
          <p className="break-words">Purpose: ...{purpose}...</p>
          <p className="mt-5 flex"><Leader /></p>
        </div>
        <LeaderLine label="Amount (Words):" lead="...." value={amountWords} />
        <LeaderLine label="Amount" value={honourAmount(amount, currency)} />
      </div>

      <div className="doc-keep mt-24 grid grid-cols-2 gap-16">
        <SignatureLine above={authorised} label="Authorized by (Name & Sign)" />
        <SignatureLine above={payee} label="Payee (Name & Sign)" />
      </div>

      {refs.length > 0 && (
        <p className="mt-24 text-center text-[10px] text-gray-500">
          {refs.map((r, i) => (
            <span key={i}>
              {i > 0 && <span className="mx-2">|</span>}
              {r}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
