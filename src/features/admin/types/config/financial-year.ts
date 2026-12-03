import { z } from "zod";

export const FinancialYearSchema = z.object({
    // AHNi's financial year runs October - September: 2025/2026 = FY26 (the server also accepts FY26 or 2026)
    year: z
        .string()
        .trim()
        .min(1, "Year is required")
        .refine(
            (v) => {
                const m = v.match(/^(\d{4})\s*[/-]\s*(\d{4})$/);
                return m ? Number(m[2]) === Number(m[1]) + 1 : /^(\d{4}|FY\s*\d{2})$/i.test(v);
            },
            "Enter two consecutive years, e.g. 2025/2026 (October 2025 - September 2026)"
        ),
    is_current: z.boolean().optional(),
});

export type TFinancialYearFormValues = z.infer<typeof FinancialYearSchema>;

export interface TFinancialYearData {
    id: string;
    created_at: string;
    updated_at: string;
    year: string; // e.g., "2025/2026"
    label?: string; // e.g., "FY26"
    start_date?: string; // 1 October
    end_date?: string; // 30 September
    is_current: boolean;
    // Legacy fields for backward compatibility
    created_datetime?: string;
    updated_datetime?: string;
    dyanmic_order?: string;
    current?: string;
}
