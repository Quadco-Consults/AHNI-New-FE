"use client";

import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Users,
  Plus,
  ChevronLeft,
  ChevronRight,
  Search,
  Filter,
  Pencil,
  Trash2,
} from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

/* ---------- Types ---------- */

type ItemType = "holiday" | "leave" | "travel" | "event";
type Audience = "all" | "location" | "department";

interface CalendarEventRecord {
  id: string;
  title: string;
  description: string;
  start: string;
  end: string | null;
  all_day: boolean;
  venue: string;
  audience: Audience;
  audience_display: string;
  audience_location: string | null;
  audience_location_name: string | null;
  audience_department: string | null;
  audience_department_name: string | null;
  created_by_name: string | null;
}

interface CalendarItem {
  id: string;
  type: ItemType;
  title: string;
  start: string;
  end: string | null;
  all_day: boolean;
  description?: string;
  location?: string;
  staff_name?: string;
  is_own?: boolean;
  event?: CalendarEventRecord;
}

interface CalendarFeed {
  start: string;
  end: string;
  items: CalendarItem[];
  can_manage_events: boolean;
  scope: "all" | "own_and_team";
}

interface NamedOption {
  id: string;
  name: string;
}

/* ---------- Constants and helpers ---------- */

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const TYPE_LABELS: Record<ItemType, string> = {
  holiday: "Public holiday",
  leave: "Leave",
  travel: "Travel / site visit",
  event: "Event",
};

const ALL_TYPES: ItemType[] = ["holiday", "leave", "travel", "event"];

const pad = (n: number) => String(n).padStart(2, "0");
const toYMD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toHM = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Local calendar date of an item boundary ("YYYY-MM-DD" or an ISO date-time). */
const itemDay = (value: string | null | undefined): string | null => {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  return isNaN(d.getTime()) ? value.slice(0, 10) : toYMD(d);
};

const ymdToDate = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const formatDay = (ymd: string) =>
  ymdToDate(ymd).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

const formatWhen = (item: CalendarItem) => {
  const startDay = itemDay(item.start);
  const endDay = itemDay(item.end) || startDay;
  if (!startDay) return "";
  if (item.all_day || /^\d{4}-\d{2}-\d{2}$/.test(item.start)) {
    return endDay && endDay !== startDay ? `${formatDay(startDay)} to ${formatDay(endDay)}` : formatDay(startDay);
  }
  const s = new Date(item.start);
  const startText = `${formatDay(startDay)}, ${s.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
  if (!item.end) return startText;
  const e = new Date(item.end);
  const endTime = e.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return endDay === startDay ? `${startText} - ${endTime}` : `${startText} to ${formatDay(endDay!)}, ${endTime}`;
};

const getTypeColor = (type: ItemType) => {
  switch (type) {
    case "holiday": return "bg-purple-100 text-purple-800 border-purple-200";
    case "leave": return "bg-green-100 text-green-800 border-green-200";
    case "travel": return "bg-orange-100 text-orange-800 border-orange-200";
    case "event": return "bg-blue-100 text-blue-800 border-blue-200";
    default: return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

const apiErrorMessage = (error: any, fallback: string) => {
  const data = error?.response?.data;
  if (typeof data?.message === "string" && data.message) return data.message;
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.errors) && data.errors[0]?.detail) return data.errors[0].detail;
  return fallback;
};

/** List endpoints come back paginated as {status, data: {pagination, results}}. */
const unwrapList = <T,>(body: any): T[] => {
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.results)) return body.results;
  if (Array.isArray(body?.data?.results)) return body.data.results;
  if (Array.isArray(body?.data)) return body.data;
  return [];
};

/* ---------- Event form ---------- */

interface EventFormState {
  title: string;
  description: string;
  venue: string;
  all_day: boolean;
  start_date: string;
  start_time: string;
  end_date: string;
  end_time: string;
  audience: Audience;
  audience_location: string;
  audience_department: string;
}

const emptyForm = (day?: string): EventFormState => ({
  title: "",
  description: "",
  venue: "",
  all_day: false,
  start_date: day || toYMD(new Date()),
  start_time: "09:00",
  end_date: day || toYMD(new Date()),
  end_time: "10:00",
  audience: "all",
  audience_location: "",
  audience_department: "",
});

const formFromEvent = (ev: CalendarEventRecord): EventFormState => {
  const s = new Date(ev.start);
  const e = ev.end ? new Date(ev.end) : null;
  return {
    title: ev.title,
    description: ev.description || "",
    venue: ev.venue || "",
    all_day: ev.all_day,
    start_date: toYMD(s),
    start_time: toHM(s),
    end_date: e ? toYMD(e) : "",
    end_time: e ? toHM(e) : "",
    audience: ev.audience,
    audience_location: ev.audience_location || "",
    audience_department: ev.audience_department || "",
  };
};

const payloadFromForm = (f: EventFormState) => {
  const toIso = (date: string, time: string) => new Date(`${date}T${time || "00:00"}:00`).toISOString();
  const start = f.all_day ? toIso(f.start_date, "00:00") : toIso(f.start_date, f.start_time);
  let end: string | null = null;
  if (f.all_day) {
    end = f.end_date && f.end_date !== f.start_date ? toIso(f.end_date, "23:59") : null;
  } else if (f.end_time || f.end_date) {
    end = toIso(f.end_date || f.start_date, f.end_time || f.start_time);
  }
  return {
    title: f.title.trim(),
    description: f.description.trim(),
    venue: f.venue.trim(),
    all_day: f.all_day,
    start,
    end,
    audience: f.audience,
    audience_location: f.audience === "location" ? f.audience_location || null : null,
    audience_department: f.audience === "department" ? f.audience_department || null : null,
  };
};

/* ---------- Page ---------- */

export default function CalendarPage() {
  const queryClient = useQueryClient();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<"month" | "agenda">("month");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<"all" | ItemType>("all");
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const [hiddenTypes, setHiddenTypes] = useState<ItemType[]>([]);

  const [selectedItem, setSelectedItem] = useState<CalendarItem | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EventFormState>(emptyForm());
  const [confirmDelete, setConfirmDelete] = useState<CalendarEventRecord | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const rangeStart = toYMD(new Date(year, month, 1));
  const rangeEnd = toYMD(new Date(year, month + 1, 0));

  const { data: feed, isLoading, isError, error } = useQuery<CalendarFeed>({
    queryKey: ["global-hub-calendar", rangeStart, rangeEnd],
    queryFn: async () => {
      const res = await AxiosWithToken.get("messaging/calendar/", { params: { start: rangeStart, end: rangeEnd } });
      return res.data;
    },
  });

  const canManage = !!feed?.can_manage_events;

  const { data: locations = [] } = useQuery<NamedOption[]>({
    queryKey: ["calendar-locations"],
    enabled: canManage,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => unwrapList<NamedOption>((await AxiosWithToken.get("config/locations/", { params: { page_size: 1000 } })).data),
  });

  const { data: departments = [] } = useQuery<NamedOption[]>({
    queryKey: ["calendar-departments"],
    enabled: canManage,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => unwrapList<NamedOption>((await AxiosWithToken.get("config/departments/", { params: { page_size: 1000 } })).data),
  });

  const saveEvent = useMutation({
    mutationFn: async ({ id, body }: { id: string | null; body: ReturnType<typeof payloadFromForm> }) => {
      const res = id
        ? await AxiosWithToken.patch(`messaging/calendar-events/${id}/`, body)
        : await AxiosWithToken.post("messaging/calendar-events/", body);
      return res.data;
    },
    onSuccess: (_, vars) => {
      toast.success(vars.id ? "Event updated" : "Event created");
      queryClient.invalidateQueries({ queryKey: ["global-hub-calendar"] });
      setFormOpen(false);
      setEditingId(null);
      setSelectedItem(null);
    },
    onError: (err: any) => toast.error(apiErrorMessage(err, "Could not save the event")),
  });

  const deleteEvent = useMutation({
    mutationFn: async (id: string) => AxiosWithToken.delete(`messaging/calendar-events/${id}/`),
    onSuccess: () => {
      toast.success("Event deleted");
      queryClient.invalidateQueries({ queryKey: ["global-hub-calendar"] });
      setConfirmDelete(null);
      setSelectedItem(null);
    },
    onError: (err: any) => toast.error(apiErrorMessage(err, "Could not delete the event")),
  });

  const items = feed?.items || [];

  const filteredItems = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedType !== "all" && item.type !== selectedType) return false;
      if (hiddenTypes.includes(item.type)) return false;
      if (onlyMine && (item.type === "leave" || item.type === "travel") && !item.is_own) return false;
      if (!term) return true;
      return [item.title, item.description, item.location, item.staff_name]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [items, searchTerm, selectedType, hiddenTypes, onlyMine]);

  const itemsByDay = useMemo(() => {
    const map: Record<string, CalendarItem[]> = {};
    for (const item of filteredItems) {
      const first = itemDay(item.start);
      if (!first) continue;
      const last = itemDay(item.end) || first;
      let cursor = ymdToDate(first < rangeStart ? rangeStart : first);
      const stop = last > rangeEnd ? rangeEnd : last;
      for (let guard = 0; guard < 62 && toYMD(cursor) <= stop; guard++) {
        const key = toYMD(cursor);
        (map[key] = map[key] || []).push(item);
        cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
      }
    }
    return map;
  }, [filteredItems, rangeStart, rangeEnd]);

  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + (direction === "prev" ? -1 : 1), 1));
  };

  const openNewEvent = (day?: string) => {
    setEditingId(null);
    setForm(emptyForm(day));
    setFormOpen(true);
  };

  const openEditEvent = (ev: CalendarEventRecord) => {
    setEditingId(ev.id);
    setForm(formFromEvent(ev));
    setSelectedItem(null);
    setFormOpen(true);
  };

  const submitForm = () => {
    if (!form.title.trim()) return toast.error("Give the event a title.");
    if (!form.start_date) return toast.error("Choose the start date.");
    if (form.audience === "location" && !form.audience_location) return toast.error("Choose the location this event is for.");
    if (form.audience === "department" && !form.audience_department) return toast.error("Choose the department this event is for.");
    const body = payloadFromForm(form);
    if (body.end && new Date(body.end) < new Date(body.start)) return toast.error("The event cannot end before it starts.");
    saveEvent.mutate({ id: editingId, body });
  };

  const toggleHiddenType = (type: ItemType) =>
    setHiddenTypes((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]));

  const filtersActive = !!searchTerm || selectedType !== "all" || onlyMine || hiddenTypes.length > 0;

  const renderCalendarGrid = () => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const cells = [];
    const todayKey = toYMD(new Date());

    for (let i = 0; i < firstDay; i++) {
      cells.push(<div key={`empty-${i}`} className="p-2 min-h-[100px] border border-gray-100"></div>);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const key = toYMD(new Date(year, month, day));
      const dayItems = itemsByDay[key] || [];
      const isToday = key === todayKey;

      cells.push(
        <div
          key={key}
          className={`p-2 min-h-[100px] border border-gray-100 cursor-pointer ${
            isToday ? "bg-blue-50 border-blue-200" : "hover:bg-gray-50"
          }`}
          onClick={() => setSelectedDay(key)}
        >
          <div className={`text-sm font-medium mb-1 ${isToday ? "text-blue-600" : "text-gray-900"}`}>{day}</div>
          <div className="space-y-1">
            {dayItems.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className={`text-xs p-1 rounded truncate border ${getTypeColor(item.type)}`}
                title={`${TYPE_LABELS[item.type]}: ${item.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedItem(item);
                }}
              >
                {item.type === "event" && !item.all_day && (
                  <span className="font-medium mr-1">
                    {new Date(item.start).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                )}
                {item.title}
              </div>
            ))}
            {dayItems.length > 3 && <div className="text-xs text-gray-500">+{dayItems.length - 3} more</div>}
          </div>
        </div>
      );
    }
    return cells;
  };

  const renderItemRow = (item: CalendarItem) => (
    <Card key={item.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelectedItem(item)}>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <h3 className="font-semibold">{item.title}</h3>
          <Badge className={getTypeColor(item.type)}>{TYPE_LABELS[item.type]}</Badge>
          {item.event && item.event.audience !== "all" && (
            <Badge variant="outline">
              {item.event.audience_location_name || item.event.audience_department_name}
            </Badge>
          )}
        </div>
        {item.description && <p className="text-gray-600 text-sm mb-3">{item.description}</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            {formatWhen(item)}
          </div>
          {item.location && (
            <div className="flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              {item.location}
            </div>
          )}
          {item.staff_name && item.type !== "holiday" && (
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              {item.staff_name}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );

  const header = (
    <div className="flex items-center justify-between flex-wrap gap-2">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <CalendarIcon className="w-6 h-6 text-blue-600" />
          Calendar
        </h1>
        <p className="text-gray-600">
          Public holidays, approved leave and travel
          {feed?.scope === "all" ? " for all staff" : " for you and your team"}, and organisational events
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant={viewMode === "month" ? "default" : "outline"} onClick={() => setViewMode("month")}>
          Month
        </Button>
        <Button variant={viewMode === "agenda" ? "default" : "outline"} onClick={() => setViewMode("agenda")}>
          Agenda
        </Button>
        {canManage && (
          <Button onClick={() => openNewEvent()}>
            <Plus className="w-4 h-4 mr-2" />
            New Event
          </Button>
        )}
      </div>
    </div>
  );

  const selectedDayItems = selectedDay ? itemsByDay[selectedDay] || [] : [];
  const selectedEvent = selectedItem?.event;

  return (
    <div className="space-y-6 p-6">
      {header}

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search holidays, leave, travel and events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as "all" | ItemType)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
              aria-label="Filter by type"
            >
              <option value="all">All types</option>
              <option value="holiday">Public holidays</option>
              <option value="leave">Leave</option>
              <option value="travel">Travel / site visits</option>
              <option value="event">Events</option>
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
          <div className="mt-4 pt-4 border-t flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
            <span className="text-gray-600 font-medium">Show:</span>
            {ALL_TYPES.map((type) => (
              <label key={type} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!hiddenTypes.includes(type)}
                  onChange={() => toggleHiddenType(type)}
                />
                <span className={`px-2 py-0.5 rounded border ${getTypeColor(type)}`}>{TYPE_LABELS[type]}</span>
              </label>
            ))}
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />
              Only my own leave and travel
            </label>
            {filtersActive && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedType("all");
                  setOnlyMine(false);
                  setHiddenTypes([]);
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        )}
      </Card>

      {isError && (
        <Card>
          <CardContent className="p-6 text-sm text-red-700">
            {apiErrorMessage(error, "The calendar could not be loaded. Please try again.")}
          </CardContent>
        </Card>
      )}

      {viewMode === "month" ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>
                {MONTHS[month]} {year}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => navigateMonth("prev")} aria-label="Previous month">
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>
                  Today
                </Button>
                <Button variant="outline" size="sm" onClick={() => navigateMonth("next")} aria-label="Next month">
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-gray-600 pt-2">
              {ALL_TYPES.map((type) => (
                <span key={type} className="flex items-center gap-1">
                  <span className={`inline-block w-3 h-3 rounded border ${getTypeColor(type)}`} />
                  {TYPE_LABELS[type]}
                </span>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-96 bg-gray-200 rounded animate-pulse"></div>
            ) : (
              <>
                <div className="grid grid-cols-7 gap-0 mb-4">
                  {DAYS.map((day) => (
                    <div key={day} className="p-2 text-center font-medium text-gray-600 bg-gray-50">
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-0 border border-gray-200">{renderCalendarGrid()}</div>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>
                Agenda: {MONTHS[month]} {year}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => navigateMonth("prev")} aria-label="Previous month">
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>
                  Today
                </Button>
                <Button variant="outline" size="sm" onClick={() => navigateMonth("next")} aria-label="Next month">
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isLoading ? (
                <div className="h-48 bg-gray-200 rounded animate-pulse"></div>
              ) : filteredItems.length === 0 ? (
                <div className="text-center py-12">
                  <CalendarIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Nothing on the calendar</h3>
                  <p className="text-gray-500">
                    {filtersActive
                      ? "Try adjusting your search or filter criteria"
                      : `There are no holidays, leave, travel or events in ${MONTHS[month]} ${year}`}
                  </p>
                </div>
              ) : (
                filteredItems.map(renderItemRow)
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Day dialog */}
      <Dialog open={!!selectedDay} onOpenChange={(open) => !open && setSelectedDay(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedDay ? formatDay(selectedDay) : ""}</DialogTitle>
            <DialogDescription>
              {selectedDayItems.length === 0
                ? "Nothing scheduled on this day."
                : `${selectedDayItems.length} item${selectedDayItems.length === 1 ? "" : "s"} on this day.`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-[50vh] overflow-y-auto">
            {selectedDayItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`w-full text-left text-sm p-2 rounded border ${getTypeColor(item.type)}`}
                onClick={() => {
                  setSelectedDay(null);
                  setSelectedItem(item);
                }}
              >
                <div className="font-medium">{item.title}</div>
                <div className="text-xs opacity-80">
                  {TYPE_LABELS[item.type]} - {formatWhen(item)}
                </div>
              </button>
            ))}
          </div>
          {canManage && selectedDay && (
            <DialogFooter>
              <Button
                onClick={() => {
                  const day = selectedDay;
                  setSelectedDay(null);
                  openNewEvent(day);
                }}
              >
                <Plus className="w-4 h-4 mr-2" />
                New event on this day
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      {/* Item detail dialog */}
      <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
        <DialogContent className="max-w-lg">
          {selectedItem && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedItem.title}</DialogTitle>
                <DialogDescription>
                  <Badge className={getTypeColor(selectedItem.type)}>{TYPE_LABELS[selectedItem.type]}</Badge>
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  {formatWhen(selectedItem)}
                </div>
                {selectedItem.location && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    {selectedItem.location}
                  </div>
                )}
                {selectedItem.staff_name && selectedItem.type !== "holiday" && (
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    {selectedItem.staff_name}
                  </div>
                )}
                {selectedEvent && (
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    For:{" "}
                    {selectedEvent.audience === "all"
                      ? "All staff"
                      : selectedEvent.audience_location_name || selectedEvent.audience_department_name}
                  </div>
                )}
                {selectedItem.description && <p className="whitespace-pre-wrap pt-2">{selectedItem.description}</p>}
                {selectedEvent?.created_by_name && (
                  <p className="text-xs text-gray-500 pt-2">Added by {selectedEvent.created_by_name}</p>
                )}
              </div>
              {canManage && selectedEvent && (
                <DialogFooter className="gap-2">
                  <Button variant="outline" onClick={() => setConfirmDelete(selectedEvent)}>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </Button>
                  <Button onClick={() => openEditEvent(selectedEvent)}>
                    <Pencil className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={!!confirmDelete} onOpenChange={(open) => !open && setConfirmDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this event?</DialogTitle>
            <DialogDescription>
              &quot;{confirmDelete?.title}&quot; will be removed from everyone&apos;s calendar.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteEvent.isPending}
              onClick={() => confirmDelete && deleteEvent.mutate(confirmDelete.id)}
            >
              {deleteEvent.isPending ? "Deleting..." : "Delete event"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New / edit event */}
      <Dialog open={formOpen} onOpenChange={(open) => !open && !saveEvent.isPending && setFormOpen(false)}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit event" : "New event"}</DialogTitle>
            <DialogDescription>Staff see the event if its audience includes them.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submitForm();
            }}
          >
            <div className="space-y-1">
              <Label htmlFor="ev-title">Title</Label>
              <Input
                id="ev-title"
                value={form.title}
                maxLength={255}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.all_day}
                onChange={(e) => setForm({ ...form, all_day: e.target.checked })}
              />
              All-day event
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="ev-start-date">Start date</Label>
                <Input
                  id="ev-start-date"
                  type="date"
                  value={form.start_date}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      start_date: e.target.value,
                      end_date: !form.end_date || form.end_date < e.target.value ? e.target.value : form.end_date,
                    })
                  }
                  required
                />
              </div>
              {!form.all_day && (
                <div className="space-y-1">
                  <Label htmlFor="ev-start-time">Start time</Label>
                  <Input
                    id="ev-start-time"
                    type="time"
                    value={form.start_time}
                    onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                    required
                  />
                </div>
              )}
              <div className="space-y-1">
                <Label htmlFor="ev-end-date">End date (optional)</Label>
                <Input
                  id="ev-end-date"
                  type="date"
                  value={form.end_date}
                  min={form.start_date}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                />
              </div>
              {!form.all_day && (
                <div className="space-y-1">
                  <Label htmlFor="ev-end-time">End time (optional)</Label>
                  <Input
                    id="ev-end-time"
                    type="time"
                    value={form.end_time}
                    onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                  />
                </div>
              )}
            </div>
            <div className="space-y-1">
              <Label htmlFor="ev-venue">Location / venue</Label>
              <Input
                id="ev-venue"
                value={form.venue}
                maxLength={255}
                placeholder="e.g. HQ conference room, or a meeting link"
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ev-audience">Who is it for?</Label>
              <select
                id="ev-audience"
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value as Audience })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="all">All staff</option>
                <option value="location">Staff at one location</option>
                <option value="department">Staff in one department</option>
              </select>
            </div>
            {form.audience === "location" && (
              <div className="space-y-1">
                <Label htmlFor="ev-location">Location</Label>
                <select
                  id="ev-location"
                  value={form.audience_location}
                  onChange={(e) => setForm({ ...form, audience_location: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  required
                >
                  <option value="">Choose a location</option>
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {form.audience === "department" && (
              <div className="space-y-1">
                <Label htmlFor="ev-department">Department</Label>
                <select
                  id="ev-department"
                  value={form.audience_department}
                  onChange={(e) => setForm({ ...form, audience_department: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  required
                >
                  <option value="">Choose a department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="ev-description">Description</Label>
              <Textarea
                id="ev-description"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)} disabled={saveEvent.isPending}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveEvent.isPending}>
                {saveEvent.isPending ? "Saving..." : editingId ? "Save changes" : "Create event"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
