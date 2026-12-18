/**
 * Interview panel score sheets (AHNi-branded PDF) for consultant (C&G) and ad hoc (Programs / HR) interviews:
 * a panel summary, then one page per interviewer with their rating and comment per criterion, total,
 * recommendation and a signature line. Same layout as the HR recruitment score sheets
 * (features/hr/utils/interviewScoreSheet.ts). Only submitted scores are included (the server leaves drafts out).
 */
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { addRecommendationChecklist, recommendationText } from "@/utils/interviewRecommendation";
import { AhniPdf, fileSafe } from "@/utils/ahniPdf";

export type PanelKind = "consultancy" | "adhoc";

type Rating = { criterion: string; rating: number | null; max: number; comment: string };
type InterviewerSheet = {
  name: string;
  email: string;
  status: string;
  submitted_at: string | null;
  total: number | null;
  max_total: number;
  percentage: number | null;
  comment: string;
  ratings: Rating[];
  preferred?: boolean;
  recommendation?: string;
  recommendation_choice?: string;
  follow_up_with?: string;
  refer_to_position?: string;
};
type Interview = {
  id: string;
  date: string | null;
  type: string;
  location: string;
  status: string;
  average_percentage: number | null;
  interviewers: InterviewerSheet[];
  pending: string[];
};
export type PanelScoreSheet = {
  kind: string;
  candidate: { name: string; email: string; position: string; advert: string };
  interviews: Interview[];
};

const ENDPOINT: Record<PanelKind, (id: string) => string> = {
  consultancy: (id) => `contract-grants/consultancy/applicants/${id}/score-sheet/`,
  adhoc: (id) => `programs/adhoc/applicants/${id}/score-sheet/`,
};

const fmt = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
const pct = (v: number | null | undefined) => (v == null ? "—" : `${v}%`);

export async function fetchPanelScoreSheet(kind: PanelKind, applicantId: string): Promise<PanelScoreSheet> {
  const res = await AxiosWithToken.get(ENDPOINT[kind](applicantId));
  const data = res.data?.data ?? res.data;
  if (!data?.interviews) throw new Error("No interview found for this candidate.");
  return data;
}

function interviewerPage(pdf: AhniPdf, s: PanelScoreSheet, iv: Interview, i: InterviewerSheet) {
  pdf.heading("Candidate & interview");
  pdf.details(
    [
      ["Candidate", s.candidate.name],
      ["Position", s.candidate.position || s.candidate.advert],
      ["Interview type", iv.type],
      ["Interview date", fmt(iv.date)],
    ],
    2
  );
  pdf.heading("Interviewer");
  pdf.details(
    [
      ["Interviewer", `${i.name || "Interviewer"}${i.preferred ? " (preferred)" : ""}`],
      ["Submitted", fmt(i.submitted_at) || "Yes"],
      ["Total", i.total == null ? "—" : `${i.total} / ${i.max_total}`],
      ["Score", pct(i.percentage)],
    ],
    2
  );
  pdf.heading(`Ratings (1 – ${i.ratings[0]?.max ?? 5})`);
  const withComments = i.ratings.some((r) => r.comment);
  pdf.table(
    withComments ? ["Criterion", "Rating", "Comment"] : ["Criterion", "Rating"],
    i.ratings.map((r) => {
      const row = [r.criterion, r.rating == null ? "—" : `${r.rating}/${r.max}`];
      return withComments ? [...row, r.comment || "—"] : row;
    }),
    withComments ? { 0: { cellWidth: 48, fontStyle: "bold" }, 1: { cellWidth: 20 } } : { 0: { fontStyle: "bold" }, 1: { cellWidth: 30 } }
  );
  addRecommendationChecklist(pdf, i as any);
  const remarks = [i.comment, i.recommendation].filter(Boolean).join("\n");
  if (remarks) pdf.note("Comments", remarks);
  pdf.signatures(["Interviewer", "Witness / HR"]);
}

function summaryPage(pdf: AhniPdf, s: PanelScoreSheet) {
  pdf.heading("Candidate");
  pdf.details([
    ["Candidate", s.candidate.name],
    ["Email", s.candidate.email],
    ["Position", s.candidate.position || s.candidate.advert],
    ["Advert", s.candidate.advert],
  ]);
  s.interviews.forEach((iv, n) => {
    pdf.heading(s.interviews.length > 1 ? `Interview ${n + 1}: panel summary` : "Panel summary");
    pdf.details([
      ["Interview type", iv.type],
      ["Interview date", fmt(iv.date)],
      ["Panel average", pct(iv.average_percentage)],
      ["Submitted", `${iv.interviewers.length} of ${iv.interviewers.length + iv.pending.length}`],
    ]);
    if (iv.interviewers.length) {
      const hasRec = true;
      pdf.table(
        hasRec ? ["Interviewer", "Submitted", "Total", "Score", "Recommendation"] : ["Interviewer", "Submitted", "Total", "Score"],
        iv.interviewers.map((i) => {
          const row = [
            `${i.name || "Interviewer"}${i.preferred ? " (preferred)" : ""}`,
            fmt(i.submitted_at) || "Yes",
            i.total == null ? "—" : `${i.total} / ${i.max_total}`,
            pct(i.percentage),
          ];
          return hasRec ? [...row, recommendationText(i as any) || i.recommendation || "—"] : row;
        }),
        { 0: { cellWidth: 45 } }
      );
    }
    if (iv.pending.length) pdf.note("Not yet submitted", iv.pending.join(", "));
  });
}

/** One interviewer's sheet. */
export async function downloadInterviewerSheet(kind: PanelKind, applicantId: string, interviewerName: string) {
  const s = await fetchPanelScoreSheet(kind, applicantId);
  for (const iv of s.interviews) {
    const i = iv.interviewers.find((x) => x.name === interviewerName);
    if (i) {
      const pdf = await AhniPdf.create({ title: "Interview Score Sheet", ref: `ISS/${iv.id.slice(0, 8).toUpperCase()}` });
      interviewerPage(pdf, s, iv, i);
      pdf.save(`Interview_Score_Sheet_${fileSafe(s.candidate.name)}_${fileSafe(i.name || "Interviewer")}.pdf`);
      return;
    }
  }
  throw new Error("That interviewer has not submitted scores yet.");
}

/** Every interviewer's sheet, one per page, after a panel summary. */
export async function downloadPanelScoreSheets(kind: PanelKind, applicantId: string) {
  const s = await fetchPanelScoreSheet(kind, applicantId);
  const sheets = s.interviews.flatMap((iv) => iv.interviewers.map((i) => ({ iv, i })));
  if (!sheets.length) throw new Error("No interviewer has submitted scores for this candidate yet.");
  const pdf = await AhniPdf.create({ title: "Interview Score Sheets", ref: `ISS/${s.interviews[0].id.slice(0, 8).toUpperCase()}` });
  summaryPage(pdf, s);
  sheets.forEach(({ iv, i }) => {
    pdf.newPage();
    interviewerPage(pdf, s, iv, i);
  });
  pdf.save(`Interview_Score_Sheets_${fileSafe(s.candidate.name)}.pdf`);
}
