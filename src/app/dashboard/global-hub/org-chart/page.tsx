"use client";

import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Search,
  User as UserIcon,
  Users,
} from "lucide-react";
import { useOrgChart, OrgChartUser } from "@/hooks/useOrgChart";

/**
 * Tree nodes: a person, or a department group used for staff whose line manager
 * is not recorded (they hang under the top person, grouped by department).
 */
type TreeNode =
  | { kind: "person"; id: string; user: OrgChartUser; children: TreeNode[] }
  | { kind: "group"; id: string; name: string; children: TreeNode[] };

const TOP_TITLES = [
  "managing director",
  "executive director",
  "chief executive",
  "country director",
  "chief of party",
];

function findTopPerson(users: OrgChartUser[]): OrgChartUser | undefined {
  const byTitle = (u: OrgChartUser) => {
    const title = (u.position?.name || "").toLowerCase();
    const idx = TOP_TITLES.findIndex((t) => title.includes(t));
    return idx === -1 ? Number.MAX_SAFE_INTEGER : idx;
  };
  const ranked = [...users].sort((a, b) => {
    const t = byTitle(a) - byTitle(b);
    if (t !== 0) return t;
    // Prefer someone with no supervisor, then the one with most reports.
    const s = Number(!!a.supervisor_id) - Number(!!b.supervisor_id);
    if (s !== 0) return s;
    return (b.direct_reports_count || 0) - (a.direct_reports_count || 0);
  });
  const first = ranked[0];
  if (first && byTitle(first) !== Number.MAX_SAFE_INTEGER) return first;
  return users.find((u) => u.staff_id === "AHNi0001") ?? first;
}

function buildTree(users: OrgChartUser[]): { root: TreeNode | null; unassigned: number } {
  if (users.length === 0) return { root: null, unassigned: 0 };
  const top = findTopPerson(users)!;
  const ids = new Set(users.map((u) => u.id));

  const reportsOf = new Map<string, OrgChartUser[]>();
  for (const u of users) {
    if (u.id === top.id) continue;
    const sup = u.supervisor_id;
    if (sup && ids.has(sup) && sup !== u.id) {
      if (!reportsOf.has(sup)) reportsOf.set(sup, []);
      reportsOf.get(sup)!.push(u);
    }
  }

  const placed = new Set<string>();
  const personNode = (u: OrgChartUser): TreeNode => {
    placed.add(u.id);
    const children = (reportsOf.get(u.id) || [])
      .filter((c) => !placed.has(c.id))
      .map(personNode);
    return { kind: "person", id: u.id, user: u, children };
  };

  const root = personNode(top);

  // Everyone not reached from the top person: no (known) manager, or a broken chain.
  // Hang the top of each such chain under the top person, grouped by department.
  const loose = users.filter((u) => !placed.has(u.id));
  const looseIds = new Set(loose.map((u) => u.id));
  const chainHeads = loose.filter(
    (u) => !u.supervisor_id || !looseIds.has(u.supervisor_id) || u.supervisor_id === u.id,
  );
  // Cycles have no head; take any member that is still unplaced.
  const heads = chainHeads.length > 0 || loose.length === 0 ? chainHeads : [loose[0]];

  const groups = new Map<string, { name: string; people: OrgChartUser[] }>();
  for (const u of heads) {
    const key = u.department?.id || "none";
    const name = u.department?.name || "No department";
    if (!groups.has(key)) groups.set(key, { name, people: [] });
    groups.get(key)!.people.push(u);
  }

  const groupNodes: TreeNode[] = [];
  Array.from(groups.entries())
    .sort((a, b) => a[1].name.localeCompare(b[1].name))
    .forEach(([key, g]) => {
      const children: TreeNode[] = [];
      g.people.forEach((u) => {
        if (!placed.has(u.id)) children.push(personNode(u));
      });
      groupNodes.push({ kind: "group", id: `dept:${key}`, name: g.name, children });
    });

  // Anything still unplaced (members of a cycle) goes into its department group too.
  users
    .filter((u) => !placed.has(u.id))
    .forEach((u) => {
      const key = `dept:${u.department?.id || "none"}`;
      let g = groupNodes.find((n) => n.id === key);
      if (!g) {
        g = { kind: "group", id: key, name: u.department?.name || "No department", children: [] };
        groupNodes.push(g);
      }
      g.children.push(personNode(u));
    });

  root.children = [...root.children, ...groupNodes];
  return { root, unassigned: heads.length };
}

function countPeople(node: TreeNode): number {
  return node.children.reduce((n, c) => n + countPeople(c), node.kind === "person" ? 1 : 0);
}

function initials(user: OrgChartUser): string {
  const parts = [user.first_name, user.last_name].filter(Boolean);
  if (parts.length === 0) return (user.email || "?").charAt(0).toUpperCase();
  return parts.map((p) => p.charAt(0).toUpperCase()).join("");
}

export default function OrganizationChartPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const { data, isLoading, error } = useOrgChart();
  const orgData = useMemo(() => data ?? [], [data]);

  const { root, unassigned } = useMemo(() => buildTree(orgData), [orgData]);

  const allNodeIds = useMemo(() => {
    const ids: string[] = [];
    const walk = (n: TreeNode) => {
      if (n.children.length > 0) ids.push(n.id);
      n.children.forEach(walk);
    };
    if (root) walk(root);
    return ids;
  }, [root]);

  const toggle = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const term = searchTerm.trim().toLowerCase();
  const matches = (u: OrgChartUser): boolean =>
    !!term &&
    [u.full_name, u.email, u.staff_id, u.position?.name, u.department?.name, u.location?.name]
      .filter(Boolean)
      .some((v) => (v as string).toLowerCase().includes(term));
  const matchCount = term ? orgData.filter(matches).length : 0;

  const renderPersonCard = (user: OrgChartUser, node: TreeNode) => {
    const hit = matches(user);
    const isCollapsed = collapsed.has(node.id);
    const reportCount = countPeople(node) - 1;
    return (
      <Card
        className={`w-56 hover:shadow-lg transition-shadow ${
          hit ? "ring-2 ring-orange-400" : term ? "opacity-60" : ""
        }`}
      >
        <CardContent className="p-4">
          <div className="flex flex-col items-center text-center">
            {user.profile_picture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.profile_picture}
                alt={user.full_name}
                className="w-14 h-14 rounded-full object-cover mb-2"
              />
            ) : (
              <div className="w-14 h-14 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-semibold mb-2">
                {initials(user) || <UserIcon className="w-7 h-7" />}
              </div>
            )}
            <h3 className="font-semibold text-sm">{user.full_name}</h3>
            <p className="text-xs text-gray-600">{user.position?.name || "Position not set"}</p>
            {user.department && (
              <p className="text-xs text-gray-500 mt-1">{user.department.name}</p>
            )}
            {user.location && (
              <p className="text-xs text-gray-400">{user.location.name}</p>
            )}
          </div>
          {node.children.length > 0 && (
            <div className="mt-2 flex justify-center">
              <Button variant="ghost" size="sm" onClick={() => toggle(node.id)} className="text-xs gap-1">
                {isCollapsed ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
                {isCollapsed ? "Show" : "Hide"} {reportCount} {reportCount === 1 ? "person" : "people"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  const renderGroupCard = (node: Extract<TreeNode, { kind: "group" }>) => {
    const isCollapsed = collapsed.has(node.id);
    const count = countPeople(node);
    return (
      <div className="w-56 rounded-lg border border-dashed border-gray-300 bg-white px-4 py-3 text-center">
        <div className="flex items-center justify-center gap-2 font-semibold text-sm text-gray-800">
          <Building2 className="w-4 h-4 text-blue-600" />
          {node.name}
        </div>
        <p className="text-xs text-gray-500 mt-1">
          {count} {count === 1 ? "person" : "people"}, line manager not recorded
        </p>
        <Button variant="ghost" size="sm" onClick={() => toggle(node.id)} className="text-xs gap-1 mt-1">
          {isCollapsed ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          {isCollapsed ? "Show" : "Hide"}
        </Button>
      </div>
    );
  };

  const renderNode = (node: TreeNode): JSX.Element => {
    const showChildren = node.children.length > 0 && !collapsed.has(node.id);
    return (
      <div className="flex flex-col items-center">
        {node.kind === "person" ? renderPersonCard(node.user, node) : renderGroupCard(node)}
        {showChildren && (
          <>
            <div className="w-0.5 h-6 bg-gray-300" />
            <div className="flex items-start">
              {node.children.map((child, i) => {
                const first = i === 0;
                const last = i === node.children.length - 1;
                return (
                  <div key={child.id} className="relative flex flex-col items-center px-3">
                    {/* Horizontal connector across siblings */}
                    {node.children.length > 1 && (
                      <div
                        className="absolute top-0 h-0.5 bg-gray-300"
                        style={{ left: first ? "50%" : 0, right: last ? "50%" : 0 }}
                      />
                    )}
                    <div className="w-0.5 h-6 bg-gray-300" />
                    {renderNode(child)}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <div>
          <h1 className="text-2xl font-bold">Organization Chart</h1>
          <p className="text-gray-600">Loading organizational structure...</p>
        </div>
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6 p-6">
        <div>
          <h1 className="text-2xl font-bold">Organization Chart</h1>
          <p className="text-red-600">Error loading organization chart</p>
        </div>
      </div>
    );
  }

  const allExpanded = collapsed.size === 0;

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Organization Chart
          </h1>
          <p className="text-gray-600">View organizational structure and reporting lines</p>
        </div>
        <Button
          variant="outline"
          onClick={() => setCollapsed(allExpanded ? new Set(allNodeIds) : new Set())}
        >
          {allExpanded ? "Collapse All" : "Expand All"}
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-gray-600">Total Employees</div>
            <div className="text-2xl font-bold">{orgData.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-gray-600">Departments</div>
            <div className="text-2xl font-bold">
              {new Set(orgData.map((u) => u.department?.id).filter(Boolean)).size}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-gray-600">Locations</div>
            <div className="text-2xl font-bold">
              {new Set(orgData.map((u) => u.location?.id).filter(Boolean)).size}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-gray-600">Line manager recorded</div>
            <div className="text-2xl font-bold">
              {orgData.filter((u) => u.supervisor_id).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative max-w-md flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Highlight people by name, position, department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          {term && (
            <Badge variant="outline">
              {matchCount} match{matchCount === 1 ? "" : "es"}
            </Badge>
          )}
        </div>
        {unassigned > 0 && (
          <p className="text-xs text-gray-500 mt-3">
            Staff without a recorded line manager are shown under the top of the organisation,
            grouped by department. HR can set line managers on the staff records.
          </p>
        )}
      </Card>

      {/* Organization Chart Tree */}
      <div className="bg-gray-50 p-8 rounded-lg overflow-x-auto">
        {!root ? (
          <div className="text-center py-12">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No organizational data</h3>
            <p className="text-gray-500">No active staff records yet.</p>
          </div>
        ) : (
          <div className="inline-flex min-w-full justify-center">{renderNode(root)}</div>
        )}
      </div>
    </div>
  );
}
