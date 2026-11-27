/**
 * Project Time Report Component
 * Time tracking report grouped by project with activity breakdown
 */

'use client';

import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { TimeEntry } from '../../shared/types';
import { format } from 'date-fns';

interface ProjectTimeReportProps {
  entries: TimeEntry[];
}

interface ProjectSummary {
  projectId: string;
  projectName: string;
  totalHours: number;
  entryCount: number;
  activities: ActivitySummary[];
  employees: Set<string>;
}

interface ActivitySummary {
  activityId: string;
  activityName: string;
  hours: number;
  entryCount: number;
}

export function ProjectTimeReport({ entries }: ProjectTimeReportProps) {
  // Group entries by project
  const projectMap = entries.reduce((acc, entry) => {
    const projectId = entry.projectId;
    const projectName = entry.projectName || 'Unknown Project';

    if (!acc[projectId]) {
      acc[projectId] = {
        projectId,
        projectName,
        totalHours: 0,
        entryCount: 0,
        activities: [] as ActivitySummary[],
        employees: new Set<string>(),
      };
    }

    const project = acc[projectId];
    project.totalHours += entry.duration || 0;
    project.entryCount += 1;

    // Track activity hours
    const activityId = entry.activityId;
    const activityName = entry.activityName || 'Unknown Activity';
    let activity = project.activities.find(a => a.activityId === activityId);

    if (!activity) {
      activity = {
        activityId,
        activityName,
        hours: 0,
        entryCount: 0,
      };
      project.activities.push(activity);
    }

    activity.hours += entry.duration || 0;
    activity.entryCount += 1;

    return acc;
  }, {} as Record<string, ProjectSummary>);

  const projects = Object.values(projectMap).sort((a, b) => b.totalHours - a.totalHours);

  const totalHours = projects.reduce((sum, p) => sum + p.totalHours, 0);
  const totalProjects = projects.length;
  const totalActivities = projects.reduce((sum, p) => sum + p.activities.length, 0);

  if (projects.length === 0) {
    return (
      <Card className="p-8">
        <div className="text-center text-gray-500">
          No project data available
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Report Header */}
      <Card className="p-6 bg-gradient-to-r from-green-50 to-emerald-50">
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          Project Time Report
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Generated on {format(new Date(), 'MMMM dd, yyyy')}
        </p>
      </Card>

      {/* Summary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">
            Total Projects
          </p>
          <p className="text-2xl font-bold text-gray-900">{totalProjects}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">
            Total Hours
          </p>
          <p className="text-2xl font-bold text-blue-600">{totalHours.toFixed(1)}h</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">
            Total Activities
          </p>
          <p className="text-2xl font-bold text-green-600">{totalActivities}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">
            Total Entries
          </p>
          <p className="text-2xl font-bold text-purple-600">{entries.length}</p>
        </Card>
      </div>

      {/* Project Details */}
      {projects.map((project) => {
        const percentage = (project.totalHours / totalHours) * 100;

        return (
          <Card key={project.projectId}>
            {/* Project Header */}
            <div className="p-6 border-b bg-gray-50">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {project.projectName}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {project.activities.length} activities · {project.entryCount} entries
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-blue-600">
                    {project.totalHours.toFixed(2)}h
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {percentage.toFixed(1)}% of total
                  </p>
                </div>
              </div>

              {/* Project Hours Bar */}
              <div className="mt-4">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Activity Breakdown */}
            <div className="p-6">
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Activity Breakdown</h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Activity</TableHead>
                    <TableHead className="text-right">Hours</TableHead>
                    <TableHead className="text-right">Entries</TableHead>
                    <TableHead className="text-right">% of Project</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {project.activities
                    .sort((a, b) => b.hours - a.hours)
                    .map((activity) => {
                      const activityPercentage = (activity.hours / project.totalHours) * 100;
                      return (
                        <TableRow key={activity.activityId}>
                          <TableCell className="font-medium">
                            {activity.activityName}
                          </TableCell>
                          <TableCell className="text-right font-semibold">
                            {activity.hours.toFixed(2)}h
                          </TableCell>
                          <TableCell className="text-right text-gray-600">
                            {activity.entryCount}
                          </TableCell>
                          <TableCell className="text-right text-gray-600">
                            {activityPercentage.toFixed(1)}%
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
