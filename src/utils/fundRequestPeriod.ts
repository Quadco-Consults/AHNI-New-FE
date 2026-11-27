const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const monthIndex = (month?: string | number | null) => {
  if (month === undefined || month === null || month === "") return -1;
  const text = String(month).trim().split("-").pop() || "";
  if (/^\d+$/.test(text)) {
    const n = parseInt(text, 10);
    return n >= 1 && n <= 12 ? n - 1 : -1;
  }
  return MONTHS.findIndex((m) => m.toLowerCase() === text.slice(0, 3).toLowerCase());
};

// "Nov 2026" for one month, "Nov–Jan 2026" for a quarter; falls back to the raw month.
export const formatFundRequestPeriod = (
  month?: string | number | null,
  periodMonths?: string | number | null,
  year?: string | number | null
) => {
  const start = monthIndex(month);
  if (start < 0) return month ? String(month) : "";
  const count = Number(periodMonths) === 3 ? 3 : 1;
  const first = MONTHS[start];
  const last = MONTHS[(start + count - 1) % 12];
  const label = count === 1 ? first : `${first}–${last}`;
  return year ? `${label} ${year}` : label;
};
