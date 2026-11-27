import { EmployeeOnboarding } from "./employee-onboarding";

export interface LeaveRequest {
  id: string;
  employee: EmployeeOnboarding;
  reason: string;
  fromDate: string;
  toDate: string;
  // Backend LeaveRequest.STATUS_CHOICES (legacy capitalized values still accepted)
  status:
    | "draft"
    | "pending_approval"
    | "approved"
    | "rejected"
    | "cancelled"
    | "taken"
    | "Approved"
    | "Pending"
    | "Rejected";
  statusDisplay: string;
  numberOfDays: number;
}
