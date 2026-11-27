"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import {
  unwrapApi,
  useCreateAptitudeTest,
  useDuplicateTest,
} from "@/features/hr/controllers/aptitudeTestController";
import { CreateAptitudeTestForm } from "@/features/hr/types";
import { FieldLabel } from "@/components/ui/info-tip";
import { hrFormHelp } from "@/content/fieldHelp/hr";
import { cn } from "@/lib/utils";
import { advertBuilderPath, findResults, hubBuilderPath } from "./builder/shared";
import { useGetJobAdvertisements } from "@/features/hr/controllers/jobAdvertisementController";

interface CreateTestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Fixed advert (opened from an advert's tab). Without it, HR picks the advert. */
  advertisementId?: string;
}

/** Start a test (blank, or a copy of an earlier one) and open it in the test builder. */
const CreateTestDialog = ({ open, onOpenChange, advertisementId }: CreateTestDialogProps) => {
  const router = useRouter();
  const createTest = useCreateAptitudeTest();
  const duplicate = useDuplicateTest();
  const [mode, setMode] = useState<"blank" | "copy">("blank");
  const [sourceId, setSourceId] = useState("");
  const [copyTitle, setCopyTitle] = useState("");
  const [pickedAdvert, setPickedAdvert] = useState("");
  const targetAdvert = advertisementId || pickedAdvert;

  const { data: advertsData, isLoading: loadingAdverts } = useGetJobAdvertisements({
    size: 200,
    enabled: open && !advertisementId,
  });
  // untitled drafts can't be told apart, so leave them out
  const adverts: any[] = findResults(advertsData).filter((a: any) => String(a.title || "").trim());

  const form = useForm<CreateAptitudeTestForm>({
    defaultValues: {
      advertisement: advertisementId,
      title: "",
      description: "",
      duration_minutes: 60,
      passing_score: 70,
    },
  });

  // Every earlier test (any advert) that can be used as a starting point
  const { data: allTests, isLoading: loadingTests } = useQuery({
    queryKey: ["aptitude-tests", "all-for-copy"],
    queryFn: async () => (await AxiosWithToken.get(`/hr/jobs/aptitude-tests/?size=200`)).data,
    enabled: open && mode === "copy",
  });
  const tests: any[] = findResults(allTests);

  const openBuilder = (body: any) => {
    const created = unwrapApi(body);
    onOpenChange(false);
    form.reset();
    setSourceId("");
    setCopyTitle("");
    if (created?.id)
      router.push(advertisementId ? advertBuilderPath(advertisementId, created.id) : hubBuilderPath(created.id));
  };

  const onSubmit = async (data: CreateAptitudeTestForm) => {
    // total marks follow the questions added in the builder
    const { total_marks: _ignored, ...rest } = data as CreateAptitudeTestForm & { total_marks?: number };
    if (!targetAdvert) return;
    openBuilder(await createTest.mutateAsync({ ...rest, advertisement: targetAdvert } as CreateAptitudeTestForm));
  };

  const onCopy = async () => {
    if (!sourceId || !targetAdvert) return;
    openBuilder(
      await duplicate.mutateAsync({
        testId: sourceId,
        advertisement: targetAdvert,
        title: copyTitle.trim() || undefined,
      })
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create aptitude test</DialogTitle>
          <DialogDescription>
            Set up the test, then write or import its questions in the test builder.
          </DialogDescription>
        </DialogHeader>

        {!advertisementId && (
          <div className="space-y-2">
            <Label>Job advert this test is for *</Label>
            <Select value={pickedAdvert} onValueChange={setPickedAdvert}>
              <SelectTrigger>
                <SelectValue placeholder={loadingAdverts ? "Loading adverts…" : "Choose the advert"} />
              </SelectTrigger>
              <SelectContent>
                {adverts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.title}
                    {a.status ? ` (${String(a.status).toLowerCase()})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              The test appears on that advert&apos;s Aptitude Tests tab, where it is sent to shortlisted candidates.
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
          {(
            [
              ["blank", "Start a new test"],
              ["copy", "Copy an earlier test"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              className={cn(
                "rounded-md px-3 py-2 text-sm font-medium",
                mode === value ? "bg-white shadow-sm" : "text-muted-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "blank" ? (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Test title *</Label>
              <Input
                id="title"
                placeholder="e.g. Admin Officer aptitude test"
                {...form.register("title", { required: true })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Instructions to candidates</Label>
              <Textarea
                id="description"
                placeholder="e.g. Answer all questions. Section C: answer one question."
                rows={3}
                {...form.register("description")}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <FieldLabel htmlFor="duration_minutes" info={hrFormHelp.testDuration} infoLabel="Time limit (minutes)">
                  Time limit (minutes) *
                </FieldLabel>
                <Input
                  id="duration_minutes"
                  type="number"
                  min="1"
                  max="300"
                  {...form.register("duration_minutes", { required: true, valueAsNumber: true })}
                />
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor="passing_score" info={hrFormHelp.passingScore} infoLabel="Pass mark (%)">
                  Pass mark (%) *
                </FieldLabel>
                <Input
                  id="passing_score"
                  type="number"
                  min="0"
                  max="100"
                  {...form.register("passing_score", { required: true, valueAsNumber: true })}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Total marks are added up from the questions you put on the test.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createTest.isPending || !targetAdvert}>
                {createTest.isPending ? "Creating…" : "Create and add questions"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Test to copy</Label>
              <Select value={sourceId} onValueChange={setSourceId}>
                <SelectTrigger>
                  <SelectValue placeholder={loadingTests ? "Loading…" : "Choose a test"} />
                </SelectTrigger>
                <SelectContent>
                  {tests.length === 0 && !loadingTests && (
                    <div className="p-2 text-sm text-muted-foreground">No tests yet.</div>
                  )}
                  {tests.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.title} — {t.advertisement_title || "advert"} ({t.question_count ?? 0} questions)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                The copy is a new draft on the chosen advert with the same settings, sections and questions. Change
                anything you need before publishing; the original is not affected.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="copy-title">Title for the copy</Label>
              <Input
                id="copy-title"
                value={copyTitle}
                placeholder="Leave blank to use the original title + (copy)"
                onChange={(e) => setCopyTitle(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={onCopy} disabled={!sourceId || !targetAdvert || duplicate.isPending}>
                {duplicate.isPending ? "Copying…" : "Copy and open"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default CreateTestDialog;
