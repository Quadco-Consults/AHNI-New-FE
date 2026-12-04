/**
 * Classes (AHNi Finance's QuickBooks class = award : [office/component] : donor budget line).
 * In the ERP a class is a project budget line (projects/budget-lines). Requesters never choose one:
 * it follows the work plan activity, or the project's cost-type mapping. Finance confirms or corrects it.
 */
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { getCurrentUser } from "@/utils/auth";
import { apiMessage, listRows, okMessage, unwrapAll } from "@/features/finance/utils/financeApi";

export type ChargeClass = {
  id: string;
  project?: string;
  code: string;
  component: string;
  class_path: string;
  label: string;
  description: string;
  cost_category: string | null;
  cost_category_name: string | null;
  amount: string;
  spent: string;
};

/** The documents Finance can set a class on (backend SetChargeClassView.DOCUMENTS). */
export type ClassDocument =
  | "work_plan_activity"
  | "purchase_request_item"
  | "purchase_order_item"
  | "payment_request"
  | "payment_voucher"
  | "petty_cash";

/** Finance (department FINANCE) or a superuser: the people the backend lets set a class. */
export const isFinanceUser = (): boolean => {
  const u: any = getCurrentUser() || {};
  const dept = String((u.department && (u.department.name || u.department)) || "").toUpperCase();
  return dept === "FINANCE" || !!u.is_superuser;
};

/** A project's classes; `search` matches code, class name, description or component. */
export const fetchClasses = async (project: string, search = "", size = 2000): Promise<ChargeClass[]> => {
  const params = new URLSearchParams({ project, size: String(size) });
  if (search.trim()) params.set("search", search.trim());
  const r = await AxiosWithToken.get(`projects/budget-lines/?${params.toString()}`);
  return listRows(unwrapAll(r.data)) as ChargeClass[];
};

/** Set (or clear, with null) the class on one or many records. Returns the server's message. */
export const setDocumentClass = async (
  document: ClassDocument,
  ids: string | string[],
  chargeClass: string | null,
): Promise<{ message: string; label: string | null }> => {
  const body: any = { document, charge_class: chargeClass };
  if (Array.isArray(ids)) body.ids = ids;
  else body.id = ids;
  const r = await AxiosWithToken.post("projects/classes/set/", body);
  return { message: okMessage(r.data, "Class saved."), label: r.data?.data?.charge_class_label ?? null };
};

export { apiMessage, listRows, unwrapAll };

export const amount = (v: any) =>
  `₦${(Number(v) || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Label for a class's office/component; most awards have none. */
export const componentName = (c?: string | null) => (c && c.trim() ? c : "No office / component");
