/** Shared bits for the LMS-style test builder. */

export type BuilderQuestionType = "MULTIPLE_CHOICE" | "TRUE_FALSE" | "SHORT_ANSWER" | "ESSAY";

export interface BuilderOption {
  key: string;
  text: string;
}

export interface BuilderQuestion {
  id: string;
  question_text: string;
  question_type: BuilderQuestionType;
  category?: string;
  options?: BuilderOption[] | null;
  correct_answer?: string | null;
  marks: number;
  tags?: string[];
}

/** One question on the test (the test's link row: id, order, section). */
export interface BuilderItem {
  id: string;
  order: number;
  section: string;
  question: string;
  question_detail: BuilderQuestion;
}

export const TYPE_LABELS: Record<BuilderQuestionType, string> = {
  MULTIPLE_CHOICE: "Multiple choice",
  TRUE_FALSE: "True / False",
  SHORT_ANSWER: "Short answer (subjective)",
  ESSAY: "Essay",
};

export const TYPE_HINTS: Record<BuilderQuestionType, string> = {
  MULTIPLE_CHOICE: "Marked automatically",
  TRUE_FALSE: "Marked automatically",
  SHORT_ANSWER: "Marked by HR",
  ESSAY: "Marked by HR",
};

export const isAutoMarked = (t: string) => t === "MULTIPLE_CHOICE" || t === "TRUE_FALSE";

export const NO_SECTION = "";

/** Sections in the order they first appear, each with its questions in order. */
export function groupBySection(items: BuilderItem[]) {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  const groups: { section: string; items: BuilderItem[] }[] = [];
  for (const item of sorted) {
    const name = item.section || NO_SECTION;
    let g = groups.find((x) => x.section === name);
    if (!g) {
      g = { section: name, items: [] };
      groups.push(g);
    }
    g.items.push(item);
  }
  return groups;
}

/** Flatten groups back into the order payload the API expects. */
export const flattenGroups = (groups: { section: string; items: BuilderItem[] }[]) =>
  groups.flatMap((g) => g.items.map((i) => ({ id: i.id, section: g.section })));

export const sectionMarks = (items: BuilderItem[]) =>
  items.reduce((sum, i) => sum + (Number(i.question_detail?.marks) || 0), 0);

/** Find the first array of results in a (possibly double-wrapped, paginated) API body. */
export function findResults(body: any): any[] {
  let cur = body;
  for (let i = 0; i < 4 && cur; i++) {
    if (Array.isArray(cur)) return cur;
    if (Array.isArray(cur.results)) return cur.results;
    cur = cur.data;
  }
  return [];
}

export const TEMPLATE_CSV =
  [
    "section,question_text,question_type,option_a,option_b,option_c,option_d,correct_answer,marks",
    'Section A - Objective,"Which city is the Federal Capital Territory of Nigeria?",Multiple Choice,Lagos,Abuja,Kano,Ibadan,B,2',
    ',"Antiretroviral therapy cures HIV.",True/False,,,,,False,1',
    'Section B - Subjective,"Explain the difference between monitoring and evaluation.",Short Answer,,,,,,5',
    'Section C - Essay,"Describe a project you managed, the challenges you faced and how you resolved them.",Essay,,,,,,20',
  ].join("\n") + "\n";

export function downloadTemplate() {
  const blob = new Blob([TEMPLATE_CSV], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "AHNi_aptitude_test_template.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** The builder opens from an advert's Aptitude Tests tab, or from the Question Bank (tests hub). */
export const HUB_PATH = "/dashboard/hr/question-bank";
export const hubBuilderPath = (testId: string) => `${HUB_PATH}/tests/${testId}`;
export const advertBuilderPath = (advertId: string, testId: string) =>
  `/dashboard/hr/advertisement/${advertId}/tests/${testId}`;
