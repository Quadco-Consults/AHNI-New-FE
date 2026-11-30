"use client";

/**
 * Internal Vacancies — every published AHNi vacancy, for staff.
 * Policy (Shared Services Manual 5.2.1): a vacant position is always advertised
 * internally, so staff see Internal-only AND public (External/Both) adverts here,
 * and can apply as internal candidates.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import { Briefcase, CalendarClock, CheckCircle2, MapPin, Search, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loading } from "@/components/Loading";
import { usePublishedJobAdvertisements } from "@/hooks/useJobAdvertisements";
import { AudienceBadge, DeadlineText, vacancyTitle } from "@/features/hr/components/vacancies/shared";
import { formatLabel } from "@/utils/formatLabel";

export default function InternalVacanciesPage() {
  const { data, isLoading, isError } = usePublishedJobAdvertisements();
  const [search, setSearch] = useState("");
  const [showClosed, setShowClosed] = useState(false);

  const vacancies = useMemo(() => {
    const list = data?.data ?? [];
    const q = search.trim().toLowerCase();
    return list
      .filter(ad => showClosed || ad.is_active !== false)
      .filter(ad =>
        !q ||
        vacancyTitle(ad).toLowerCase().includes(q) ||
        (ad.locations ?? []).some(l => l.name.toLowerCase().includes(q)) ||
        (ad.project_tag ?? "").toLowerCase().includes(q)
      );
  }, [data, search, showClosed]);

  const closedCount = (data?.data ?? []).filter(ad => ad.is_active === false).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-gray-900">Internal Vacancies</h1>
        <p className="text-sm text-gray-600">
          Open positions at AHNi. Staff can apply as internal candidates — your application goes to HR and your supervisor is informed.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
          <Input
            className="pl-9"
            placeholder="Search by title, location or project…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        {closedCount > 0 && (
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" checked={showClosed} onChange={e => setShowClosed(e.target.checked)} />
            Show closed ({closedCount})
          </label>
        )}
      </div>

      {isLoading ? (
        <Loading />
      ) : isError ? (
        <Card><CardContent className="py-10 text-center text-sm text-red-600">Couldn&apos;t load vacancies. Please try again.</CardContent></Card>
      ) : vacancies.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Briefcase className="mx-auto mb-3 h-10 w-10 text-gray-300" aria-hidden />
            <p className="font-medium text-gray-900">No open vacancies right now</p>
            <p className="mt-1 text-sm text-gray-500">New positions will appear here as soon as HR publishes them.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {vacancies.map(ad => (
            <Card key={ad.id} className={ad.is_active === false ? "opacity-70" : ""}>
              <CardContent className="flex h-full flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-gray-900">{vacancyTitle(ad)}</h2>
                    {ad.project_tag && <p className="text-xs text-gray-500">{ad.project_tag} project</p>}
                  </div>
                  <AudienceBadge ad={ad} />
                </div>

                <ul className="space-y-1.5 text-sm text-gray-700">
                  <li className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-gray-400" aria-hidden />
                    {(ad.locations ?? []).map(l => l.name).join(", ") || "Location to be confirmed"}
                  </li>
                  <li className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-gray-400" aria-hidden />
                    {ad.number_of_positions} position{ad.number_of_positions === 1 ? "" : "s"}
                    {ad.contract_type && <span className="text-gray-500"> · {formatLabel(ad.contract_type)}</span>}
                  </li>
                  <li className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-gray-400" aria-hidden />
                    <span><DeadlineText ad={ad} /></span>
                  </li>
                </ul>

                <div className="mt-auto flex items-center justify-between pt-2">
                  {ad.has_applied ? (
                    <span className="flex items-center gap-1.5 text-sm font-medium text-green-700">
                      <CheckCircle2 className="h-4 w-4" aria-hidden /> You&apos;ve applied
                    </span>
                  ) : (
                    <span />
                  )}
                  <Button asChild size="sm" variant={ad.is_active && !ad.has_applied ? "default" : "outline"}>
                    <Link href={`/dashboard/global-hub/vacancies/${ad.id}`}>
                      {ad.is_active && !ad.has_applied ? "View & apply" : "View details"}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
