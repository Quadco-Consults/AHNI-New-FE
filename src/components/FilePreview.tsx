"use client";

import AttachmentCard from "@/components/documents/AttachmentCard";

type TProps = {
  id?: string;
  file: string;
  name: string;
  documentType?: string;
  showDeleteIcon?: boolean;
  timestamp: string;
  isLoading?: boolean;
  onDeleteDocument?: (id: string) => void;
};

/**
 * Kept for the screens that already use it; renders the standard AttachmentCard, whose View button
 * opens the standard DocumentViewer.
 */
export default function FilePreview({
  id,
  file,
  name,
  documentType,
  timestamp,
  showDeleteIcon,
  isLoading,
  onDeleteDocument,
}: TProps) {
  return (
    <AttachmentCard
      document={{ id, url: file, name, documentType, uploadedAt: timestamp }}
      onDelete={showDeleteIcon && onDeleteDocument ? () => onDeleteDocument(id ?? "") : undefined}
      deleting={isLoading}
    />
  );
}
