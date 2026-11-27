"use client";

/**
 * Legacy pre-boarding route. Links to it are no longer sent; candidates now receive a
 * tokenised link (/apply/preboarding/<token>) in the pre-boarding e-mail from AHNi HR.
 */
import { CAREERS_EMAIL, PublicMessage, PublicShell } from "@/components/public/PublicShell";

export default function PreboardingPage() {
  return (
    <PublicShell nav={false}>
      <PublicMessage
        title="This link is no longer in use"
        message={
          <>
            Please open the link in the latest pre-boarding e-mail from AHNi HR. If you cannot find it, contact{" "}
            <a href={`mailto:${CAREERS_EMAIL}`} className="text-primary hover:underline">
              {CAREERS_EMAIL}
            </a>
            .
          </>
        }
      />
    </PublicShell>
  );
}
