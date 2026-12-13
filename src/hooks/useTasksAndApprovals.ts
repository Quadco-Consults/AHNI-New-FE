import { useState, useEffect, useCallback } from 'react';
import AxiosWithToken from '@/lib/axios';
import { useToast } from '@/hooks/use-toast';

export type ApprovalModule =
  | 'purchase_request'
  | 'purchase_order'
  | 'goods_received_note'
  | 'store_transfer'
  | 'purchase_request_assign'
  | 'service_order_review'
  | 'service_order_authorize'
  | 'service_order_approve'
  | 'job_completion'
  | 'goods_return'
  | 'store_inspection'
  | 'stock_release'
  | 'leave_request'
  | 'timesheet'
  | 'payment_request'
  | 'expense_authorization'
  | 'travel_request'
  | 'vehicle_request'
  | 'vehicle_request_review'
  | 'vehicle_request_clearance'
  | 'item_requisition'
  | 'contract_request'
  | 'fund_request'
  | 'asset_request'
  | 'facility_maintenance'
  | 'vehicle_maintenance'
  | 'cba_review'
  | 'cba_authorise'
  | 'cba_approve'
  | 'interview_panel'
  | 'staff_requisition'
  | 'adhoc_staff'
  | 'travel_expense_report'
  | 'asset_maintenance'
  | 'fuel_request'
  | 'fuel_replenishment'
  | 'fuel_fill_up'
  | 'activity_memo'
  | 'custom_task';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'approved' | 'rejected' | 'in_review' | 'completed';

export interface UnifiedTask {
  id: string;
  type: ApprovalModule;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  requestor?: string;
  amount?: number;
  dueDate?: string;
  createdAt: string;
  metadata?: any;
  approvalUrl?: string;
  detailsUrl?: string;
  /** e.g. "Payment Request" */
  documentType?: string;
  /** e.g. "EA-ABJ-12-001"; undefined when the document has no number yet */
  documentNumber?: string;
  /** The approval step waiting on the user, e.g. Review / Authorize / Approve */
  step?: string;
  /** API paths (relative to the API base) for documents from the waiting-on-me endpoint */
  approveEndpoint?: string;
  rejectEndpoint?: string;
  prAction?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Pull the list of rows out of the API's various response wrappers. */
const extractRows = (payload: any): any[] => {
  let current = payload;
  for (let depth = 0; depth < 5 && current; depth++) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.results)) return current.results;
    if (Array.isArray(current.data)) return current.data;
    current = current.data ?? current.results;
  }
  return [];
};

/** Some list endpoints ignore the status query param, so check the status on the row too. */
const hasStatus = (row: any, allowed: string[]): boolean => {
  const value = String(row?.status ?? '').toLowerCase();
  return allowed.some((a) => a.toLowerCase() === value);
};

const getCurrentUserId = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('user');
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.id ? String(parsed.id) : null;
  } catch {
    return null;
  }
};

const includesUser = (list: any, userId: string | null): boolean => {
  if (!userId || !Array.isArray(list)) return false;
  return list.some((entry: any) => {
    const id = typeof entry === 'object' && entry !== null ? entry.id ?? entry.user?.id ?? entry.user : entry;
    return id !== undefined && id !== null && String(id) === userId;
  });
};

/** True when the row was raised by / belongs to the current user (not an approval for them). */
const isMine = (row: any, userId: string | null): boolean => {
  if (!userId || !row) return false;
  const candidates = [
    row.requested_by,
    row.created_by,
    row.user,
    row.employee?.user,
    row.employee?.user_id,
    row.requester,
  ];
  return candidates.some((c: any) => {
    if (!c) return false;
    const id = typeof c === 'object' ? c.id : c;
    return id !== undefined && id !== null && String(id) === userId;
  });
};

const toAmount = (value: any): number | undefined => {
  if (value === null || value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n !== 0 ? n : undefined;
};

const personName = (value: any): string | undefined => {
  if (!value) return undefined;
  if (typeof value === 'string') return value;
  return (
    value.full_name ||
    [value.first_name, value.last_name].filter(Boolean).join(' ') ||
    value.name ||
    value.email ||
    undefined
  );
};

/**
 * A task is overdue only when it has a due date and that date has passed.
 * Date-only values (YYYY-MM-DD) count as due at the end of that day, so an
 * item due today is not overdue. No due date means not overdue.
 */
export const isTaskOverdue = (task: Pick<UnifiedTask, 'dueDate'>, now: Date = new Date()): boolean => {
  if (!task.dueDate) return false;
  const raw = String(task.dueDate);
  let due: Date;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split('-').map(Number);
    due = new Date(y, m - 1, d, 23, 59, 59, 999);
  } else {
    due = new Date(raw);
  }
  if (Number.isNaN(due.getTime())) return false;
  return due.getTime() < now.getTime();
};

/** "Payment Request PR-001" (no raw database ids in titles). */
export const buildTaskTitle = (documentType: string, documentNumber?: string | null): string =>
  documentNumber ? `${documentType} ${documentNumber}` : documentType;

export const useTasksAndApprovals = () => {
  const [tasks, setTasks] = useState<UnifiedTask[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Documents whose current approval step is assigned to the signed-in user
  // (payment requests, expense authorizations, travel expense reports, asset
  // requests, maintenance tickets, purchase requests). The backend decides who
  // the approver is, so everything returned here is genuinely waiting on me.
  const fetchWaitingOnMe = async (): Promise<UnifiedTask[]> => {
    try {
      const response = await AxiosWithToken.get('/admins/approvals/waiting-on-me/');
      const rows = extractRows(response.data);
      return rows.map((item: any) => {
        const amount = toAmount(item.amount);
        return {
          id: `${item.type}_${item.id}`,
          type: item.type as ApprovalModule,
          title: buildTaskTitle(item.document_type || 'Request', item.document_number),
          description: item.summary || `${item.document_type || 'Request'} waiting for your ${String(item.step || 'approval').toLowerCase()}`,
          status: 'pending' as const,
          priority: (amount && amount >= 5_000_000 ? 'high' : 'medium') as TaskPriority,
          requestor: item.requester || undefined,
          amount,
          dueDate: item.due_date || undefined,
          createdAt: item.created_at,
          metadata: item,
          detailsUrl: item.details_url,
          documentType: item.document_type,
          documentNumber: item.document_number || undefined,
          step: item.step,
          approveEndpoint: item.approve_endpoint || undefined,
          rejectEndpoint: item.reject_endpoint || undefined,
          prAction: item.pr_action || undefined,
        };
      });
    } catch (error: any) {
      console.warn('Approvals waiting-on-me endpoint not available:', error.response?.status);
      return [];
    }
  };

  // Fetch Leave Requests pending approval
  const fetchLeaveRequests = async (): Promise<UnifiedTask[]> => {
    try {
      const response = await AxiosWithToken.get('/hr/leave-request/', {
        params: { status: 'pending_approval', page: 1 }
      });

      const me = getCurrentUserId();
      // Only leave whose approver is me (the list also holds my own requests and, for HR, everyone's)
      const data = extractRows(response.data).filter((leave: any) => {
        const approverId = leave.approver?.id ?? leave.approver;
        const ownerId = leave.employee_detail?.user?.id ?? leave.employee_detail?.user ?? leave.employee?.user;
        return (
          hasStatus(leave, ['pending_approval', 'pending']) &&
          !!me && String(approverId) === me &&
          String(ownerId) !== me && !isMine(leave, me)
        );
      });

      const employeeName = (leave: any) =>
        personName(leave.employee_name) ||
        [leave.employee_detail?.legal_firstname, leave.employee_detail?.legal_lastname].filter(Boolean).join(' ') ||
        (typeof leave.employee === 'object' ? personName(leave.employee) : undefined) ||
        'Employee';

      return data.map((leave: any) => ({
        id: `leave_${leave.id}`,
        type: 'leave_request' as const,
        title: `Leave Request - ${employeeName(leave)}`,
        documentType: 'Leave Request',
        description: `${leave.leave_type?.name || 'Leave'}, ${Number(leave.number_of_days ?? leave.days_requested ?? 0)} day(s) from ${leave.from_date || leave.start_date || ''}`,
        status: 'pending' as const,
        priority: 'medium' as TaskPriority,
        requestor: employeeName(leave),
        dueDate: leave.from_date || leave.start_date,
        createdAt: leave.created_datetime || leave.created_at,
        metadata: leave,
        detailsUrl: `/dashboard/leave/requests/${leave.id}`,
      }));
    } catch (error: any) {
      console.warn('Leave requests endpoint not available:', error.response?.status);
      return [];
    }
  };

  // Fetch Timesheets pending approval
  const fetchTimesheets = async (): Promise<UnifiedTask[]> => {
    try {
      const response = await AxiosWithToken.get('/hr/time-sheet/time-sheet/', {
        params: { status: 'submitted' }
      });
      const me = getCurrentUserId();
      const data = extractRows(response.data).filter(
        (t: any) => hasStatus(t, ['submitted', 'pending']) && !isMine(t, me)
      );

      // the timesheet carries employee_detail (legal names), start_date and total_hours; the inbox read
      // employee.full_name and week_start_date, so it showed "Timesheet - Employee, Week of undefined"
      const tsName = (t: any) =>
        [t.employee_detail?.legal_firstname, t.employee_detail?.legal_lastname].filter(Boolean).join(' ') ||
        t.employee_name || t.employee?.full_name || 'Employee';
      return data.map((timesheet: any) => ({
        id: `timesheet_${timesheet.id}`,
        type: 'timesheet' as const,
        title: `Timesheet - ${tsName(timesheet)}`,
        description: `Week of ${timesheet.start_date || timesheet.week_start_date || timesheet.period_start || ''}, ${Number(timesheet.total_hours || 0)} hours`,
        status: 'pending' as const,
        priority: 'low' as TaskPriority,
        requestor: tsName(timesheet),
        createdAt: timesheet.submitted_datetime || timesheet.created_datetime || timesheet.created_at,
        metadata: timesheet,
        detailsUrl: `/dashboard/time-management/${timesheet.id}`,
      }));
    } catch (error) {
      console.error('Error fetching timesheets:', error);
      return [];
    }
  };

  // Fetch Vehicle Requests pending approval
  const fetchVehicleRequests = async (): Promise<UnifiedTask[]> => {
    try {
      const response = await AxiosWithToken.get('/admins/fleets/vehicles/requests/', {
        params: { status: 'PENDING' }
      });
      const me = getCurrentUserId();
      // only the requests this user is the named supervisor for (it listed every pending request
      // they could see, with blank names and purposes: the fields are requesting_staff, purpose_of_travel ...)
      let myName = '';
      try {
        const u = JSON.parse(localStorage.getItem('user') || 'null');
        myName = [u?.first_name, u?.last_name].filter(Boolean).join(' ').trim().toLowerCase();
      } catch { /* signed out */ }
      const supervisorOf = (v: any) => {
        const s = v.supervisor;
        if (!s) return false;
        if (typeof s === 'object') return String(s.id) === String(me);
        return !!myName && String(s).trim().toLowerCase() === myName;
      };
      const data = extractRows(response.data).filter(
        (v: any) => hasStatus(v, ['PENDING']) && !isMine(v, me) && supervisorOf(v)
      );

      return data.map((vehicle: any) => ({
        id: `vehicle_${vehicle.id}`,
        type: 'vehicle_request' as const,
        title: `Vehicle Request - ${personName(vehicle.requesting_staff) || 'Staff'}`,
        documentType: 'Vehicle Request',
        description: `${vehicle.purpose_of_travel || 'Vehicle request'} - ${vehicle.travel_destination || ''}`,
        status: 'pending' as const,
        priority: 'medium' as TaskPriority,
        requestor: personName(vehicle.requesting_staff),
        dueDate: vehicle.departure_datetime,
        createdAt: vehicle.created_datetime || vehicle.created_at,
        metadata: vehicle,
        detailsUrl: `/dashboard/admin/fleet-management/vehicle-request/${vehicle.id}`,
      }));
    } catch (error) {
      console.error('Error fetching vehicle requests:', error);
      return [];
    }
  };

  // Fetch Contract Requests pending approval
  const fetchContractRequests = async (): Promise<UnifiedTask[]> => {
    try {
      const response = await AxiosWithToken.get('/contract-grants/contract-requests/', {
        params: { status: 'SUBMITTED' }
      });
      const me = getCurrentUserId();
      const data = extractRows(response.data).filter(
        (c: any) => hasStatus(c, ['SUBMITTED']) && !isMine(c, me)
      );

      return data.map((contract: any) => ({
        id: `contract_${contract.id}`,
        type: 'contract_request' as const,
        title: buildTaskTitle('Contract Request', contract.request_number || contract.reference_number || contract.consultant_name || contract.title),
        documentType: 'Contract Request',
        description: contract.description || contract.scope_of_work || 'Contract request pending',
        status: 'pending' as const,
        priority: 'high' as TaskPriority,
        requestor: personName(contract.requested_by) || personName(contract.created_by),
        amount: toAmount(contract.estimated_amount ?? contract.contract_value),
        createdAt: contract.created_datetime || contract.created_at,
        metadata: contract,
        detailsUrl: `/dashboard/c-and-g/contract-request/${contract.id}`,
      }));
    } catch (error) {
      console.error('Error fetching contract requests:', error);
      return [];
    }
  };

  // Fetch CBAs pending review/authorisation/approval by current user
  const fetchCBATasks = async (): Promise<UnifiedTask[]> => {
    try {
      const response = await AxiosWithToken.get('/procurements/cbas/', {
        params: { status: 'UNDER_REVIEW' }
      });
      const me = getCurrentUserId();
      const data = extractRows(response.data).filter((cba: any) => hasStatus(cba, ['UNDER_REVIEW']));

      // Only the step that is waiting on the current user
      const tasks: UnifiedTask[] = [];

      for (const cba of data) {
        // Check if user needs to review
        if (cba.reviewers && Array.isArray(cba.reviewers) && cba.reviewers.length > 0) {
          // Check if already reviewed by checking signatures
          const needsReview = !cba.reviewed_by && includesUser(cba.reviewers, me);
          if (needsReview) {
            tasks.push({
              id: `cba_review_${cba.id}`,
              type: 'cba_review' as const,
              title: `CBA Review - ${cba.solicitation?.rfq_id || cba.solicitation?.title || 'Solicitation'}`,
              description: `${cba.cba_type} CBA requires your review`,
              status: 'pending' as const,
              priority: 'high' as TaskPriority,
              requestor: personName(cba.assignee),
              createdAt: cba.created_datetime,
              metadata: cba,
              detailsUrl: `/dashboard/procurement/cba/${cba.id}`,
            });
          }
        }

        // Check if user needs to authorise (after all reviewers have signed)
        if (cba.authorisers && Array.isArray(cba.authorisers) && cba.authorisers.length > 0) {
          const needsAuthorisation = cba.reviewed_by && !cba.authorised_by && includesUser(cba.authorisers, me);
          if (needsAuthorisation) {
            tasks.push({
              id: `cba_authorise_${cba.id}`,
              type: 'cba_authorise' as const,
              title: `CBA Authorisation - ${cba.solicitation?.rfq_id || cba.solicitation?.title || 'Solicitation'}`,
              description: `${cba.cba_type} CBA requires your authorisation`,
              status: 'pending' as const,
              priority: 'high' as TaskPriority,
              requestor: personName(cba.assignee),
              amount: toAmount(cba.selected_total),
              createdAt: cba.created_datetime,
              metadata: cba,
              detailsUrl: `/dashboard/procurement/cba/${cba.id}`,
            });
          }
        }

        // Check if user needs to approve (after all reviewers and authorisers have signed)
        if (cba.approvers && Array.isArray(cba.approvers) && cba.approvers.length > 0) {
          const needsApproval = cba.authorised_by && !cba.approved_by_user && includesUser(cba.approvers, me);
          if (needsApproval) {
            tasks.push({
              id: `cba_approve_${cba.id}`,
              type: 'cba_approve' as const,
              title: `CBA Approval - ${cba.solicitation?.rfq_id || cba.solicitation?.title || 'Solicitation'}`,
              description: `${cba.cba_type} CBA requires your final approval`,
              status: 'pending' as const,
              priority: 'high' as TaskPriority,
              requestor: personName(cba.assignee),
              amount: toAmount(cba.selected_total),
              createdAt: cba.created_datetime,
              metadata: cba,
              detailsUrl: `/dashboard/procurement/cba/${cba.id}`,
            });
          }
        }
      }

      return tasks;
    } catch (error: any) {
      console.warn('CBA tasks endpoint not available:', error.response?.status);
      return [];
    }
  };

  // Fetch Interview Panel assignments
  const fetchInterviewPanelTasks = async (): Promise<UnifiedTask[]> => {
    try {
      const response = await AxiosWithToken.get('/hr/jobs/advertisements/', {
        params: { status: 'PUBLISHED', is_published: true }
      });
      const me = getCurrentUserId();
      const data = extractRows(response.data);

      // Filter to only show advertisements where user is an interviewer
      // and where there are scheduled interviews or applications to review
      const tasks: UnifiedTask[] = [];

      for (const advert of data) {
        // Check if user is in interviewers list
        if (includesUser(advert.interviewers, me)) {
          // Check if interview is scheduled or approaching
          const hasScheduledInterview = advert.interview_date;

          if (hasScheduledInterview) {
            tasks.push({
              id: `interview_${advert.id}`,
              type: 'interview_panel' as const,
              title: `Interview Panel - ${advert.title || advert.position?.name}`,
              description: `Scheduled interview${advert.interview_date ? ` on ${new Date(advert.interview_date).toLocaleDateString()}` : ''}`,
              status: 'pending' as const,
              priority: 'medium' as TaskPriority,
              requestor: advert.published_by?.first_name ? `${advert.published_by.first_name} ${advert.published_by.last_name}` : 'HR',
              dueDate: advert.interview_date,
              createdAt: advert.created_datetime,
              metadata: advert,
              detailsUrl: `/dashboard/hr/jobs/advertisements/${advert.id}`,
            });
          }
        }
      }

      return tasks;
    } catch (error: any) {
      console.warn('Interview panel tasks endpoint not available:', error.response?.status);
      return [];
    }
  };

  // Fetch Staff Requisitions pending approval
  const fetchStaffRequisitions = async (): Promise<UnifiedTask[]> => {
    try {
      const response = await AxiosWithToken.get('/hr/staffing-requisitions/pending_approvals/');
      const data = extractRows(response.data);

      return data.map((req: any) => ({
        id: `staff_req_${req.id}`,
        type: 'staff_requisition' as const,
        title: `Staff Requisition - ${req.position?.title || 'Position'}`,
        description: `${req.number_of_staff} staff needed for ${req.department?.name || 'Department'}`,
        status: 'pending' as const,
        priority: (req.position_nature === 'NEW' ? 'high' : 'medium') as TaskPriority,
        requestor: personName(req.created_by),
        documentType: 'Staff Requisition',
        dueDate: req.expected_date_of_resumption,
        createdAt: req.created_at || req.created_datetime,
        metadata: req,
        detailsUrl: `/dashboard/hr/staffing-requisitions/${req.id}`,
      }));
    } catch (error: any) {
      console.warn('Staff requisitions endpoint not available:', error.response?.status);
      return [];
    }
  };

  // Fetch Adhoc Staff requests pending approval
  const fetchAdhocStaffRequests = async (): Promise<UnifiedTask[]> => {
    try {
      const response = await AxiosWithToken.get('/hr/adhoc-staff/', {
        params: { status: 'PENDING' }
      });
      const me = getCurrentUserId();
      const data = extractRows(response.data).filter(
        (a: any) => hasStatus(a, ['PENDING']) && !isMine(a, me)
      );

      return data.map((adhoc: any) => ({
        id: `adhoc_${adhoc.id}`,
        type: 'adhoc_staff' as const,
        title: `Adhoc Staff Request - ${adhoc.full_name || 'Staff'}`,
        description: `${adhoc.role || 'Adhoc position'} for ${adhoc.duration || 'specified duration'}`,
        status: 'pending' as const,
        priority: 'medium' as TaskPriority,
        requestor: personName(adhoc.requested_by),
        amount: toAmount(adhoc.proposed_amount ?? adhoc.total_amount),
        documentType: 'Adhoc Staff Request',
        dueDate: adhoc.end_date,
        createdAt: adhoc.created_datetime || adhoc.created_at,
        metadata: adhoc,
        detailsUrl: `/dashboard/hr/adhoc-staff/${adhoc.id}`,
      }));
    } catch (error: any) {
      console.warn('Adhoc staff requests endpoint not available:', error.response?.status);
      return [];
    }
  };

  // Fetch Item Requisitions pending approval
  const fetchItemRequisitions = async (): Promise<UnifiedTask[]> => {
    try {
      const response = await AxiosWithToken.get('/admins/inventory/item-requisitions/', {
        params: { status: 'PENDING' }
      });
      const me = getCurrentUserId();
      const data = extractRows(response.data).filter(
        (i: any) => hasStatus(i, ['PENDING']) && !isMine(i, me)
      );

      return data.map((item: any) => ({
        id: `item_req_${item.id}`,
        type: 'item_requisition' as const,
        title: buildTaskTitle('Item Requisition', item.requisition_number || item.number),
        documentType: 'Item Requisition',
        documentNumber: item.requisition_number || item.number || undefined,
        description: item.purpose || item.description || 'Item requisition pending approval',
        status: 'pending' as const,
        priority: (item.priority || 'medium') as TaskPriority,
        requestor: personName(item.requested_by),
        dueDate: item.required_date || item.needed_by_date,
        createdAt: item.created_datetime || item.created_at,
        metadata: item,
        detailsUrl: `/dashboard/admin/item-requisition/${item.id}`,
      }));
    } catch (error: any) {
      console.warn('Item requisitions endpoint not available:', error.response?.status);
      return [];
    }
  };

  // Fetch all tasks and approvals
  const fetchAllTasks = useCallback(async () => {
    setIsLoading(true);
    try {
      const [
        waitingOnMe,
        leaveRequests,
        timesheets,
        vehicleRequests,
        contractRequests,
        cbaTasks,
        interviewPanelTasks,
        staffRequisitions,
        adhocStaffRequests,
        itemRequisitions,
      ] = await Promise.all([
        fetchWaitingOnMe(),
        fetchLeaveRequests(),
        fetchTimesheets(),
        // vehicle requests now come from the server's waiting-on-me list (review, then assign)
        Promise.resolve([] as UnifiedTask[]),
        // contract requests come from waiting-on-me (the named person for the step only)
        Promise.resolve([] as UnifiedTask[]),
        // CBAs come from waiting-on-me (the next signer at each stage; this loader linked to a missing page)
        Promise.resolve([] as UnifiedTask[]),
        fetchInterviewPanelTasks(),
        // staff requisitions come from waiting-on-me (current approver only)
        Promise.resolve([] as UnifiedTask[]),
        // adhoc requisitions come from waiting-on-me (the named person for the step)
        Promise.resolve([] as UnifiedTask[]),
        // item requisitions come from waiting-on-me (named approver only)
        Promise.resolve([] as UnifiedTask[]),
      ]);

      const allTasks = [
        ...waitingOnMe,
        ...leaveRequests,
        ...timesheets,
        ...vehicleRequests,
        ...contractRequests,
        ...cbaTasks,
        ...interviewPanelTasks,
        ...staffRequisitions,
        ...adhocStaffRequests,
        ...itemRequisitions,
      ];

      // Sort by priority and date
      allTasks.sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        if (priorityDiff !== 0) return priorityDiff;

        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      setTasks(allTasks);
    } catch (error) {
      console.error('Error fetching tasks and approvals:', error);
      toast({
        title: 'Error',
        description: 'Failed to load tasks and approvals',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Approve a task
  const approveTask = useCallback(async (task: UnifiedTask, comments?: string) => {
    try {
      // Documents from the waiting-on-me endpoint carry the exact action for their current step
      if (task.approveEndpoint) {
        const note = comments?.trim() || `${task.step || 'Approved'} from Approvals waiting on me`;
        if (task.type === 'purchase_request' || task.type === 'purchase_order') {
          await AxiosWithToken.patch(task.approveEndpoint, { action: task.prAction || 'review', comments: note });
        } else if (task.type === 'goods_received_note') {
          // a GRN is accepted with a PATCH
          await AxiosWithToken.patch(task.approveEndpoint, { comments: note });
        } else {
          await AxiosWithToken.post(task.approveEndpoint, { comments: note });
        }
        setTasks(prev => prev.filter(t => t.id !== task.id));
        toast({ title: 'Success', description: `${task.title}: ${String(task.step || 'approval').toLowerCase()} recorded` });
        return;
      }

      let endpoint = '';
      const parts = task.id.split('_');
      const baseId = parts[parts.length - 1]; // Get last part (UUID)

      switch (task.type) {
        case 'purchase_request': {
          // Backend has no /approve/ action: PR workflow is PATCH on the detail with an `action`
          // that must match the current status (Pending→review, Reviewed→authorise, Authorised→approve)
          endpoint = `/procurements/purchase-request/${baseId}/`;
          const prStatus = task.metadata?.status;
          const prAction = prStatus === 'Reviewed' ? 'authorise' : prStatus === 'Authorised' ? 'approve' : 'review';
          await AxiosWithToken.patch(endpoint, { action: prAction });
          break;
        }
        case 'leave_request':
          endpoint = `/hr/leave-request/${baseId}/approve/`;
          break;
        case 'timesheet':
          endpoint = `/hr/time-sheet/time-sheet/${baseId}/approve/`;
          break;
        case 'payment_request':
          endpoint = `/admins/payments/requests/${baseId}/approve/`;
          break;
        case 'vehicle_request':
          endpoint = `/admins/fleets/vehicles/requests/${baseId}/approve/`;
          break;
        case 'expense_authorization':
          endpoint = `/admins/authorization/expenses/${baseId}/approve/`;
          break;
        case 'contract_request':
          endpoint = `/contract-grants/contract-requests/${baseId}/approve/`;
          break;
        case 'cba_review':
          endpoint = `/procurements/cbas/${baseId}/review/`;
          await AxiosWithToken.post(endpoint, { comments });
          break;
        case 'cba_authorise':
          endpoint = `/procurements/cbas/${baseId}/authorise/`;
          await AxiosWithToken.post(endpoint, { comments });
          break;
        case 'cba_approve':
          endpoint = `/procurements/cbas/${baseId}/approve/`;
          await AxiosWithToken.post(endpoint, { comments });
          break;
        case 'interview_panel':
          // Interview panels are informational, redirect to details page
          throw new Error('Interview panel tasks cannot be approved directly. Please view details.');
        case 'staff_requisition':
          endpoint = `/hr/staffing-requisitions/${baseId}/approve/`;
          break;
        case 'adhoc_staff':
          endpoint = `/hr/adhoc-staff/${baseId}/approve/`;
          break;
        case 'item_requisition':
          endpoint = `/inventory/item-requisitions/${baseId}/approve/`;
          break;
        default:
          throw new Error('Unknown task type');
      }

      if (!endpoint.includes('cbas') && task.type !== 'purchase_request') {
        await AxiosWithToken.post(endpoint, { status: 'approved', comments });
      }

      // Remove from tasks list
      setTasks(prev => prev.filter(t => t.id !== task.id));

      toast({
        title: 'Success',
        description: `${task.title} has been approved`,
      });
    } catch (error: any) {
      console.error('Error approving task:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || error.response?.data?.detail || error.message || 'Failed to approve task',
        variant: 'destructive',
      });
      throw error;
    }
  }, [toast]);

  // Reject a task
  const rejectTask = useCallback(async (task: UnifiedTask, reason?: string) => {
    try {
      if (task.approveEndpoint) {
        if (!task.rejectEndpoint) {
          throw new Error('This document cannot be rejected from here. Please open it to reject.');
        }
        if (task.type === 'purchase_order') {
          // a purchase order is rejected with the same PATCH as its other steps
          await AxiosWithToken.patch(task.rejectEndpoint, { action: 'reject', comments: reason, reason });
        } else if (task.type === 'goods_received_note') {
          await AxiosWithToken.patch(task.rejectEndpoint, { comments: reason, reason });
        } else {
          await AxiosWithToken.post(task.rejectEndpoint, { reason, comments: reason, comment: reason });
        }
        setTasks(prev => prev.filter(t => t.id !== task.id));
        toast({ title: 'Success', description: `${task.title} has been rejected` });
        return;
      }

      let endpoint = '';
      const parts = task.id.split('_');
      const baseId = parts[parts.length - 1]; // Get last part (UUID)

      switch (task.type) {
        case 'purchase_request':
          endpoint = `/procurements/purchase-request/${baseId}/reject/`;
          break;
        case 'leave_request':
          endpoint = `/hr/leave-request/${baseId}/reject/`;
          break;
        case 'timesheet':
          endpoint = `/hr/time-sheet/time-sheet/${baseId}/reject/`;
          break;
        case 'payment_request':
          endpoint = `/admins/payments/requests/${baseId}/reject/`;
          break;
        case 'vehicle_request':
          endpoint = `/admins/fleets/vehicles/requests/${baseId}/reject/`;
          break;
        case 'expense_authorization':
          endpoint = `/admins/authorization/expenses/${baseId}/reject/`;
          break;
        case 'contract_request':
          endpoint = `/contract-grants/contract-requests/${baseId}/reject/`;
          break;
        case 'cba_review':
          endpoint = `/procurements/cbas/${baseId}/review-reject/`;
          await AxiosWithToken.post(endpoint, { comments: reason });
          break;
        case 'cba_authorise':
          endpoint = `/procurements/cbas/${baseId}/authorise-reject/`;
          await AxiosWithToken.post(endpoint, { comments: reason });
          break;
        case 'cba_approve':
          endpoint = `/procurements/cbas/${baseId}/approve-reject/`;
          await AxiosWithToken.post(endpoint, { comments: reason });
          break;
        case 'interview_panel':
          // Interview panels are informational, cannot be rejected
          throw new Error('Interview panel tasks cannot be rejected');
        case 'staff_requisition':
          endpoint = `/hr/staffing-requisitions/${baseId}/reject/`;
          break;
        case 'adhoc_staff':
          endpoint = `/hr/adhoc-staff/${baseId}/reject/`;
          break;
        case 'item_requisition':
          endpoint = `/inventory/item-requisitions/${baseId}/reject/`;
          break;
        default:
          throw new Error('Unknown task type');
      }

      if (!endpoint.includes('cbas')) {
        await AxiosWithToken.post(endpoint, { status: 'rejected', reason });
      }

      // Remove from tasks list
      setTasks(prev => prev.filter(t => t.id !== task.id));

      toast({
        title: 'Success',
        description: `${task.title} has been rejected`,
      });
    } catch (error: any) {
      console.error('Error rejecting task:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || error.response?.data?.detail || error.message || 'Failed to reject task',
        variant: 'destructive',
      });
      throw error;
    }
  }, [toast]);

  // Load tasks on mount
  useEffect(() => {
    fetchAllTasks();
  }, [fetchAllTasks]);

  return {
    tasks,
    isLoading,
    approveTask,
    rejectTask,
    refetch: fetchAllTasks,
  };
};
