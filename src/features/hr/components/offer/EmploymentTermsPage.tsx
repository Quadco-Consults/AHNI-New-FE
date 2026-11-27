"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loading } from "@/components/Loading";
import { confirmDialog } from "@/components/ConfirmDialogHost";
import { ArrowDown, ArrowUp, Download, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { downloadEmploymentTermsPdf } from "@/features/hr/utils/employmentTermsPdf";
import { useEmploymentTerms, usePublishTerms } from "@/features/hr/controllers/offerPipelineController";
import TermsDocument, { TermsSummary } from "./TermsDocument";

type Section = { heading: string; text: string };

const move = <T,>(list: T[], i: number, dir: -1 | 1) => {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

/** HR maintains AHNi's employment terms (laid out like the Purchase Order terms). Each save is a new version. */
const EmploymentTermsPage = () => {
  const { data, isLoading } = useEmploymentTerms();
  const publish = usePublishTerms();
  const current = data?.current;

  const [title, setTitle] = useState("");
  const [intro, setIntro] = useState("");
  const [summary, setSummary] = useState<string[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [statement, setStatement] = useState("");

  useEffect(() => {
    if (!current) return;
    setTitle(current.title);
    setIntro(current.introduction);
    setSummary(current.summary || []);
    // a version-1 document (list of conditions) opens as one section per condition
    setSections(
      current.sections?.length
        ? current.sections
        : (current.conditions || []).map((c, i) => ({ heading: `Condition ${i + 1}`, text: c }))
    );
    setStatement(current.acceptance_statement || "");
  }, [current]);

  if (isLoading || !current) return <Loading />;

  const draft = { version: current.version + 1, title, introduction: intro, summary, sections, acceptance_statement: statement };
  const dirty =
    JSON.stringify([title, intro, summary, sections, statement]) !==
    JSON.stringify([current.title, current.introduction, current.summary || [], current.sections || [], current.acceptance_statement || ""]);

  const save = async () => {
    const ok = await confirmDialog({
      title: `Save as version ${current.version + 1}?`,
      description:
        "New staff will be asked to accept this version from now on. Everyone who already accepted keeps their earlier version on record.",
      confirmText: "Save new version",
    });
    if (ok)
      publish.mutate({
        title,
        introduction: intro,
        summary: summary.filter((x) => x.trim()),
        sections: sections.filter((s) => s.heading.trim() || s.text.trim()),
        acceptance_statement: statement,
      });
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Employment Terms &amp; Conditions</h1>
          <p className="mt-1 text-muted-foreground">
            Laid out like the Standard Purchase Order Terms and Conditions. New staff read the summary and the full
            terms, tick the acceptance box and submit before the onboarding form.
          </p>
        </div>
        <Badge variant="outline">Current: v{current.version}</Badge>
      </div>

      {current.is_placeholder && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          This is <b>draft text</b>, not AHNi&apos;s approved terms. Replace it with the approved terms and conditions
          of employment (Edit tab) before sending onboarding links to new staff.
        </div>
      )}

      <Tabs defaultValue="preview">
        <TabsList>
          <TabsTrigger value="preview">Preview (as staff see it)</TabsTrigger>
          <TabsTrigger value="edit">Edit</TabsTrigger>
          <TabsTrigger value="history">Versions</TabsTrigger>
        </TabsList>

        <TabsContent value="preview" className="space-y-4">
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadEmploymentTermsPdf(dirty ? { ...draft, is_placeholder: false } : current).catch(() =>
                  toast.error("Could not create the PDF")
                )
              }
            >
              <Download className="mr-1 h-4 w-4" /> Download PDF
            </Button>
          </div>
          <TermsSummary doc={dirty ? draft : current} />
          <div className="rounded-lg border bg-white p-6">
            <TermsDocument doc={dirty ? { ...draft, is_placeholder: false } : current} />
          </div>
          {dirty && <p className="text-sm text-amber-700">Showing your unsaved changes.</p>}
        </TabsContent>

        <TabsContent value="edit" className="space-y-6">
          <div className="space-y-4 rounded-lg border bg-white p-5">
            <div className="space-y-1.5">
              <Label htmlFor="t-title">Title</Label>
              <Input id="t-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-intro">Introductory paragraph</Label>
              <Textarea id="t-intro" rows={5} value={intro} onChange={(e) => setIntro(e.target.value)} />
            </div>
          </div>

          <div className="space-y-3 rounded-lg border bg-white p-5">
            <div>
              <h2 className="font-semibold">Summary of key terms</h2>
              <p className="text-sm text-muted-foreground">Shown first, like the summary box on a Purchase Order.</p>
            </div>
            {summary.map((item, i) => (
              <div key={i} className="flex items-start gap-2">
                <span className="mt-2 w-6 text-right text-sm font-medium">{i + 1}.</span>
                <Textarea rows={2} value={item} onChange={(e) => setSummary(summary.map((x, j) => (j === i ? e.target.value : x)))} />
                <div className="flex flex-col">
                  <Button type="button" size="icon" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => setSummary(move(summary, i, -1))}>
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" aria-label="Move down" disabled={i === summary.length - 1} onClick={() => setSummary(move(summary, i, 1))}>
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                </div>
                <Button type="button" size="icon" variant="ghost" aria-label="Remove" onClick={() => setSummary(summary.filter((_, j) => j !== i))}>
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setSummary([...summary, ""])}>
              <Plus className="mr-1 h-4 w-4" /> Add key term
            </Button>
          </div>

          <div className="space-y-3 rounded-lg border bg-white p-5">
            <div>
              <h2 className="font-semibold">Sections</h2>
              <p className="text-sm text-muted-foreground">
                Numbered automatically. Start a line with (a), (b), (c)… to show it as a sub-clause.
              </p>
            </div>
            {sections.map((s, i) => (
              <div key={i} className="space-y-2 rounded-lg border p-3">
                <div className="flex items-center gap-2">
                  <span className="w-8 text-right font-bold">{i + 1}.</span>
                  <Input
                    placeholder="Heading, e.g. CONFIDENTIALITY"
                    value={s.heading}
                    onChange={(e) => setSections(sections.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)))}
                  />
                  <Button type="button" size="icon" variant="ghost" aria-label="Move section up" disabled={i === 0} onClick={() => setSections(move(sections, i, -1))}>
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" aria-label="Move section down" disabled={i === sections.length - 1} onClick={() => setSections(move(sections, i, 1))}>
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" aria-label="Remove section" onClick={() => setSections(sections.filter((_, j) => j !== i))}>
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
                <Textarea
                  rows={5}
                  value={s.text}
                  onChange={(e) => setSections(sections.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
                />
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setSections([...sections, { heading: "", text: "" }])}>
              <Plus className="mr-1 h-4 w-4" /> Add section
            </Button>
          </div>

          <div className="space-y-2 rounded-lg border bg-white p-5">
            <Label htmlFor="t-accept">Acceptance statement (the box the new staff member ticks)</Label>
            <Textarea id="t-accept" rows={2} value={statement} onChange={(e) => setStatement(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={!dirty} onClick={() => {
              setTitle(current.title); setIntro(current.introduction); setSummary(current.summary || []);
              setSections(current.sections || []); setStatement(current.acceptance_statement || "");
            }}>
              Discard changes
            </Button>
            <Button onClick={save} disabled={!dirty || publish.isPending || !sections.some((s) => s.heading.trim() && s.text.trim())}>
              {publish.isPending ? "Saving…" : `Save as version ${current.version + 1}`}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="history">
          <ul className="divide-y rounded-lg border bg-white text-sm">
            {data?.versions.map((v) => (
              <li key={v.id} className="flex items-center justify-between p-3">
                <span>
                  v{v.version} · {v.title}
                  {v.is_placeholder && <span className="text-amber-700"> (draft text)</span>}
                </span>
                <span className="text-muted-foreground">
                  {new Date(v.created_datetime).toLocaleDateString("en-GB")} · accepted by {v.accepted_count ?? 0}
                </span>
              </li>
            ))}
          </ul>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EmploymentTermsPage;
