import { z } from "zod";

export const BudgetLineSchema = z.object({
    name: z.string().min(1, "Field Required"),
    description: z.string().optional(),
    code: z.string().min(1, "Field Required"),
    // the budget line is the parent: the modules and intervention areas it funds
    modules: z.array(z.string()).optional(),
    intervention_areas: z.array(z.string()).optional(),
});

export type TBudgetLineFormValues = z.infer<typeof BudgetLineSchema>;

export interface TBudgetLineData {
    id: string;
    created_datetime: string;
    updated_datetime: string;
    name: string;
    description: string;
    code: string;
    modules?: string[];
    intervention_areas?: string[];
}
