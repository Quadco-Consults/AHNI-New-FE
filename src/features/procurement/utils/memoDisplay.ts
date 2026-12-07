// One place for what an activity memo prints (letter, expense sheet, PR view), so every screen
// shows the same budget line / module / cost grouping / location / period.

type Ref = Record<string, any> | null | undefined;

// Finance refs come as {module_name, module_code}; modules/intervention areas as {name, code}.
const label = (x: Ref) => (x ? x.module_name || x.name || x.module_code || x.code || x.description || "" : "");
const join = (xs: any) => (Array.isArray(xs) ? xs.map(label).filter(Boolean).join(", ") : "");
// "916 – Program Management": the code the memo is charged to, with its name. A code that is just
// the name in capitals (HIV_PREVENTION_AND_TESTING) adds nothing, so only the name shows then.
const squash = (v: string) => v.replace(/[^a-z0-9]/gi, "").toLowerCase();
const codeName = (x: Ref) => {
  if (!x) return "";
  const code = String(x.module_code || x.code || "").trim();
  const name = String(x.module_name || x.name || "").trim();
  if (!code) return name;
  if (!name) return code;
  if (squash(code) === squash(name)) return name;
  return `${code} – ${name}`;
};
const joinCodes = (xs: any) => (Array.isArray(xs) ? xs.map(codeName).filter(Boolean).join(", ") : "");
export function memoDisplay(memo: any) {
  const a = memo?.activity_details || {};
  // a field the memo does not have is left blank (documents showed "N/A" everywhere)
  const or = (v: string, fallback = "") => v || fallback;
  return {
    activity: a.activity_number ? `${a.activity_number} - ${a.activity || ""}`.trim() : a.activity || memo?.subject || "",
    project: a.project?.title || "",
    location: or(memo?.location || a.location),
    period: or(a.period),
    fco: or(joinCodes(memo?.fconumber_details) || a.fco?.code || ""),
    budgetLine: or(joinCodes(memo?.budget_line_details)),
    budgetLineCode: or(joinCodes(memo?.budget_line_details)),
    module: or(join(memo?.modules_details)),
    intervention: or(join(memo?.intervention_areas_details)),
    costCategory: or(join(memo?.cost_categories_details)),
    costGrouping: or(joinCodes(memo?.cost_grouping_details)),
    costInput: or(joinCodes(memo?.cost_inputs_details)),
    fundingSource: or(join(memo?.funding_sources_details)),
  };
}

// A memo line's name: the catalog item for a procurement item, else the cost sheet line it came from.
export const expenseName = (exp: any) =>
  exp?.item_detail?.name || (typeof exp?.item === "object" ? exp?.item?.name : "") || exp?.description || "N/A";

// Procurement items are bought (go on the PR); activity items are done/paid directly.
export const expenseKind = (exp: any) => (exp?.is_procurement === false ? "Activity item" : "Procurement item");

// How a line's quantity multiplies out, so the printed total adds up: service/activity lines are
// persons x duration (x facilities), goods are just the quantity.
export const expenseQuantity = (exp: any) => {
  const q = Number(exp?.quantity ?? exp?.num_of_persons) || 0;
  if (!exp?.is_service) return `${q}`;
  const d = Number(exp?.duration ?? exp?.num_of_months) || 1;
  const unit = exp?.duration_unit || "month";
  const f = Number(exp?.num_of_facility ?? exp?.num_of_facilities) || 1;
  return `${q} × ${d} ${unit}${d === 1 ? "" : "s"}${f > 1 ? ` × ${f} facilities` : ""}`;
};

// "Name (Position, AHNi)" using the person's own position from the API, the same way on every line
// of a memo (To, CC, Through, From), so one person never shows two different titles.
export const personLabel = (u: any, fallback = "N/A") => {
  if (!u) return fallback;
  const name =
    (u.name && u.name !== "N/A" ? u.name : "") ||
    [u.first_name, u.last_name].filter(Boolean).join(" ") ||
    u.email ||
    fallback;
  const raw = typeof u.position === "object" ? u.position?.name : u.position || u.designation;
  const position = raw && raw !== "N/A" ? raw : "";
  return position ? `${name} (${position}, AHNi)` : `${name} (AHNi)`;
};

// "Eight Million, Five Hundred and Seven Thousand, Four Hundred and Fifty-Three Naira", as the memo
// states the amount it asks for.
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven",
  "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const below1000 = (n: number): string => {
  const h = Math.floor(n / 100), r = n % 100;
  const rest = r < 20 ? ONES[r] : TENS[Math.floor(r / 10)] + (r % 10 ? `-${ONES[r % 10]}` : "");
  return [h ? `${ONES[h]} Hundred` : "", rest].filter(Boolean).join(" and ");
};
export const amountInWords = (value: any) => {
  const amount = Math.round((Number(value) || 0) * 100) / 100;
  let naira = Math.floor(amount);
  const kobo = Math.round((amount - naira) * 100);
  if (!naira && !kobo) return "Zero Naira";
  const parts: string[] = [];
  for (const [size, word] of [[1e12, "Trillion"], [1e9, "Billion"], [1e6, "Million"], [1e3, "Thousand"], [1, ""]] as [number, string][]) {
    const chunk = Math.floor(naira / size);
    if (chunk) {
      parts.push(`${below1000(chunk)}${word ? ` ${word}` : ""}`);
      naira %= size;
    }
  }
  return `${parts.join(", ")} Naira${kobo ? ` and ${below1000(kobo)} Kobo` : ""}`;
};

// A memo/PR line split the way the expense sheet prints it: Quantity, # of days, # of Facility,
// # Frequency (goods lines are just a quantity).
export const expenseFactors = (exp: any) => {
  const quantity = Number(exp?.quantity ?? exp?.num_of_persons) || 0;
  if (!exp?.is_service) return { quantity, days: "1", facility: 1, frequency: 1 };
  const d = Number(exp?.duration ?? exp?.num_of_months) || 1;
  const unit = exp?.duration_unit || "day";
  return {
    quantity,
    days: unit === "day" ? `${d}` : `${d} ${unit}${d === 1 ? "" : "s"}`,
    facility: Number(exp?.num_of_facility ?? exp?.num_of_facilities) || 1,
    frequency: Number(exp?.frequency) || 1,
  };
};

// One rule for a line's unit of measure, on the memo and on the purchase request: the line's own
// UOM, else the item's, else "Person" for a service and "Unit" for goods.
export const uomOf = (line: any): string => {
  const name = (u: any) => (u && typeof u === "object" ? u.name || u.code || "" : u || "");
  return (
    name(line?.uom) ||
    name(line?.item_detail?.uom) ||
    name(line?.unit) ||
    (line?.is_service ? "Person" : "Unit")
  );
};
