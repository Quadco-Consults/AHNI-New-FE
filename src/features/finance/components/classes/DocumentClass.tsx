"use client";

/**
 * The class (donor budget line) a document is charged to, read-only for everyone, with a small
 * "Change class" control for Finance that calls projects/classes/set/.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiMessage, ClassDocument, isFinanceUser, setDocumentClass } from "./classApi";
import ClassPickerDialog from "./ClassPickerDialog";

type Props = {
  document: ClassDocument;
  id?: string | number | null;
  /** The document's project: its id, or a nested {id} object. */
  projectId?: any;
  label?: string | null;
  classId?: string | null;
  /** Called with the new label after Finance changes the class. */
  onChanged?: (label: string | null, classId: string | null) => void;
  className?: string;
  compact?: boolean;
};

export default function DocumentClass({ document, id, projectId, label, classId, onChanged, className = "", compact }: Props) {
  const [finance, setFinance] = useState(false);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [shown, setShown] = useState<{ label: string | null; id: string | null }>({ label: label || null, id: classId || null });

  useEffect(() => setFinance(isFinanceUser()), []);
  useEffect(() => setShown({ label: label || null, id: classId || null }), [label, classId]);

  const rawProject = projectId && typeof projectId === "object" ? projectId.id : projectId;
  const project = rawProject ? String(rawProject) : "";
  const reason = !id ? "This record is not saved yet." : !project ? "This record has no project, so a class cannot be set." : "";

  const pick = async (cls: { id: string; label: string } | null) => {
    if (!id) return;
    setSaving(true);
    try {
      const r = await setDocumentClass(document, String(id), cls ? cls.id : null);
      const next = { label: cls ? (r.label || cls.label) : null, id: cls ? cls.id : null };
      setShown(next);
      onChanged?.(next.label, next.id);
      toast.success(r.message);
      setOpen(false);
    } catch (e) {
      toast.error(apiMessage(e, "The class could not be changed."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${compact ? "text-xs" : "text-sm"} ${className}`}>
      <span className="text-gray-600 print:text-black">Class:</span>
      {shown.label
        ? <span className="font-mono text-gray-900 break-all">{shown.label}</span>
        : <span className="italic text-amber-700 print:text-black">Not yet classified</span>}
      {finance && (
        <>
          <button type="button" disabled={!!reason || saving} title={reason || "Choose the class this is charged to"}
                  onClick={() => setOpen(true)}
                  className="text-xs font-medium text-blue-700 underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline print:hidden">
            {saving ? "Saving..." : "Change class"}
          </button>
          {reason && <span className="text-xs text-gray-500 print:hidden">({reason})</span>}
          <ClassPickerDialog open={open} onOpenChange={setOpen} projectId={project} currentId={shown.id}
                             saving={saving} onPick={pick} />
        </>
      )}
    </div>
  );
}
