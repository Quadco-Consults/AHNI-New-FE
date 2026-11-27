"use client";

import { PublicMessage, PublicShell } from "@/components/public/PublicShell";

export default function TestSubmittedPage() {
  return (
    <PublicShell nav={false}>
      <PublicMessage
        tone="success"
        title="Test submitted"
        message="Thank you for completing the aptitude test. Your responses have been submitted and are now being reviewed by the AHNi HR team."
        action={{ label: "View opportunities", href: "/opportunities" }}
      >
        <p className="mt-4 text-sm text-gray-600">
          You will be notified by e-mail about the next steps in the recruitment process.
        </p>
      </PublicMessage>
    </PublicShell>
  );
}
