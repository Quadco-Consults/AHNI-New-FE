import { z } from "zod";
import { TBeneficiaryData } from "definitions/modules/project/beneficiaries";
import { TFundingSourceData } from "definitions/modules/project/funding-source";
import { TPartnerData } from "definitions/modules/project/partners";
import { IUser } from "@/features/auth/types/user";
// import { IGrantSingleData } from "@/features/contracts-grants/types/grants";

// Target Definition Schema
export const ProjectTargetDefinitionSchema = z.object({
  id: z.string().optional(),
  indicator_code: z.string().optional(), // Made optional for editing
  indicator_name: z.string().optional(), // Made optional for editing
  tracking_mode: z.enum(['SIMPLE', 'QUARTERLY']).optional(), // Made optional for editing
  fiscal_year: z.string().optional(), // Made optional for editing
  annual_target: z.number().min(0, "Annual target must be non-negative").optional(), // Made optional
  q1_target: z.number().optional(),
  q2_target: z.number().optional(),
  q3_target: z.number().optional(),
  q4_target: z.number().optional(),
  target_notes: z.string().optional(),
  // API returns these additional fields
  target_value: z.number().optional(), // Backend field name
  comments: z.string().optional(), // Backend field name
  achievements: z.array(z.any()).optional(), // Achievement records from backend
});

// Export the target definition type for use in components
export type ProjectTargetDefinition = z.infer<typeof ProjectTargetDefinitionSchema>;

export const ProjectSchema = z.object({
  title: z.string().min(1, "Please enter title"),
  project_id: z.string().min(1, "Please enter project id"),
  location: z.array(z.string().min(1)).min(1, "Please select project location"),
  intervention_areas: z.array(z.string()).optional(), // Changed from singular to plural array
  goal: z.string().min(1, "Please enter goal"),
  narrative: z.string().min(1, "Please enter narrative"),
  budget: z.string().min(1, "Please enter budget"),
  project_managers: z
    .array(z.string())
    .nonempty("Please select project managers"),
  funding_sources: z
    .array(z.string())
    .nonempty("Please select funding sources"),
  currency: z.string().min(1, "Please select currency"),
  beneficiaries: z.array(z.any()).nonempty("Please select target population"),
  expected_results: z.string().min(1, "Please enter expected results"),
  start_date: z.string().min(1, "Please select start date"),
  end_date: z.string().min(1, "Please select end date"),
  achievement_against_target: z.string().optional(), // Added missing field
  // Optional fields that shouldn't block form submission
  budget_performance: z.string().optional(),
  targets: z.array(ProjectTargetDefinitionSchema).optional(),
  // NEW: AHNi's role fields
  ahni_role: z.enum(['PRIME_RECIPIENT', 'SUBRECIPIENT']).optional().default('PRIME_RECIPIENT'),
  prime_recipient_organization: z.string().optional(),
  // the award as the donor gave it (obligations are capped at it) and the project's charge code (FCO);
  // with no FCO chosen the system creates FCO-<project ID>
  award_amount: z.string().optional(),
  fco_number: z.string().optional(),
});

export type TProjectFormValues = z.infer<typeof ProjectSchema>;

export interface IProjectSingleData {
  id: string;
  location: { name: string; id: number }[];
  intervention_areas: { code: string; id: string; name: string }[]; // Changed from singular to plural array
  project_managers: IUser[];
  beneficiaries: TBeneficiaryData[];
  funding_sources: TFundingSourceData[];
  objectives: {
    objective: string;
    sub_objectives: string[];
  }[];
  partners: TPartnerData[];
  consortium_partners?: TPartnerData[]; // Alias for partners
  documents: [];
  // grant: IGrantSingleData;
  created_datetime: string;
  updated_datetime: string;
  created_by: string | null; // Added missing field
  updated_by: string | null; // Added missing field
  project_id: string;
  title: string;
  goal: string;
  narrative: string;
  expected_results: string;
  achievement_against_target: string;
  budget_performance: string;
  start_date: string;
  end_date: string;
  budget: number;
  currency: string;
  status: string;
  total_obligation_amount: string;
  targets?: ProjectTargetDefinition[]; // Targets defined during project creation
  // NEW: AHNi's role fields
  ahni_role?: 'PRIME_RECIPIENT' | 'SUBRECIPIENT';
  prime_recipient_organization?: string | null;
  award_refrence_number?: string | null;
  award_amount?: string | number | null;
  unique_code_identifier?: string | null;
  // Calculated fields from backend
  achievement_against_target_calculated?: {
    achievement_percentage: number;
  };
  budget_performance_calculated?: {
    budget_performance_percentage: number;
  };
  // Optional fields for component compatibility
  name?: string;
  description?: string;
}

export interface ProjectsData {
  count: number;
  next: string;
  number_of_pages: number;
  previous: string;
  results: IProjectSingleData[];
}
