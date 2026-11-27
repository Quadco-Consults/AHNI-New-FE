"use client";

import Link from "next/link";
import { Check, ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/Loading";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SelectionCandidate, useSelectionDetail } from "@/features/hr/controllers/selectionController";
import { AssessmentSections, DocumentLinks, Field, Section, TYPE_LABEL, formatDate } from "./AssessmentSections";

/** "View" on the Selection page: everything needed to decide on one candidate. */
const CandidateAssessmentDialog = ({
  id,
  onClose,
  onSelect,
  onNotSelect,
}: {
  id: string | null;
  onClose: () => void;
  onSelect: (c: SelectionCandidate) => void;
  onNotSelect: (c: SelectionCandidate) => void;
}) => {
  const { data: c, isLoading, isError, refetch } = useSelectionDetail(id);

  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className='max-h-[90vh] max-w-3xl overflow-y-auto'>
        {isLoading || (!c && !isError) ? (
          <div className='py-10'>
            <DialogTitle className='sr-only'>Loading candidate</DialogTitle>
            <Loading />
          </div>
        ) : isError || !c ? (
          <div className='space-y-2 py-10 text-center'>
            <DialogTitle>The candidate couldn&apos;t be loaded.</DialogTitle>
            <Button variant='outline' onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <div className='space-y-4'>
            <DialogHeader>
              <DialogTitle className='text-xl'>{c.name}</DialogTitle>
              <DialogDescription>
                {c.advertisement_title}
                {c.job_type ? ` · ${TYPE_LABEL[c.job_type] || c.job_type} advert` : ""} · {c.applicant_type}
              </DialogDescription>
            </DialogHeader>

            <Section title='Candidate'>
              <div className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
                <Field label='Email' value={c.email} />
                <Field label='Phone' value={c.phone} />
                <Field label='Applied' value={formatDate(c.applied_at)} />
                <Field label='Status' value={c.status_label.replace(/_/g, " ").toLowerCase().replace(/^./, (x) => x.toUpperCase())} />
                <Field label='Assessment' value={c.assessment} />
              </div>
              <div className='mt-3'>
                <DocumentLinks c={c} />
              </div>
            </Section>

            <AssessmentSections c={c} />

            <div className='flex flex-wrap items-center justify-between gap-3 border-t pt-4'>
              <Link
                href={`/dashboard/hr/advertisement/${c.advertisement_id}/submitted-applications/${c.id}`}
                className='inline-flex items-center gap-1 text-sm text-primary hover:underline'
              >
                Full application <ExternalLink className='h-4 w-4' />
              </Link>
              {c.awaiting_decision ? (
                <div className='flex gap-2'>
                  <Button variant='outline' onClick={() => onNotSelect(c)}>
                    <X className='mr-1 h-4 w-4' /> Not selected
                  </Button>
                  <Button onClick={() => onSelect(c)}>
                    <Check className='mr-1 h-4 w-4' /> Select
                  </Button>
                </div>
              ) : (
                <span className='text-sm text-muted-foreground'>No decision needed at this stage.</span>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default CandidateAssessmentDialog;
