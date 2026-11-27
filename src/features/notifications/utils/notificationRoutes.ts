import { TNotification } from "@/features/notifications/controllers/notificationController";

// Page to open for each backend notification module_type.
const MODULE_ROUTES: Record<string, string> = {
  Project: "/dashboard/projects",
  Program: "/dashboard/programs",
  ExpenseAuthorization: "/dashboard/admin/expense-authorization",
  Agreement: "/dashboard/c-and-g/agreements",
  User: "/account",
  ProcurementPlan: "/dashboard/procurement/procurement-plan",
  PurchaseOrder: "/dashboard/procurement/purchase-order",
  VehicleRequest: "/dashboard/admin/fleet-management/vehicle-request",
  FuelRequest: "/dashboard/admin/fleet-management/fuel-request",
  PaymentRequest: "/dashboard/admin/payment-request",
  AssetMaintenance: "/dashboard/admin/asset-maintenance",
  TravelExpenseReport: "/dashboard/admin/travel-expenses-report",
  ConsultancyReport: "/dashboard/c-and-g/consultancy-report",
  ContractRequest: "/dashboard/c-and-g/contract-request",
  VendorEvaluation: "/dashboard/procurement/vendor-performance/form",
  Vendor: "/dashboard/procurement/vendor-management",
  "Vendor Document": "/dashboard/procurement/vendor-management",
  "Vendor Qualification": "/dashboard/procurement/vendor-management",
  "Vendor Message": "/dashboard/procurement/messages",
  Cba: "/dashboard/procurement/competitive-bid-analysis",
  "RFQ Clarification": "/dashboard/procurement/rfq-clarifications",
  "Fund Request": "/dashboard/programs/fund-request",
  "Fund Request Batch": "/dashboard/programs/fund-request",
  INTERVIEW: "/dashboard/hr/advertisement",
  JobApplication: "/dashboard/hr/advertisement",
};

/** Where the "Go to" button should take the user, or null if there is no page. */
export function getNotificationRoute(n: Pick<TNotification, "module_type" | "action_url">): string | null {
  return n.action_url || MODULE_ROUTES[n.module_type] || null;
}
