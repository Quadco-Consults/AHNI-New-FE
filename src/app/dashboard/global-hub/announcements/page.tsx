"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar, Search, Filter, Bell, Pin, Briefcase, MapPin, Clock, Plus, Pencil, Trash2 } from "lucide-react";
import { usePublishedJobAdvertisements } from "@/hooks/useJobAdvertisements";
import {
  useAnnouncements,
  useAnnouncementPermissions,
  useCreateAnnouncement,
  useUpdateAnnouncement,
  useDeleteAnnouncement,
  type Announcement as ApiAnnouncement,
} from "@/hooks/useAnnouncements";
import { format } from "date-fns";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: "low" | "medium" | "high" | "urgent";
  category: string;
  author: {
    name: string;
    department: string;
  };
  created_date: string;
  is_pinned: boolean;
  target_audience: string[];
  type: "general" | "job_vacancy";
  job_metadata?: {
    position: string;
    locations: string;
    deadline: string;
    number_of_positions: number;
    job_type: string;
    advertisement_id: string;
  };
  is_published?: boolean;
  event_date?: string;
  event_location?: string;
  raw?: ApiAnnouncement;
}

const ANNOUNCEMENT_TYPES: { value: ApiAnnouncement["announcement_type"]; label: string }[] = [
  { value: "general", label: "General Announcement" },
  { value: "maintenance", label: "Maintenance Notice" },
  { value: "life_event", label: "Staff Life Event" },
  { value: "policy", label: "Policy Update" },
  { value: "event", label: "Event/Activity" },
  { value: "safety", label: "Safety/Security Alert" },
  { value: "training", label: "Training/Development" },
];

const LIFE_EVENT_TYPES = [
  { value: "bereavement", label: "Bereavement" },
  { value: "wedding", label: "Wedding/Marriage" },
  { value: "birth", label: "Birth of Child" },
  { value: "promotion", label: "Promotion" },
  { value: "retirement", label: "Retirement" },
  { value: "award", label: "Award/Recognition" },
];

const PRIORITIES = ["low", "medium", "high", "urgent"] as const;

interface AnnouncementForm {
  title: string;
  content: string;
  announcement_type: string;
  life_event_type: string;
  priority: string;
  department: string;
  event_date: string;
  event_location: string;
  expiry_date: string;
  is_pinned: boolean;
  is_published: boolean;
}

const emptyAnnouncementForm = (): AnnouncementForm => ({
  title: "",
  content: "",
  announcement_type: "general",
  life_event_type: "",
  priority: "medium",
  department: "",
  event_date: "",
  event_location: "",
  expiry_date: "",
  is_pinned: false,
  is_published: true,
});

const pad2 = (n: number) => String(n).padStart(2, "0");
const toLocalDateInput = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

const formFromAnnouncement = (a: ApiAnnouncement): AnnouncementForm => ({
  title: a.title,
  content: a.content,
  announcement_type: a.announcement_type,
  life_event_type: a.life_event_type || "",
  priority: a.priority,
  department: a.department || "",
  event_date: a.event_date || "",
  event_location: a.event_location || "",
  expiry_date: toLocalDateInput(a.expiry_date),
  is_pinned: a.is_pinned,
  is_published: a.is_published,
});

export default function AnnouncementsPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [selectedPriority, setSelectedPriority] = useState<string>("all");
  const [selectedSource, setSelectedSource] = useState<"all" | "general" | "job_vacancy">("all");
  const [pinnedOnly, setPinnedOnly] = useState(false);

  // Create / edit / delete (HR, Admin, Communications; the backend decides)
  const { data: permissionData } = useAnnouncementPermissions();
  const canManage = !!permissionData?.can_manage;
  const createAnnouncement = useCreateAnnouncement();
  const updateAnnouncement = useUpdateAnnouncement();
  const deleteAnnouncement = useDeleteAnnouncement();
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AnnouncementForm>(emptyAnnouncementForm());
  const [confirmDelete, setConfirmDelete] = useState<Announcement | null>(null);
  const isSaving = createAnnouncement.isPending || updateAnnouncement.isPending;

  // Fetch published job advertisements
  const { data: jobAdsData, isLoading: isLoadingJobs } = usePublishedJobAdvertisements();
  const jobAdvertisements = jobAdsData?.data || [];

  // Fetch general announcements from backend
  const { data: announcementsData, isLoading: isLoadingAnnouncements } = useAnnouncements();
  const generalAnnouncements = announcementsData?.data || announcementsData?.results || [];

  // Convert general announcements from backend to unified format
  const formattedGeneralAnnouncements: Announcement[] = useMemo(() => {
    if (!Array.isArray(generalAnnouncements)) {
      return [];
    }
    return generalAnnouncements.map((announcement) => ({
      id: announcement.id,
      title: announcement.title,
      content: announcement.content,
      priority: announcement.priority,
      category: announcement.announcement_type_display || "General",
      type: "general" as const,
      author: {
        name: announcement.author_name,
        department: announcement.department || ""
      },
      created_date: announcement.published_date || announcement.created_datetime,
      is_pinned: announcement.is_pinned,
      target_audience: announcement.target_all_staff ? ["all"] : [],
      is_published: announcement.is_published,
      event_date: announcement.event_date,
      event_location: announcement.event_location,
      raw: announcement,
    }));
  }, [generalAnnouncements]);

  // Convert job advertisements to announcements
  const jobAnnouncements: Announcement[] = useMemo(() => {
    if (!Array.isArray(jobAdvertisements)) {
      return [];
    }
    return jobAdvertisements.map((job) => {
      const locationNames = job.locations.map(l => l.name).join(", ");
      const daysUntilDeadline = job.application_deadline
        ? Math.ceil((new Date(job.application_deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
        : null;

      const priority: "low" | "medium" | "high" | "urgent" = daysUntilDeadline !== null
        ? daysUntilDeadline <= 3 ? "urgent" : daysUntilDeadline <= 7 ? "high" : "medium"
        : "medium";

      return {
        id: `job_${job.id}`,
        title: `${job.display_title || job.title || job.position?.name} - ${job.number_of_positions} Position${job.number_of_positions > 1 ? 's' : ''}`,
        content: job.background || job.role_description || "View full job details and requirements. Click to apply.",
        priority,
        category: "Job Vacancies",
        type: "job_vacancy" as const,
        author: {
          name: job.published_by?.first_name ? `${job.published_by.first_name} ${job.published_by.last_name}` : "HR Department",
          department: "Human Resources"
        },
        created_date: job.published_date || job.created_datetime,
        // Pin vacancies that are only open to staff. (Was compared with "INTERNAL";
        // the backend value is "Internal", so nothing was ever pinned.)
        is_pinned: job.job_type === "Internal",
        target_audience: ["all"], // every vacancy is advertised to staff (policy 5.2.1)
        job_metadata: {
          position: job.display_title || job.title || job.position?.name || "Position",
          locations: locationNames,
          deadline: job.application_deadline || "",
          number_of_positions: job.number_of_positions,
          job_type: job.job_type,
          advertisement_id: job.id,
        }
      };
    });
  }, [jobAdvertisements]);

  // Combine all announcements
  const allAnnouncements = useMemo(() => {
    return [...formattedGeneralAnnouncements, ...jobAnnouncements];
  }, [formattedGeneralAnnouncements, jobAnnouncements]);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent": return "bg-red-100 text-red-800 border-red-200";
      case "high": return "bg-orange-100 text-orange-800 border-orange-200";
      case "medium": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "low": return "bg-green-100 text-green-800 border-green-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const filteredAnnouncements = allAnnouncements.filter((announcement) => {
    const matchesSearch = announcement.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         announcement.content.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || announcement.category === selectedCategory;
    const matchesPriority = selectedPriority === "all" || announcement.priority === selectedPriority;
    const matchesSource = selectedSource === "all" || announcement.type === selectedSource;
    const matchesPinned = !pinnedOnly || announcement.is_pinned;
    return matchesSearch && matchesCategory && matchesPriority && matchesSource && matchesPinned;
  });

  const filtersActive =
    !!searchTerm || selectedCategory !== "all" || selectedPriority !== "all" || selectedSource !== "all" || pinnedOnly;

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyAnnouncementForm());
    setFormOpen(true);
  };

  const openEdit = (announcement: Announcement) => {
    if (!announcement.raw) return;
    setEditingId(announcement.id);
    setForm(formFromAnnouncement(announcement.raw));
    setFormOpen(true);
  };

  const submitForm = () => {
    if (!form.title.trim()) return toast.error("Give the announcement a title.");
    if (!form.content.trim()) return toast.error("Write the announcement text.");
    if (form.announcement_type === "life_event" && !form.life_event_type) {
      return toast.error("Choose the type of life event.");
    }
    const payload = {
      title: form.title.trim(),
      content: form.content.trim(),
      announcement_type: form.announcement_type,
      life_event_type: form.announcement_type === "life_event" ? form.life_event_type : null,
      priority: form.priority,
      department: form.department.trim(),
      event_date: form.event_date || null,
      event_location: form.event_location.trim(),
      // Hidden from staff after the end of this day
      expiry_date: form.expiry_date ? new Date(`${form.expiry_date}T23:59:59`).toISOString() : null,
      is_pinned: form.is_pinned,
      is_published: form.is_published,
    };
    const done = { onSuccess: () => setFormOpen(false) };
    if (editingId) {
      updateAnnouncement.mutate(
        { id: editingId, data: payload as Parameters<typeof updateAnnouncement.mutate>[0]["data"] },
        done
      );
    } else {
      createAnnouncement.mutate(payload, done);
    }
  };

  const renderManageButtons = (announcement: Announcement) =>
    canManage && announcement.type === "general" ? (
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            openEdit(announcement);
          }}
        >
          <Pencil className="w-4 h-4 mr-1" />
          Edit
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            setConfirmDelete(announcement);
          }}
        >
          <Trash2 className="w-4 h-4 mr-1" />
          Delete
        </Button>
      </div>
    ) : null;

  const renderExtraBadges = (announcement: Announcement) => (
    <>
      {announcement.type === "general" && announcement.is_published === false && (
        <Badge variant="secondary">Draft (not visible to staff)</Badge>
      )}
      {announcement.event_date && (
        <Badge variant="secondary" className="gap-1">
          <Calendar className="w-3 h-3" />
          {format(new Date(`${announcement.event_date}T00:00:00`), "MMM dd, yyyy")}
          {announcement.event_location ? ` - ${announcement.event_location}` : ""}
        </Badge>
      )}
    </>
  );

  const pinnedAnnouncements = filteredAnnouncements.filter((a) => a.is_pinned);
  const regularAnnouncements = filteredAnnouncements.filter((a) => !a.is_pinned);

  const categories = ["all", ...Array.from(new Set(allAnnouncements.map((a) => a.category)))];

  const isLoading = isLoadingJobs || isLoadingAnnouncements;

  const handleJobClick = (announcement: Announcement) => {
    if (announcement.type === "job_vacancy" && announcement.job_metadata) {
      // Navigate to job advertisement details page
      // Was /dashboard/hr/jobs/advertisements/<id>, which doesn't exist (404).
      router.push(`/dashboard/global-hub/vacancies/${announcement.job_metadata.advertisement_id}`);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Announcements</h1>
            <p className="text-gray-600">Stay updated with the latest news and updates</p>
          </div>
        </div>
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bell className="w-6 h-6 text-blue-600" />
            Announcements
          </h1>
          <p className="text-gray-600">Stay updated with the latest news, job vacancies, and updates</p>
        </div>
        {canManage && (
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            New Announcement
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search announcements and job vacancies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category === "all" ? "All Categories" : category}
                </option>
              ))}
            </select>
            <Button
              variant={showMoreFilters ? "default" : "outline"}
              size="sm"
              onClick={() => setShowMoreFilters((v) => !v)}
              aria-expanded={showMoreFilters}
            >
              <Filter className="w-4 h-4 mr-2" />
              More Filters
            </Button>
          </div>
        </div>
        {showMoreFilters && (
          <div className="mt-4 pt-4 border-t flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-2">
              Priority
              <select
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="all">Any priority</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              Show
              <select
                value={selectedSource}
                onChange={(e) => setSelectedSource(e.target.value as "all" | "general" | "job_vacancy")}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="all">Announcements and job vacancies</option>
                <option value="general">Announcements only</option>
                <option value="job_vacancy">Job vacancies only</option>
              </select>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={pinnedOnly} onChange={(e) => setPinnedOnly(e.target.checked)} />
              Pinned only
            </label>
            {filtersActive && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCategory("all");
                  setSelectedPriority("all");
                  setSelectedSource("all");
                  setPinnedOnly(false);
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        )}
      </Card>

      {/* Pinned Announcements */}
      {pinnedAnnouncements.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Pin className="w-4 h-4 text-blue-600" />
            <h2 className="text-lg font-semibold">Pinned Announcements</h2>
          </div>
          {pinnedAnnouncements.map((announcement) => (
            <Card
              key={announcement.id}
              className={`border-l-4 border-l-blue-500 ${announcement.type === 'job_vacancy' ? 'cursor-pointer hover:shadow-lg transition-shadow' : ''}`}
              onClick={() => announcement.type === 'job_vacancy' && handleJobClick(announcement)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Pin className="w-4 h-4 text-blue-600" />
                      {announcement.type === 'job_vacancy' && <Briefcase className="w-4 h-4 text-green-600" />}
                      {announcement.title}
                    </CardTitle>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <Badge className={getPriorityColor(announcement.priority)}>
                        {announcement.priority.toUpperCase()}
                      </Badge>
                      <Badge variant="outline">{announcement.category}</Badge>
                      {renderExtraBadges(announcement)}
                      {announcement.job_metadata && (
                        <>
                          <Badge variant="secondary" className="gap-1">
                            <MapPin className="w-3 h-3" />
                            {announcement.job_metadata.locations}
                          </Badge>
                          {announcement.job_metadata.deadline && (
                            <Badge variant="destructive" className="gap-1">
                              <Clock className="w-3 h-3" />
                              Deadline: {format(new Date(announcement.job_metadata.deadline), "MMM dd, yyyy")}
                            </Badge>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(announcement.created_date), "MMM dd, yyyy")}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 mb-4 line-clamp-3 whitespace-pre-line">{announcement.content}</p>
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-500">
                    <p>Posted by: <strong>{announcement.author.name}</strong> ({announcement.author.department})</p>
                  </div>
                  {renderManageButtons(announcement)}
                  {announcement.type === 'job_vacancy' && (
                    <Button
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleJobClick(announcement);
                      }}
                    >
                      View Details & Apply
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Regular Announcements */}
      <div className="space-y-4">
        {pinnedAnnouncements.length > 0 && (
          <h2 className="text-lg font-semibold">Recent Announcements</h2>
        )}
        {regularAnnouncements.length === 0 && pinnedAnnouncements.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No announcements found</h3>
              <p className="text-gray-500">
                {filtersActive
                  ? "Try adjusting your search or filter criteria"
                  : "There are no announcements at this time"
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          regularAnnouncements.map((announcement) => (
            <Card
              key={announcement.id}
              className={`hover:shadow-md transition-shadow ${announcement.type === 'job_vacancy' ? 'cursor-pointer' : ''}`}
              onClick={() => announcement.type === 'job_vacancy' && handleJobClick(announcement)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      {announcement.type === 'job_vacancy' && <Briefcase className="w-4 h-4 text-green-600" />}
                      {announcement.title}
                    </CardTitle>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <Badge className={getPriorityColor(announcement.priority)}>
                        {announcement.priority.toUpperCase()}
                      </Badge>
                      <Badge variant="outline">{announcement.category}</Badge>
                      {renderExtraBadges(announcement)}
                      {announcement.job_metadata && (
                        <>
                          <Badge variant="secondary" className="gap-1">
                            <MapPin className="w-3 h-3" />
                            {announcement.job_metadata.locations}
                          </Badge>
                          {announcement.job_metadata.deadline && (
                            <Badge variant="destructive" className="gap-1">
                              <Clock className="w-3 h-3" />
                              Deadline: {format(new Date(announcement.job_metadata.deadline), "MMM dd, yyyy")}
                            </Badge>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(announcement.created_date), "MMM dd, yyyy")}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 mb-4 line-clamp-3 whitespace-pre-line">{announcement.content}</p>
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-500">
                    <p>Posted by: <strong>{announcement.author.name}</strong> ({announcement.author.department})</p>
                  </div>
                  {renderManageButtons(announcement)}
                  {announcement.type === 'job_vacancy' && (
                    <Button
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleJobClick(announcement);
                      }}
                    >
                      View Details & Apply
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Delete confirmation */}
      <Dialog open={!!confirmDelete} onOpenChange={(open) => !open && setConfirmDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this announcement?</DialogTitle>
            <DialogDescription>
              &quot;{confirmDelete?.title}&quot; will be removed for all staff. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteAnnouncement.isPending}
              onClick={() =>
                confirmDelete &&
                deleteAnnouncement.mutate(confirmDelete.id, { onSuccess: () => setConfirmDelete(null) })
              }
            >
              {deleteAnnouncement.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New / edit announcement */}
      <Dialog open={formOpen} onOpenChange={(open) => !open && !isSaving && setFormOpen(false)}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit announcement" : "New announcement"}</DialogTitle>
            <DialogDescription>Published announcements are shown to all staff.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submitForm();
            }}
          >
            <div className="space-y-1">
              <Label htmlFor="an-title">Title</Label>
              <Input
                id="an-title"
                value={form.title}
                maxLength={255}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="an-content">Announcement</Label>
              <Textarea
                id="an-content"
                rows={6}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="an-type">Type</Label>
                <select
                  id="an-type"
                  value={form.announcement_type}
                  onChange={(e) => setForm({ ...form, announcement_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  {ANNOUNCEMENT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="an-priority">Priority</Label>
                <select
                  id="an-priority"
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              {form.announcement_type === "life_event" && (
                <div className="space-y-1">
                  <Label htmlFor="an-life">Life event</Label>
                  <select
                    id="an-life"
                    value={form.life_event_type}
                    onChange={(e) => setForm({ ...form, life_event_type: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    required
                  >
                    <option value="">Choose...</option>
                    {LIFE_EVENT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="space-y-1">
                <Label htmlFor="an-dept">Posted on behalf of (optional)</Label>
                <Input
                  id="an-dept"
                  value={form.department}
                  maxLength={200}
                  placeholder="e.g. Human Resources"
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="an-event-date">Event date (optional)</Label>
                <Input
                  id="an-event-date"
                  type="date"
                  value={form.event_date}
                  onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="an-event-location">Event location (optional)</Label>
                <Input
                  id="an-event-location"
                  value={form.event_location}
                  maxLength={255}
                  onChange={(e) => setForm({ ...form, event_location: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="an-expiry">Hide after (optional)</Label>
                <Input
                  id="an-expiry"
                  type="date"
                  value={form.expiry_date}
                  onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-6 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                />
                Published (visible to all staff)
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_pinned}
                  onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
                />
                Pin to the top
              </label>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)} disabled={isSaving}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : editingId ? "Save changes" : "Create announcement"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
