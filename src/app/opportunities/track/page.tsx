"use client";

/**
 * Track my application (job applications). The applicant enters the e-mail they applied with and
 * the reference from the confirmation screen / e-mail. Shows the stage in plain words, a progress
 * line, what happens next, and the link to anything they must do (test, pre-boarding, onboarding).
 */
import { useState } from "react";
import { CheckCircle2, Circle, ExternalLink } from "lucide-react";
import Axios from "@/constants/api_management/MyHttpHelper";
import { Button } from "@/components/ui/button";
import { PublicCard, PublicShell, CAREERS_EMAIL } from "@/components/public/PublicShell";

type Step = { label: string; done: boolean; current: boolean };
type Tracking = {
  reference: string;
  position: string;
  applicant_name: string;
  submitted_at: string;
  stage: string;
  next_step: string;
  closed: boolean;
  steps: Step[];
  interview_date?: string | null;
  action?: { label: string; url: string; due?: string | null } | null;
};

const fmt = (d?: string | null, withTime = false) => {
  if (!d) return "";
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return "";
  return x.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
};

export default function TrackApplicationPage() {
  const [email, setEmail] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Tracking | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !reference.trim()) {
      setError("Enter the e-mail address you applied with and your application reference.");
      return;
    }
    setBusy(true);
    try {
      const res = await Axios.post("public/hr/jobs/status/", { email: email.trim(), reference: reference.trim() });
      let d: any = res.data;
      while (d && !d.reference && d.data) d = d.data;
      setResult(d as Tracking);
    } catch (err: any) {
      setResult(null);
      setError(err?.response?.data?.message || "We could not check your application right now. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicShell width="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Track my application</h1>
      <p className="mt-1 text-gray-600">
        Use the e-mail address you applied with and the reference on your confirmation screen or e-mail.
      </p>

      <PublicCard className="mt-6">
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-[1fr_200px_auto] sm:items-end" noValidate>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-gray-800">E-mail address *</span>
            <input
              type="email"
              autoComplete="email"
              className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-gray-800">Reference *</span>
            <input
              className="h-10 w-full rounded-md border border-gray-300 px-3 font-mono text-sm uppercase tracking-wider focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="e.g. 3F9A12BC"
              maxLength={36}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </label>
          <Button type="submit" className="h-10" disabled={busy}>
            {busy ? "Checking…" : "Check status"}
          </Button>
        </form>
        {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
      </PublicCard>

      {result && (
        <PublicCard className="mt-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wide text-gray-500">Application {result.reference}</p>
              <h2 className="text-xl font-bold text-gray-900">{result.position}</h2>
              <p className="text-sm text-gray-600">
                {result.applicant_name} · applied {fmt(result.submitted_at)}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                result.closed ? "bg-gray-100 text-gray-700" : "bg-primary/10 text-primary"
              }`}
            >
              {result.stage}
            </span>
          </div>

          {!result.closed && (
            <ol className="grid gap-3 sm:grid-cols-7" aria-label="Progress">
              {result.steps.map((s) => (
                <li key={s.label} className="flex items-center gap-2 sm:flex-col sm:items-start sm:gap-1">
                  {s.done ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" aria-hidden="true" />
                  ) : (
                    <Circle className={`h-5 w-5 shrink-0 ${s.current ? "fill-primary text-primary" : "text-gray-300"}`} aria-hidden="true" />
                  )}
                  <span className={`text-xs ${s.current ? "font-semibold text-gray-900" : s.done ? "text-gray-700" : "text-gray-500"}`}>
                    {s.label}
                    {s.current && <span className="sr-only"> (current stage)</span>}
                  </span>
                </li>
              ))}
            </ol>
          )}

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
            <p className="text-sm font-semibold text-gray-900">What happens next</p>
            <p className="mt-1 text-sm text-gray-700">{result.next_step}</p>
            {result.interview_date && (
              <p className="mt-1 text-sm text-gray-700">Interview: {fmt(result.interview_date, true)}</p>
            )}
          </div>

          {result.action && (
            <div className="flex flex-col gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-gray-900">Action needed</p>
                {result.action.due && <p className="text-sm text-gray-700">Due {fmt(result.action.due, true)}</p>}
              </div>
              <Button asChild>
                <a href={result.action.url}>
                  {result.action.label} <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
                </a>
              </Button>
            </div>
          )}
        </PublicCard>
      )}

      <p className="mt-6 text-sm text-gray-600">
        Lost your reference? It is in the confirmation e-mail sent when you applied. Still stuck? Write to{" "}
        <a className="text-primary hover:underline" href={`mailto:${CAREERS_EMAIL}`}>
          {CAREERS_EMAIL}
        </a>{" "}
        with the position and the e-mail you applied with.
      </p>
    </PublicShell>
  );
}
