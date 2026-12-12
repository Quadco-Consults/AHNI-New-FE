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
