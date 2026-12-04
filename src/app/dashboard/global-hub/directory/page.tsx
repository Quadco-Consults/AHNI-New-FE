"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Building2,
  Briefcase,
  Mail,
  MapPin,
  Phone,
  Search,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";
import { StaffCard, useStaffDirectory } from "@/hooks/useOrgChart";

const ALL = "all";

function initials(person: StaffCard): string {
  const parts = [person.first_name, person.last_name].filter(Boolean);
  if (parts.length === 0) return (person.email || "?").charAt(0).toUpperCase();
  return parts.map((p) => p.charAt(0).toUpperCase()).join("");
}

function StaffAvatar({ person }: { person: StaffCard }) {
  if (person.profile_picture) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={person.profile_picture}
        alt={person.full_name}
        className="w-12 h-12 rounded-full object-cover flex-shrink-0"
      />
    );
  }
  return (
    <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-semibold flex-shrink-0">
      {initials(person) || <UserIcon className="w-6 h-6" />}
    </div>
  );
}

export default function DirectoryPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState<string>(ALL);
  const [location, setLocation] = useState<string>(ALL);

  // Debounce the search box so we do not query on every key press.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isFetching, error } = useStaffDirectory({
    search,
    department: department === ALL ? undefined : department,
    location: location === ALL ? undefined : location,
  });

  const staff = data?.results ?? [];
  const departments = data?.departments ?? [];
  const locations = data?.locations ?? [];
  const hasFilters = !!searchInput || department !== ALL || location !== ALL;

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setDepartment(ALL);
    setLocation(ALL);
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Staff Directory
          </h1>
          <p className="text-gray-600">
            Find colleagues by name, position, department or office
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-gray-600">Staff</div>
            <div className="text-2xl font-bold">{data?.total ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-gray-600">Departments</div>
            <div className="text-2xl font-bold">{departments.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-gray-600">Offices / Locations</div>
            <div className="text-2xl font-bold">{locations.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search and filters */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by name, email, staff ID, position..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={department} onValueChange={setDepartment}>
            <SelectTrigger className="w-full lg:w-56">
              <SelectValue placeholder="All departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All departments</SelectItem>
              {departments.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.name} ({d.count})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={location} onValueChange={setLocation}>
            <SelectTrigger className="w-full lg:w-56">
              <SelectValue placeholder="All offices" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All offices / locations</SelectItem>
              {locations.map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  {l.name} ({l.count})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hasFilters && (
            <Button variant="outline" onClick={clearFilters} className="gap-1">
              <X className="w-4 h-4" />
              Clear
            </Button>
          )}
        </div>
      </Card>

      {/* Results */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-red-600">Could not load the staff directory. Please try again.</p>
          </CardContent>
        </Card>
      ) : staff.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-1">No staff found</h3>
            <p className="text-gray-500">
              {hasFilters ? "Try a different search or clear the filters." : "No active staff records yet."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <p className={`text-sm text-gray-500 ${isFetching ? "opacity-60" : ""}`}>
            Showing {staff.length} of {data?.total ?? staff.length} staff
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {staff.map((person) => (
              <Card key={person.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <StaffAvatar person={person} />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-gray-900 truncate">{person.full_name}</h3>
                      <p className="text-sm text-gray-600 flex items-center gap-1 truncate">
                        <Briefcase className="w-3.5 h-3.5 flex-shrink-0" />
                        {person.position?.name || "Position not set"}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {person.department && (
                          <Badge variant="outline" className="text-xs">
                            <Building2 className="w-3 h-3 mr-1" />
                            {person.department.name}
                          </Badge>
                        )}
                        {person.staff_id && (
                          <Badge variant="outline" className="text-xs text-gray-500">
                            {person.staff_id}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 space-y-1.5 text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                      <MapPin className="w-4 h-4 flex-shrink-0 text-gray-400" />
                      <span className="truncate">{person.location?.name || "Office not set"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 flex-shrink-0 text-gray-400" />
                      <a href={`mailto:${person.email}`} className="text-blue-600 hover:underline truncate">
                        {person.email}
                      </a>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 flex-shrink-0 text-gray-400" />
                      {person.phone ? (
                        <a href={`tel:${person.phone}`} className="text-blue-600 hover:underline">
                          {person.phone}
                        </a>
                      ) : (
                        <span className="text-gray-400">Not provided</span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
