/**
 * Projects and activities for Time Management, from the AHNI backend.
 *
 * - Projects are AHNI's projects (Projects module). On a timesheet a staff
 *   member sees the projects they are assigned to in the Workforce Database.
 * - Activities belong to a project and are created from timesheets: a custom
 *   activity typed on an entry is added to the project's list, so it is offered
 *   next time. HR tidies the list on Time Management → Projects.
 */
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import AxiosWithToken from '@/constants/api_management/MyHttpHelperWithToken';

const BASE = 'hr/time-sheet';

export interface TimeProject {
  id: string;
  title: string;
  project_id: string;
  status: string;
  start_date?: string | null;
  end_date?: string | null;
  staff_count?: number;
  activity_count?: number;
  hours_logged?: string | number;
}

export interface ProjectActivity {
  id: string;
  project: string;
  location: string | null;
  location_name: string;
  group: string;
  full_name: string;
  name: string;
  description: string;
  is_active: boolean;
  hours_logged: string;
  entries_count: number;
  created_by_name: string;
  created_datetime: string;
}

// Responses may be wrapped once or twice in { status, message, data }.
const unwrap = (body: any): any => {
  let d = body;
  while (d && !Array.isArray(d) && typeof d === 'object' && 'data' in d && !('id' in d)) d = d.data;
  return d;
};
const listOf = (body: any): any[] => {
  const d = unwrap(body);
  return Array.isArray(d) ? d : Array.isArray(d?.results) ? d.results : [];
};
const errorText = (e: any, fallback: string) =>
  e?.response?.data?.message ||
  e?.response?.data?.data?.name?.[0] ||
  e?.response?.data?.name?.[0] ||
  fallback;

const useRefresh = () => {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['tm-activities'] });
    qc.invalidateQueries({ queryKey: ['tm-projects'] });
  };
};

/** All AHNI projects (Time Management → Projects), with staff / activity / hours counts. */
export const useTimeProjects = (includeClosed = false) =>
  useQuery<TimeProject[]>({
    queryKey: ['tm-projects', includeClosed],
    queryFn: async () =>
      listOf((await AxiosWithToken.get(`${BASE}/activities/projects/`, {
        params: includeClosed ? { include_closed: 'true' } : {},
      })).data),
  });

/** The projects the signed-in staff member can log time against (their assigned projects). */
export const useMyTimesheetProjects = () =>
  useQuery<TimeProject[]>({
    queryKey: ['tm-my-projects'],
    queryFn: async () => listOf((await AxiosWithToken.get(`${BASE}/time-sheet/available-projects/`)).data),
    staleTime: 5 * 60 * 1000,
  });

export interface AhniLocation {
  id: string;
  name: string;
  state?: string;
}

/** AHNI locations (Admin → Config → Locations), for assigning activities to a location. */
export const useLocations = () =>
  useQuery<AhniLocation[]>({
    queryKey: ['tm-locations'],
    queryFn: async () => listOf((await AxiosWithToken.get('config/locations/', { params: { size: 500 } })).data),
    staleTime: 10 * 60 * 1000,
  });

/** On a timesheet: the activities the signed-in staff member may log against for a project
 * (their location's activities plus the all-location ones). */
export const useMyActivities = (projectId?: string) =>
  useQuery<ProjectActivity[]>({
    queryKey: ['tm-activities', 'mine', projectId],
    enabled: !!projectId && !projectId.startsWith('proj-'),
    queryFn: async () =>
      listOf((await AxiosWithToken.get(`${BASE}/activities/`, {
        params: { mine: 'true', project: projectId, size: 1000 },
      })).data),
  });

export type ImportRow = { group: string; name: string; location: string | null };

/** Bulk add a project's activity list; rows already there are skipped. */
export const useImportActivities = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (v: { project: string; rows: ImportRow[] }) =>
      unwrap((await AxiosWithToken.post(`${BASE}/activities/import/`, v)).data) as { created: number; skipped: number },
    onSuccess: r => {
      toast.success(`${r.created} activities added${r.skipped ? `, ${r.skipped} skipped (already there)` : ''}`);
      refresh();
    },
    onError: (e: any) => toast.error(errorText(e, "The activities couldn't be imported.")),
  });
};

/** A project's activities (all locations). `activeOnly` hides switched-off ones. */
export const useProjectActivities = (projectId?: string, activeOnly = false) =>
  useQuery<ProjectActivity[]>({
    queryKey: ['tm-activities', projectId, activeOnly],
    enabled: !!projectId && !projectId.startsWith('proj-'), // ignore old demo ids
    queryFn: async () =>
      listOf((await AxiosWithToken.get(`${BASE}/activities/`, {
        params: { project: projectId, size: 5000, ...(activeOnly ? { active: 'true' } : {}) },
      })).data),
  });

/** Add an activity to a project (returns the existing one if the name is already there). */
export const useAddProjectActivity = (opts: { silent?: boolean } = {}) => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (v: { project: string; name: string; description?: string; location?: string | null; group?: string }) =>
      unwrap((await AxiosWithToken.post(`${BASE}/activities/`, v)).data) as ProjectActivity,
    onSuccess: () => refresh(),
    onError: (e: any) => !opts.silent && toast.error(errorText(e, "The activity couldn't be added.")),
  });
};

export const useUpdateProjectActivity = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async ({
      id,
      ...patch
    }: {
      id: string;
      name?: string;
      description?: string;
      is_active?: boolean;
      location?: string | null;
      group?: string;
    }) =>
      unwrap((await AxiosWithToken.patch(`${BASE}/activities/${id}/`, patch)).data) as ProjectActivity,
    onSuccess: () => refresh(),
    onError: (e: any) => toast.error(errorText(e, "The activity couldn't be saved.")),
  });
};

export const useDeleteProjectActivity = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (id: string) => AxiosWithToken.delete(`${BASE}/activities/${id}/`),
    onSuccess: () => {
      toast.success('Activity removed');
      refresh();
    },
    onError: (e: any) => toast.error(errorText(e, "The activity couldn't be removed.")),
  });
};
