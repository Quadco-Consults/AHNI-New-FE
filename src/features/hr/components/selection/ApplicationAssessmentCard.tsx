"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import Card from "@/components/Card";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useNotSelectCandidate,
  useSelectCandidate,
  useSelectionDetail,
} from "@/features/hr/controllers/selectionController";
import { AssessmentSections, DocumentLinks } from "./AssessmentSections";

/**
 * On the full application page: documents, the assessment (test, each
 * interviewer, final score) and - when the candidate is waiting for a
 * decision - Select / Not selected.
 */
const ApplicationAssessmentCard = ({ applicationId }: { applicationId: string }) => {
  const { data: c, isLoading } = useSelectionDetail(applicationId);
  const select = useSelectCandidate();
  const notSelect = useNotSelectCandidate();
  const [confirmSelect, setConfirmSelect] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  if (isLoading || !c) return null;
  const assessed = !!(c.test || c.interview || c.final);

  return (
    <div className='space-y-4'>
      <Card>
        <h2 className='mb-3 text-lg font-medium'>Documents</h2>
        <DocumentLinks c={c} />
      </Card>

      {(assessed || c.awaiting_decision) && (
        <Card className='space-y-4'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div>
              <h2 className='text-lg font-medium'>Assessment</h2>
              <p className='text-sm text-muted-foreground'>{c.assessment}</p>
            </div>
            {c.awaiting_decision && (
              <div className='flex gap-2'>
                <Button
                  variant='outline'
                  disabled={notSelect.isPending || select.isPending}
                  onClick={() => {
                    setReason("");
                    setRejecting(true);
                  }}
                >
                  <X className='mr-1 h-4 w-4' /> Not selected
                </Button>
                <Button disabled={notSelect.isPending || select.isPending} onClick={() => setConfirmSelect(true)}>
                  <Check className='mr-1 h-4 w-4' /> Select
                </Button>
              </div>
            )}
          </div>
          <AssessmentSections c={c} />
        </Card>
      )}

      <ConfirmationDialog
        open={confirmSelect}
        title={`Select ${c.name}?`}
        description={
          `They'll be marked Selected for ${c.advertisement_title} and move to Pre-boarding & Onboarding, where you send them the pre-boarding form.` +
          (c.interview_status_behind
            ? " Their interview was scored but their status was never updated, so it will be recorded as Interviewed first."
            : "")
        }
        loading={select.isPending}
        onCancel={() => setConfirmSelect(false)}
        onOk={() => select.mutate(c, { onSettled: () => setConfirmSelect(false) })}
      />

      <Dialog open={rejecting} onOpenChange={setRejecting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark {c.name} as not selected?</DialogTitle>
            <DialogDescription>
              Their application for {c.advertisement_title} will be closed as rejected. The reason is kept in the
              application notes.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder='Reason (required), e.g. another candidate scored higher'
            aria-label='Reason for not selecting'
            rows={3}
          />
          <DialogFooter>
            <Button variant='outline' onClick={() => setRejecting(false)}>
              Cancel
            </Button>
            <Button
              variant='destructive'
              disabled={!reason.trim() || notSelect.isPending}
              onClick={() =>
                notSelect.mutate({ candidate: c, reason: reason.trim() }, { onSuccess: () => setRejecting(false) })
              }
            >
              Mark as not selected
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ApplicationAssessmentCard;
