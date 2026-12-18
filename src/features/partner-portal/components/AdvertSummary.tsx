"use client";

import { Calendar, CalendarCheck, Clock, FolderOpen, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { fmtDate, type SubGrantAdvert } from "../api";

function daysLeft(d?: string | null) {
  if (!d) return null;
  const end = new Date(`${d}T23:59:59`);
  return Math.ceil((end.getTime() - Date.now()) / 86400000);
}

/** Title block, key facts (where and when) and the funded project's description. No amounts are shown. */
export default function AdvertSummary({ advert }: { advert: SubGrantAdvert }) {
  const left = daysLeft(advert.closing_date);
  const pd = advert.project_description || { narrative: "", goal: "", expected_results: "" };
  const rows: { icon: any; label: string; value: string }[] = [
    { icon: MapPin, label: "Location", value: advert.locations.length ? advert.locations.join(", ") : "Nigeria" },
    { icon: FolderOpen, label: "Project", value: advert.project || advert.business_unit || "—" },
    { icon: CalendarCheck, label: "Applications open", value: fmtDate(advert.submission_start_date) },
    { icon: Calendar, label: "Applications close", value: fmtDate(advert.closing_date) },
    {
      icon: Clock,
      label: "Implementation period",
      value:
        advert.implementation_start || advert.implementation_end
          ? `${fmtDate(advert.implementation_start)} – ${fmtDate(advert.implementation_end)}`
          : "—",
    },
  ];
  const about = [
    { title: "About the project", text: pd.narrative },
    { title: "Goal", text: pd.goal },
    { title: "Expected results", text: pd.expected_results },
  ].filter((a) => a.text);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="border-amber-200 bg-amber-100 text-amber-800 hover:bg-amber-100">Sub-grant</Badge>
        {advert.award_type && <Badge variant="outline">{advert.award_type}</Badge>}
        {advert.reference && <span className="text-xs text-gray-500">Ref. {advert.reference}</span>}
      </div>
      <h1 className="mt-3 text-2xl font-bold text-gray-900 sm:text-3xl">{advert.title}</h1>
      {advert.accepting_applications && left !== null && left >= 0 && (
        <p className={`mt-2 text-sm font-medium ${left <= 7 ? "text-red-600" : "text-gray-600"}`}>
          {left === 0 ? "Closes today" : `${left} day${left === 1 ? "" : "s"} left to apply`}
        </p>
      )}
      <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => (
          <div key={r.label} className="flex gap-3">
            <r.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <dt className="text-xs uppercase tracking-wide text-gray-500">{r.label}</dt>
              <dd className="text-sm font-medium text-gray-900">{r.value}</dd>
            </div>
          </div>
        ))}
      </dl>
      {about.length > 0 && (
        <div className="mt-8 space-y-5 border-t pt-6">
          {about.map((a) => (
            <section key={a.title}>
              <h2 className="text-base font-semibold text-gray-900">{a.title}</h2>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-gray-700">{a.text}</p>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
