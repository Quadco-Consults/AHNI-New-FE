"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  AlertCircle,
  BookOpen,
  Download,
  FileText,
  Pencil,
  Pin,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type PolicyCategory = "POLICY" | "HANDBOOK" | "PROCEDURE" | "FORM" | "OTHER";

interface PolicyDocument {
  id: string;
  title: string;
  category: PolicyCategory;
  category_display?: string;
  description?: string;
  file?: string | null;
  file_name?: string | null;
  file_size?: number | null;
  uploaded_by?: string | null;
  uploaded_by_name?: string | null;
  created_datetime?: string | null;
  updated_datetime?: string | null;
}

const API = "hr/policy-documents/";

/** The manual every staff member should be able to find, even before HR uploads it. */
const PINNED_MANUAL_TITLE = "AHNi Shared Services Policies and Procedures Manual";

const CATEGORIES: { value: PolicyCategory; label: string }[] = [
  { value: "POLICY", label: "Policy" },
  { value: "HANDBOOK", label: "Handbook" },
  { value: "PROCEDURE", label: "Procedure" },
  { value: "FORM", label: "Form" },
  { value: "OTHER", label: "Other" },
];

const CATEGORY_COLORS: Record<PolicyCategory, string> = {
  POLICY: "bg-blue-100 text-blue-800 border-blue-200",
  HANDBOOK: "bg-purple-100 text-purple-800 border-purple-200",
  PROCEDURE: "bg-teal-100 text-teal-800 border-teal-200",
  FORM: "bg-amber-100 text-amber-800 border-amber-200",
  OTHER: "bg-gray-100 text-gray-800 border-gray-200",
};

const ACCEPTED_FILES =
  ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.rtf,.odt,.png,.jpg,.jpeg";

const normalizeTitle = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();

/** Pull the list out of the API's response wrappers. */
const extractRows = (payload: any): PolicyDocument[] => {
  let current = payload;
  for (let depth = 0; depth < 5 && current; depth++) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.results)) return current.results;
    if (Array.isArray(current.data)) return current.data;
    current = current.data ?? current.results;
  }
  return [];
};

const extractMeta = (payload: any): { can_manage?: boolean } => {
  let current = payload;
  for (let depth = 0; depth < 4 && current; depth++) {
    if (typeof current.can_manage === "boolean") return current;
    current = current.data;
  }
  return {};
};

const errorMessage = (error: any, fallback: string) => {
  const data = error?.response?.data;
  if (!data) return error?.message || fallback;
  if (typeof data.message === "string" && data.message) return data.message;
  if (typeof data.detail === "string" && data.detail) return data.detail;
  const first = Object.values(data).find((v) => Array.isArray(v) && v.length);
  return first ? String((first as any[])[0]) : fallback;
};

const formatSize = (bytes?: number | null) => {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "-" : format(d, "MMM dd, yyyy");
};

interface FormState {
  id?: string;
  title: string;
  category: PolicyCategory;
  description: string;
  file: File | null;
  currentFileName?: string | null;
}

const emptyForm = (): FormState => ({
  title: "",
  category: "POLICY",
  description: "",
  file: null,
});

export default function PoliciesPage() {
  const [documents, setDocuments] = useState<PolicyDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"ALL" | PolicyCategory>("ALL");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<PolicyDocument | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [listRes, metaRes] = await Promise.all([
        AxiosWithToken.get(API),
        AxiosWithToken.get(`${API}meta/`).catch(() => null),
      ]);
      setDocuments(extractRows(listRes.data));
      setCanManage(!!extractMeta(metaRes?.data).can_manage);
    } catch (error: any) {
      setLoadError(errorMessage(error, "Could not load policies. Please try again."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const manualDocument = useMemo(
    () =>
      documents.find(
        (d) => normalizeTitle(d.title || "") === normalizeTitle(PINNED_MANUAL_TITLE)
      ) || null,
    [documents]
  );

  const matchesFilters = useCallback(
    (title: string, description: string, cat: PolicyCategory) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q || title.toLowerCase().includes(q) || description.toLowerCase().includes(q);
      const matchesCategory = category === "ALL" || category === cat;
      return matchesSearch && matchesCategory;
    },
    [search, category]
  );

  const visibleDocuments = useMemo(() => {
    const rows = documents.filter((d) =>
      matchesFilters(d.title || "", d.description || "", d.category)
    );
    // Keep the Shared Services manual pinned at the top
    return rows.sort((a, b) => {
      if (manualDocument && a.id === manualDocument.id) return -1;
      if (manualDocument && b.id === manualDocument.id) return 1;
      return (a.title || "").localeCompare(b.title || "");
    });
  }, [documents, matchesFilters, manualDocument]);

  const showManualPlaceholder =
    !loading &&
    !loadError &&
    !manualDocument &&
    matchesFilters(PINNED_MANUAL_TITLE, "", "POLICY");

  const openUpload = (prefillTitle?: string) => {
    setForm({ ...emptyForm(), title: prefillTitle || "" });
    setFormError(null);
    setDialogOpen(true);
  };

  const openEdit = (doc: PolicyDocument) => {
    setForm({
      id: doc.id,
      title: doc.title,
      category: doc.category,
      description: doc.description || "",
      file: null,
      currentFileName: doc.file_name,
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      setFormError("Enter a title.");
      return;
    }
    if (!form.id && !form.file) {
      setFormError("Choose a file to upload.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const body = new FormData();
      body.append("title", form.title.trim());
      body.append("category", form.category);
      body.append("description", form.description.trim());
      if (form.file) body.append("file", form.file);
      if (form.id) {
        await AxiosWithToken.patch(`${API}${form.id}/`, body);
        toast.success("Document updated");
      } else {
        await AxiosWithToken.post(API, body);
        toast.success("Document uploaded");
      }
      setDialogOpen(false);
      await load();
    } catch (error: any) {
      setFormError(errorMessage(error, "Could not save the document."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await AxiosWithToken.delete(`${API}${toDelete.id}/`);
      toast.success("Document removed");
      setToDelete(null);
      await load();
    } catch (error: any) {
      toast.error(errorMessage(error, "Could not remove the document."));
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = search.trim() !== "" || category !== "ALL";

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <BookOpen className="h-8 w-8 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Policies & Handbook</h1>
            <p className="text-sm text-gray-600">
              AHNi policies, staff handbook, procedures and forms published by HR and Admin.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => load()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          {canManage && (
            <Button onClick={() => openUpload()}>
              <Upload className="h-4 w-4 mr-2" />
              Upload document
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by title or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              value={category}
              onValueChange={(v) => setCategory(v as "ALL" | PolicyCategory)}
            >
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All categories</SelectItem>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasFilters && (
              <Button
                variant="ghost"
                onClick={() => {
                  setSearch("");
                  setCategory("ALL");
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* List */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-gray-500">Loading documents...</div>
          ) : loadError ? (
            <div className="p-8 flex flex-col items-center gap-2 text-center">
              <AlertCircle className="h-10 w-10 text-red-500" />
              <p className="font-medium">Unable to load documents</p>
              <p className="text-sm text-gray-500">{loadError}</p>
              <Button size="sm" variant="outline" onClick={() => load()}>
                Retry
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Uploaded by</TableHead>
                    <TableHead>Uploaded</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {showManualPlaceholder && (
                    <TableRow className="bg-blue-50/50">
                      <TableCell>
                        <div className="flex items-start gap-2">
                          <Pin className="h-4 w-4 mt-0.5 text-blue-600 flex-shrink-0" />
                          <div>
                            <div className="font-medium text-gray-900">{PINNED_MANUAL_TITLE}</div>
                            <div className="text-sm text-gray-500">
                              Not uploaded yet.
                              {canManage
                                ? " Upload the current version so all staff can read it."
                                : " HR / Admin will publish it here."}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={CATEGORY_COLORS.POLICY}>Policy</Badge>
                      </TableCell>
                      <TableCell className="text-sm text-gray-500">-</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-gray-600">
                          Not uploaded yet
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {canManage && (
                          <Button size="sm" onClick={() => openUpload(PINNED_MANUAL_TITLE)}>
                            <Upload className="h-3 w-3 mr-1" />
                            Upload
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )}

                  {visibleDocuments.map((doc) => {
                    const pinned = manualDocument?.id === doc.id;
                    return (
                      <TableRow key={doc.id} className={pinned ? "bg-blue-50/50" : undefined}>
                        <TableCell>
                          <div className="flex items-start gap-2">
                            {pinned ? (
                              <Pin className="h-4 w-4 mt-0.5 text-blue-600 flex-shrink-0" />
                            ) : (
                              <FileText className="h-4 w-4 mt-0.5 text-gray-400 flex-shrink-0" />
                            )}
                            <div>
                              <div className="font-medium text-gray-900">{doc.title}</div>
                              {doc.description && (
                                <div className="text-sm text-gray-500 line-clamp-2">
                                  {doc.description}
                                </div>
                              )}
                              {doc.file_name && (
                                <div className="text-xs text-gray-400">
                                  {doc.file_name}
                                  {doc.file_size ? ` (${formatSize(doc.file_size)})` : ""}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={CATEGORY_COLORS[doc.category] || CATEGORY_COLORS.OTHER}>
                            {doc.category_display ||
                              CATEGORIES.find((c) => c.value === doc.category)?.label ||
                              doc.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{doc.uploaded_by_name || "-"}</TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {formatDate(doc.updated_datetime || doc.created_datetime)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            {doc.file ? (
                              <Button size="sm" variant="outline" asChild>
                                <a href={doc.file} target="_blank" rel="noopener noreferrer">
                                  <Download className="h-3 w-3 mr-1" />
                                  Open
                                </a>
                              </Button>
                            ) : null}
                            {canManage && (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => openEdit(doc)}
                                  aria-label="Edit document"
                                >
                                  <Pencil className="h-3 w-3" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-red-600 hover:text-red-700"
                                  onClick={() => setToDelete(doc)}
                                  aria-label="Remove document"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {!showManualPlaceholder && visibleDocuments.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-sm text-gray-500">
                        {hasFilters
                          ? "No documents match your search."
                          : "No documents have been published yet."}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upload / edit dialog (HR / Admin) */}
      <Dialog open={dialogOpen} onOpenChange={(open) => !saving && setDialogOpen(open)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{form.id ? "Edit document" : "Upload document"}</DialogTitle>
            <DialogDescription>
              Published documents are visible to all staff.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="policy-title">Title</Label>
              <Input
                id="policy-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Staff Handbook 2026"
              />
            </div>
            <div className="space-y-1">
              <Label>Category</Label>
              <Select
                value={form.category}
                onValueChange={(v) => setForm((f) => ({ ...f, category: v as PolicyCategory }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="policy-description">Description (optional)</Label>
              <Textarea
                id="policy-description"
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="policy-file">
                {form.id ? "Replace file (optional)" : "File"}
              </Label>
              <Input
                id="policy-file"
                type="file"
                accept={ACCEPTED_FILES}
                onChange={(e) =>
                  setForm((f) => ({ ...f, file: e.target.files?.[0] || null }))
                }
              />
              <p className="text-xs text-gray-500">
                PDF, Word, Excel, PowerPoint, text or image; up to 25 MB.
                {form.id && form.currentFileName ? ` Current file: ${form.currentFileName}` : ""}
              </p>
            </div>
            {formError && (
              <div className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700">
                {formError}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : form.id ? "Save changes" : "Upload"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && !deleting && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove document?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{toDelete?.title}&quot; will no longer be available to staff.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? "Removing..." : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
