// The RFQ screens are shared by Procurement (goods) and Admin (services and works). Links stay in the menu
// the screen was opened from, so an Admin officer is never moved into the Procurement module.
export const solicitationBase = (pathname?: string | null) =>
  pathname?.startsWith("/dashboard/admin")
    ? "/dashboard/admin/solicitation-management"
    : "/dashboard/procurement/solicitation-management";

export const rfqRoutes = (pathname?: string | null) => {
  const base = `${solicitationBase(pathname)}/rfq`;
  return {
    list: base,
    create: `${base}/create/quotation`,
    details: (id: string) => `${base}/${id}`,
    bidSubmission: (id: string) => `${base}/${id}/manual-bid-submission`,
    createCba: `${base}/create/create-cba`,
    items: `${base}/create/items`,
  };
};

// Bid analysis (CBA) screens, shared the same way. They are client screens, so the menu is read from the
// address bar when a link is built.
export const CBA_PROCUREMENT_BASE = "/dashboard/procurement/competitive-bid-analysis";
export const CBA_ADMIN_BASE = "/dashboard/admin/solicitation-management/cba";
const inAdmin = () => typeof window !== "undefined" && window.location.pathname.startsWith("/dashboard/admin");
export const cbaBase = () => (inAdmin() ? CBA_ADMIN_BASE : CBA_PROCUREMENT_BASE);
export const cbaRoute = (procurementPath: string) =>
  inAdmin() ? procurementPath.replace(CBA_PROCUREMENT_BASE, CBA_ADMIN_BASE) : procurementPath;

// Supplier due diligence is recorded by whoever buys: Admin's copy of the form keeps Admin officers in their menu.
export const ddBase = () =>
  inAdmin() ? "/dashboard/admin/solicitation-management/due-diligence" : "/dashboard/procurement/compliance/due-diligence";

// Service orders: Admin's own menu item, shared screens.
export const soBase = () => (inAdmin() ? "/dashboard/admin/service-orders" : "/dashboard/procurement/service-orders");
