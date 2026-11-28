"use client";

import { localISODate } from "@/utils/localDate";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Users,
  UserCheck,
  FileText,
  TrendingUp,
  Calendar,
  ClipboardList,
  AlertCircle,
  CheckCircle,
  Clock,
  BarChart,
  Briefcase,
  Award,
  DollarSign,
  UserX
} from "lucide-react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

/** Total matching rows (server pagination count), using a 1-row page. */
async function countOf(url: string, params: Record<string, string> = {}): Promise<number> {
  const res = await AxiosWithToken.get(url, { params: { size: 1, ...params } });
  let d: any = res.data;
  while (d && typeof d === "object" && !("pagination" in d) && "data" in d) d = d.data;
  return Number(d?.pagination?.count ?? (Array.isArray(d?.results) ? d.results.length : 0));
}

const today = () => localISODate();

function useHrCounts() {
  return useQuery({
    queryKey: ["hr-overview-counts"],
    staleTime: 60 * 1000,
    queryFn: async () => {
      const safe = (p: Promise<number>) => p.catch(() => 0);
      const [staff, adverts, published, leave, pendingLeave, onLeave, timesheets, pendingTs] = await Promise.all([
        safe(countOf("hr/employees/")),
        safe(countOf("hr/jobs/advertisements/")),
        safe(countOf("hr/jobs/advertisements/", { status: "PUBLISHED" })),
        safe(countOf("hr/leave-request/")),
        safe(countOf("hr/leave-request/", { status: "pending_approval" })),
        safe(countOf("hr/leave-request/", { status: "approved", from_date__lte: today(), to_date__gte: today() })),
        safe(countOf("hr/time-sheet/time-sheet/")),
        safe(countOf("hr/time-sheet/time-sheet/", { status: "submitted" })),
      ]);
      return { staff, adverts, published, leave, pendingLeave, onLeave, timesheets, pendingTs };
    },
  });
}

export default function HROverviewPage() {
  const { data: counts } = useHrCounts();

  const totalEmployees = counts?.staff ?? 0;
  const totalJobAdverts = counts?.adverts ?? 0;
  const totalLeaveRequests = counts?.leave ?? 0;
  const totalTimesheets = counts?.timesheets ?? 0;
  const activeJobAdverts = counts?.published ?? 0;
  const pendingLeaveRequests = counts?.pendingLeave ?? 0;
  const approvedLeaveRequests = counts?.onLeave ?? 0;
  const pendingTimesheets = counts?.pendingTs ?? 0;

  // Quick stats cards
  const statsCards = [
    {
      title: "Total Workforce",
      value: totalEmployees,
      icon: Users,
      description: "Staff records",
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      link: "/dashboard/hr/workforce-database"
    },
    {
      title: "Job Advertisements",
      value: totalJobAdverts,
      icon: Briefcase,
      description: `${activeJobAdverts} published`,
      color: "text-green-600",
      bgColor: "bg-green-50",
      link: "/dashboard/hr/advertisement"
    },
    {
      title: "Leave Requests",
      value: totalLeaveRequests,
      icon: Calendar,
      description: `${pendingLeaveRequests} pending approval`,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      link: "/dashboard/leave/list"
    },
    {
      title: "Timesheets",
      value: totalTimesheets,
      icon: Clock,
      description: `${pendingTimesheets} pending review`,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      link: "/dashboard/time-management/approvals"
    }
  ];

  // Quick actions
  const quickActions = [
    {
      title: "Employee Management",
      items: [
        { name: "Workforce Database", link: "/dashboard/hr/workforce-database", icon: Users },
        { name: "Workforce Need Analysis", link: "/dashboard/hr/workforce-need-analysis", icon: TrendingUp },
        { name: "Employee Onboarding", link: "/dashboard/hr/onboarding", icon: UserCheck },
        { name: "Separation Management", link: "/dashboard/hr/separation-management", icon: UserX }
      ]
    },
    {
      title: "Recruitment & Performance",
      items: [
        { name: "Job Advertisements", link: "/dashboard/hr/advertisement", icon: Briefcase },
        { name: "Application Selection", link: "/dashboard/hr/selection", icon: ClipboardList },
        { name: "Performance", link: "/dashboard/performance", icon: Award },
        { name: "Interviews", link: "/dashboard/hr/interviews", icon: UserCheck }
      ]
    },
    {
      title: "Time & Leave Management",
      items: [
        { name: "Leave List", link: "/dashboard/leave/list", icon: Calendar },
        { name: "My Timesheets", link: "/dashboard/time-management", icon: Clock },
        { name: "Leave Configuration", link: "/dashboard/leave/configure", icon: ClipboardList },
        { name: "Timesheet Approvals", link: "/dashboard/time-management/approvals", icon: CheckCircle }
      ]
    }
  ];

  return (
    <div className="w-full space-y-6 p-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Human Resources Overview</h1>
        <p className="text-muted-foreground">
          Monitor and manage employees, recruitment, performance, and workforce operations
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Link href={stat.link} key={index}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                  <div className={`${stat.bgColor} p-2 rounded-lg`}>
                    <Icon className={`h-4 w-4 ${stat.color}`} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Status Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-2 border-green-200 bg-green-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">On Leave Today</CardTitle>
            <CheckCircle className="h-5 w-5 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{approvedLeaveRequests}</div>
            <p className="text-xs text-muted-foreground mt-1">Approved leave covering today</p>
          </CardContent>
        </Card>

        <Card className="border-2 border-amber-200 bg-amber-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Leave Approvals</CardTitle>
            <Clock className="h-5 w-5 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{pendingLeaveRequests}</div>
            <p className="text-xs text-muted-foreground mt-1">Awaiting review</p>
          </CardContent>
        </Card>

        <Card className="border-2 border-blue-200 bg-blue-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Published Job Adverts</CardTitle>
            <Briefcase className="h-5 w-5 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">{activeJobAdverts}</div>
            <p className="text-xs text-muted-foreground mt-1">Open to applicants</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {quickActions.map((section, sectionIndex) => (
          <Card key={sectionIndex}>
            <CardHeader>
              <CardTitle className="text-lg">{section.title}</CardTitle>
              <CardDescription>Quick access to common tasks</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {section.items.map((item, itemIndex) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={itemIndex}
                      href={item.link}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent transition-colors group"
                    >
                      <div className="bg-primary/10 p-2 rounded-md group-hover:bg-primary/20 transition-colors">
                        <Icon className="h-4 w-4 text-primary" />
                      </div>
                      <span className="text-sm font-medium group-hover:text-primary transition-colors">
                        {item.name}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Activity / Alerts */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              Action Required
            </CardTitle>
            <CardDescription>Items that need your attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingLeaveRequests > 0 && (
                <Link
                  href="/dashboard/leave/list"
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-amber-600" />
                    <div>
                      <p className="text-sm font-medium">{pendingLeaveRequests} Pending Leave Requests</p>
                      <p className="text-xs text-muted-foreground">Review and approve</p>
                    </div>
                  </div>
                </Link>
              )}
              {pendingTimesheets > 0 && (
                <Link
                  href="/dashboard/time-management/approvals"
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-amber-600" />
                    <div>
                      <p className="text-sm font-medium">{pendingTimesheets} Pending Timesheets</p>
                      <p className="text-xs text-muted-foreground">Review and approve</p>
                    </div>
                  </div>
                </Link>
              )}
              {pendingLeaveRequests === 0 && pendingTimesheets === 0 && (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No pending actions at this time
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart className="h-5 w-5 text-blue-500" />
              Quick Stats
            </CardTitle>
            <CardDescription>At a glance overview</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Employees</span>
                <span className="text-sm font-semibold">{totalEmployees}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Active Job Adverts</span>
                <span className="text-sm font-semibold">{activeJobAdverts}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Leave Requests</span>
                <span className="text-sm font-semibold">{totalLeaveRequests}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Timesheets</span>
                <span className="text-sm font-semibold">{totalTimesheets}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Compensation & Benefits */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Compensation & Benefits</CardTitle>
          <CardDescription>Manage employee compensation and payroll</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <Link
              href="/dashboard/hr/employee-benefit/pay-group"
              className="flex items-center gap-4 p-4 rounded-lg border hover:bg-accent transition-colors group"
            >
              <div className="bg-primary/10 p-3 rounded-lg group-hover:bg-primary/20 transition-colors">
                <DollarSign className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h4 className="font-semibold group-hover:text-primary transition-colors">Compensation Management</h4>
                <p className="text-xs text-muted-foreground">Manage pay groups and compensation</p>
              </div>
            </Link>

            <Link
              href="/dashboard/hr/employee-benefit/pay-roll"
              className="flex items-center gap-4 p-4 rounded-lg border hover:bg-accent transition-colors group"
            >
              <div className="bg-primary/10 p-3 rounded-lg group-hover:bg-primary/20 transition-colors">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h4 className="font-semibold group-hover:text-primary transition-colors">Payroll Management</h4>
                <p className="text-xs text-muted-foreground">Process and manage payroll</p>
              </div>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Grievance Management */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Employee Relations</CardTitle>
          <CardDescription>Handle grievances and employee concerns</CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/dashboard/hr/grievance-management"
            className="flex items-center gap-4 p-4 rounded-lg border hover:bg-accent transition-colors group"
          >
            <div className="bg-primary/10 p-3 rounded-lg group-hover:bg-primary/20 transition-colors">
              <AlertCircle className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h4 className="font-semibold group-hover:text-primary transition-colors">Grievance Management</h4>
              <p className="text-xs text-muted-foreground">Track and resolve employee grievances</p>
            </div>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
