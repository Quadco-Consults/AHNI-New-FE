"use client";

import { localISODate } from "@/utils/localDate";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertTriangle, CheckCircle2, ClipboardEdit, Copy, ExternalLink, FileText, Mail, Send, XCircle } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import {
  PipelineCandidate,
  useDeclineCandidate,
  useRecordOfferAccepted,
  useSaveDueDiligence,
  useSendPreboardingForm,
} from "@/features/hr/controllers/offerPipelineController";
import { STAGE_STYLES, formatDateTime } from "./stages";
import OnboardingSection from "./OnboardingSection";

const DD_OPTIONS = [
  { value: "PENDING", label: "Pending" },
  { value: "DONE", label: "Done – satisfactory" },
  { value: "CONCERN", label: "Concern found" },
  { value: "NOT_APPLICABLE", label: "Not applicable" },
];

interface Props {
  candidate: PipelineCandidate | null;
  onOpenChange: (open: boolean) => void;
}

/** Everything HR does for one selected candidate before onboarding. */
const CandidateOfferDialog = ({ candidate, onOpenChange }: Props) => {
  const send = useSendPreboardingForm();
  const saveDD = useSaveDueDiligence();
  const recordOffer = useRecordOfferAccepted();
  const decline = useDeclineCandidate();

  const [dd, setDD] = useState<Record<string, { status: string; note: string }>>({});
  const [offerDate, setOfferDate] = useState("");
  const [offerNotes, setOfferNotes] = useState("");
  const [offerFile, setOfferFile] = useState<File | null>(null);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!candidate) return;
    setDD(Object.fromEntries(candidate.due_diligence.items.map((i) => [i.key, { status: i.status, note: i.note }])));
    setOfferDate("");
    setOfferNotes("");
    setOfferFile(null);
    setDeclining(false);
    setReason("");
    // reset only when a different candidate is opened (a background refresh must not wipe typing)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidate?.id, candidate?.status]);

  if (!candidate) return null;
  const c = candidate;
  const canEditDD = c.status === "PREBOARDING_SUBMITTED";
  const ddDirty = c.due_diligence.items.some(
    (i) => dd[i.key] && (dd[i.key].status !== i.status || dd[i.key].note !== i.note)
  );
  const ddComplete = c.due_diligence.items.every((i) => ["DONE", "NOT_APPLICABLE"].includes(dd[i.key]?.status));
  const canDecline = !["DECLINED", "HIRED"].includes(c.status);
  const docs = c.documents.filter((d) => d.category !== "OFFER_ACCEPTANCE");
  const offerDocs = c.documents.filter((d) => d.category === "OFFER_ACCEPTANCE");
  const today = localISODate();

  return (
    <Dialog open={!!candidate} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {c.applicant_name}
            <Badge className={`p-1 rounded-lg ${STAGE_STYLES[c.status] || "bg-gray-50 text-gray-500"}`}>{c.status_label}</Badge>
          </DialogTitle>
          <DialogDescription>
            {c.position_applied} · {c.applicant_email}
            {c.phone ? ` · ${c.phone}` : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* ---- next step ---- */}
          {c.status === "ACCEPTED" && (
            <Section title="Next step: send the pre-boarding form">
              <p className="text-sm text-muted-foreground">
                The candidate gets an e-mail with a link to the pre-boarding form (personal details, NIN, next of kin,
                education, declarations, ID and certificates). You&apos;ll use it to draft the contract and for due
                diligence.
              </p>
              <Button onClick={() => send.mutate(c.id)} disabled={send.isPending}>
                <Send className="mr-2 h-4 w-4" /> {send.isPending ? "Sending…" : "Send pre-boarding form"}
              </Button>
            </Section>
          )}

          {c.status === "PRE_BOARDING" && (
            <Section title="Waiting for the candidate">
              <p className="text-sm text-muted-foreground">
                Pre-boarding form sent {formatDateTime(c.preboarding_sent_at)}. You&apos;ll get an e-mail when it is
                submitted.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => send.mutate(c.id)} disabled={send.isPending}>
                  <Mail className="mr-2 h-4 w-4" /> {send.isPending ? "Sending…" : "Send the link again"}
                </Button>
                {c.preboarding_link && (
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(c.preboarding_link || "");
                        toast.success("Link copied. Share it only with the candidate.");
                      } catch {
                        toast.error("Couldn't copy the link");
                      }
                    }}
                  >
                    <Copy className="mr-2 h-4 w-4" /> Copy link
                  </Button>
                )}
                <Button variant="outline" asChild>
                  <Link href={`/dashboard/hr/onboarding/fill/${c.id}/preboarding`}>
                    <ClipboardEdit className="mr-2 h-4 w-4" /> Fill in for the candidate
                  </Link>
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                If the candidate didn&apos;t get the e-mail, check the address above or copy the link and send it to
                them directly. The link is personal to this candidate. If they can&apos;t use the link (for example they
                gave you a paper copy), fill it in for them; it is recorded as entered by you.
              </p>
            </Section>
          )}

          {c.status === "DECLINED" && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <p className="font-medium">Declined / withdrawn</p>
              <p>{c.declined_reason}</p>
            </div>
          )}

          {c.offer_accepted_date && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-900">
              <p className="font-medium">
                Offer accepted on {c.offer_accepted_date}
                {c.offer_notes ? ` — ${c.offer_notes}` : ""}
              </p>
              {offerDocs.map((d) => (
                <DocLink key={d.id} doc={d} />
              ))}
            </div>
          )}

          <OnboardingSection c={c} />

          {/* ---- pre-boarding answers ---- */}
          {c.preboarding_submitted_at && (
            <Section title={`Pre-boarding form (received ${formatDateTime(c.preboarding_submitted_at)})`}>
              {c.preboarding_filled_by_staff && (
                <p className="rounded bg-amber-50 p-2 text-sm text-amber-900">
                  Entered by {c.preboarding_filled_by_staff.name} on behalf of the candidate.
                </p>
              )}
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                {c.preboarding_answers.map((a) => (
                  <div key={a.key} className={a.value.length > 60 ? "sm:col-span-2" : ""}>
                    <dt className="text-muted-foreground">{a.label}</dt>
                    <dd
                      className={`font-medium ${
                        ["criminal_conviction", "dismissed_before", "conflict_of_interest"].includes(a.key) &&
                        a.value === "YES"
                          ? "text-red-700"
                          : ""
                      }`}
                    >
                      {a.value === "YES" ? "Yes" : a.value === "NO" ? "No" : a.value}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-wrap gap-2 pt-2">
                {docs.map((d) => (
                  <DocLink key={d.id} doc={d} />
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Consents given: reference checks {c.consents.consent_reference_check ? "✓" : "✗"}, verification{" "}
                {c.consents.consent_verification ? "✓" : "✗"}, declaration {c.consents.declaration ? "✓" : "✗"}
              </p>
            </Section>
          )}

          {/* ---- referees from the application ---- */}
          {(c.referees.length > 0 || c.hr_contact) && ["PREBOARDING_SUBMITTED", "OFFER_ACCEPTED"].includes(c.status) && (
            <Section title="Referees and employer contact (from the application)">
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                {[...c.referees, ...(c.hr_contact ? [{ ...c.hr_contact, _hr: true } as any] : [])].map((r: any, i) => (
                  <div key={i} className="rounded border p-3">
                    <p className="font-medium">
                      {r._hr ? "HR contact: " : `Referee ${i + 1}: `}
                      {[r.title, r.name].filter(Boolean).join(" ")}
                    </p>
                    <p className="text-muted-foreground">{[r.position, r.employer].filter(Boolean).join(", ")}</p>
                    <p>{[r.phone, r.email].filter(Boolean).join(" · ")}</p>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* ---- due diligence ---- */}
          {["PREBOARDING_SUBMITTED", "OFFER_ACCEPTED"].includes(c.status) && (
            <Section title="Due diligence">
              {c.due_diligence.concerns.length > 0 && (
                <p className="flex items-center gap-1 text-sm text-red-700">
                  <AlertTriangle className="h-4 w-4" /> Concern recorded: {c.due_diligence.concerns.join("; ")}
                </p>
              )}
              <div className="space-y-3">
                {c.due_diligence.items.map((item) => {
                  const cur = dd[item.key] || { status: "PENDING", note: "" };
                  return (
                    <div key={item.key} className="grid gap-2 rounded border p-3 sm:grid-cols-[1fr_190px]">
                      <div className="space-y-1">
                        <p className="text-sm font-medium">{item.label}</p>
                        {canEditDD ? (
                          <Input
                            placeholder={
                              cur.status === "CONCERN" || cur.status === "NOT_APPLICABLE"
                                ? "Note required"
                                : "Note (optional) – who you spoke to, what was confirmed"
                            }
                            value={cur.note}
                            onChange={(e) => setDD({ ...dd, [item.key]: { ...cur, note: e.target.value } })}
                          />
                        ) : (
                          item.note && <p className="text-sm text-muted-foreground">{item.note}</p>
                        )}
                        {item.by && (
                          <p className="text-xs text-muted-foreground">
                            Updated by {item.by} {formatDateTime(item.at)}
                          </p>
                        )}
                      </div>
                      {canEditDD ? (
                        <select
                          className="h-10 rounded-md border bg-white px-2 text-sm"
                          value={cur.status}
                          aria-label={`Status: ${item.label}`}
                          onChange={(e) => setDD({ ...dd, [item.key]: { ...cur, status: e.target.value } })}
                        >
                          {DD_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-sm">{DD_OPTIONS.find((o) => o.value === item.status)?.label}</span>
                      )}
                    </div>
                  );
                })}
              </div>
              {canEditDD && (
                <Button
                  variant="outline"
                  onClick={() => saveDD.mutate({ id: c.id, items: dd })}
                  disabled={!ddDirty || saveDD.isPending}
                >
                  {saveDD.isPending ? "Saving…" : "Save checklist"}
                </Button>
              )}
            </Section>
          )}

          {/* ---- record offer acceptance ---- */}
          {c.status === "PREBOARDING_SUBMITTED" && (
            <Section title="Offer accepted (by e-mail)">
              <p className="text-sm text-muted-foreground">
                AHNi sends the offer by e-mail. When the candidate replies accepting it, record it here. Due diligence
                must be complete first{c.due_diligence.complete ? "" : " (save the checklist with every item done)"}.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="offer-date">Date the candidate accepted *</Label>
                  <Input id="offer-date" type="date" max={today} value={offerDate} onChange={(e) => setOfferDate(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="offer-file">Copy of the acceptance e-mail or signed offer (optional)</Label>
                  <Input
                    id="offer-file"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.eml,.msg"
                    onChange={(e) => setOfferFile(e.target.files?.[0] || null)}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="offer-notes">Notes (optional)</Label>
                  <Textarea
                    id="offer-notes"
                    rows={2}
                    placeholder="e.g. Accepted by e-mail; resumption date agreed 1 December"
                    value={offerNotes}
                    onChange={(e) => setOfferNotes(e.target.value)}
                  />
                </div>
              </div>
              <Button
                onClick={() =>
                  recordOffer.mutate({ id: c.id, date: offerDate, notes: offerNotes, file: offerFile })
                }
                disabled={!offerDate || !c.due_diligence.complete || ddDirty || recordOffer.isPending}
                title={ddDirty ? "Save the checklist first" : !c.due_diligence.complete ? "Complete due diligence first" : undefined}
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                {recordOffer.isPending ? "Saving…" : "Record offer accepted"}
              </Button>
              {!ddComplete && (
                <p className="text-xs text-muted-foreground">
                  Every due diligence item must be “Done” or “Not applicable” before the offer can be recorded.
                </p>
              )}
            </Section>
          )}

          {/* ---- decline ---- */}
          {canDecline && (
            <div className="border-t pt-4">
              {!declining ? (
                <Button variant="ghost" className="text-red-600" onClick={() => setDeclining(true)}>
                  <XCircle className="mr-2 h-4 w-4" /> Candidate declined / withdrew
                </Button>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="decline-reason">Reason *</Label>
                  <Textarea
                    id="decline-reason"
                    rows={2}
                    placeholder="e.g. Declined the offer by e-mail – accepted another job"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button
                      variant="destructive"
                      disabled={!reason.trim() || decline.isPending}
                      onClick={() => decline.mutate({ id: c.id, reason })}
                    >
                      {decline.isPending ? "Saving…" : "Mark as declined"}
                    </Button>
                    <Button variant="outline" onClick={() => setDeclining(false)}>
                      Cancel
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">Any pre-boarding link sent to the candidate stops working.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-3">
    <h3 className="border-b pb-1 font-semibold">{title}</h3>
    {children}
  </section>
);

const DocLink = ({ doc }: { doc: PipelineCandidate["documents"][number] }) =>
  doc.url ? (
    <a
      href={doc.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 rounded border bg-white px-2 py-1 text-sm hover:bg-muted"
    >
      <FileText className="h-4 w-4" /> {doc.category_label}: {doc.label || "file"}
      <ExternalLink className="h-3 w-3" />
    </a>
  ) : (
    <span className="text-sm text-muted-foreground">
      {doc.category_label}: {doc.label} (file unavailable)
    </span>
  );

export default CandidateOfferDialog;
