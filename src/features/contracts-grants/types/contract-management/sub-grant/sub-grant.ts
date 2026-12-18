import { z } from "zod";
import { IGrantSingleData } from "../../grants";
import { TPartnerData } from "definitions/modules/project/partners";
import { IUser } from "definitions/auth/user";
import { TLocationData } from "definitions/modules/config/location";
import { IProjectSingleData } from "@/features/projects/types/project";

export const SubGrantSchema = z.object({
    project: z.string().min(1, "Please select project"),
    title: z.string().min(1, "Please enter title"),
    award_type: z.string().min(1, "Please select award type"),
    amount_usd: z.union([
        z.string().min(1, "Please enter amount in USD"),
        z.number().positive("Amount must be positive")
    ]).transform((val) => String(val)),
    // worked out by the server from AHNi's exchange rate when left blank
    amount_ngn: z.union([z.string(), z.number()]).optional().transform((val) => (val === undefined || val === "" ? undefined : String(val))),
    duration: z.string().min(1, "Please select duration"),
    start_date: z.string().optional(),
    end_date: z.string().optional(),
    submission_start_date: z.string().min(1, "Please select advert start date"),
    submission_end_date: z.string().min(1, "Please select advert end date"),
    sub_grant_administrator: z.string().min(1, "Please select grant administrator"),
    technical_staff: z.string().optional(),
    business_unit: z.string().optional(),
    locations: z.array(z.string()).nonempty("Please select at least one location"),
});

export type TSubGrantFormData = z.infer<typeof SubGrantSchema>;

export interface ISubGrantPaginatedData {
    id: string;
    grant_ref_no: string;
    project: string | IProjectSingleData;
    sub_grant_administrator: string;
    technical_staff: string;
    evaluation_applicants: string[];
    created_datetime: string;
    updated_datetime: string;
    title: string;
    award_type: string;
    business_unit: string | { id: string; name: string; [key: string]: any };
    amount_usd: string;
    amount_ngn: string;
    start_date: string;
    end_date: string;
    submission_start_date: string;
    submission_end_date: string;
    tender_type: string;
    assessment_date: string;
    status: string;
    created_by: string | null;
    updated_by: string | null;
    grant: string;
    locations: TLocationData[] | string[];
}

export interface ISubGrantSingleData {
    id: string;
    grant: IGrantSingleData;
    project?: any;
    partners: TPartnerData[];
    sub_grant_administrator: IUser;
    technical_staff: IUser;
    evaluation_applicants: IUser[];
    created_datetime: string;
    updated_datetime: string;
    title: string;
    award_type: string;
    business_unit: string;
    amount_usd: string;
    amount_ngn: string;
    start_date: string;
    end_date: string;
    submission_start_date: string;
    submission_end_date: string;
    tender_type: string;
    assessment_date: string;
    status: string;
    created_by: string | null;
    updated_by: string | null;
    locations: TLocationData[];
    modifications?: any[];
    total_expenditure_amount?: string | number;
    total_obligation_amount?: string | number;
    current_month_obligation_amount?: string | number;
    remaining_award_amount?: string | number;
}

export const SubGrantSubmissionSchema = z.object({
    // a new organisation is added to the partners when it is not one already
    partner: z.string().optional(),
    organisation_name: z.string().min(1, "Please enter organization name"),
    principal_one_name: z.string().min(1, "Please enter 1st principal name"),
    principal_one_designaation: z
        .string()
        .min(1, "Please enter principal one designation"),
    principal_two_name: z.string().optional(),
    principal_two_designation: z.string().optional(),
    address: z.string().min(1, "Please enter address"),
    phone_number: z.union([
        z.string().min(1, "Please enter phone number"),
        z.number()
    ]).transform((val) => String(val)),
    fax: z.union([z.string(), z.number()]).optional().transform((val) => (val === undefined ? "" : String(val))),
    email: z
        .string()
        .min(1, "Please enter email")
        .email("Please enter a valid email"),
    web_address: z
        .string()
        .optional()
        .transform((val) => val || "")
        .transform((val) => {
            // Auto-fix common URL mistakes
            if (val && !val.match(/^https?:\/\//i)) {
                // If it starts with http// or https// (missing colon), fix it
                if (val.match(/^https?\/\//i)) {
                    return val.replace(/^(https?)\/\//i, '$1://');
                }
                // If no protocol at all, add https://
                return `https://${val}`;
            }
            return val;
        })
        .refine((val) => {
            if (!val) return true; // optional
            try {
                new URL(val);
                return true;
            } catch {
                return false;
            }
        }, "Please enter a valid web address"),
    duns_number: z.union([z.string(), z.number()]).optional().transform((val) => (val === undefined ? "" : String(val))),
    has_conflict_of_interest: z.string().min(1, "Please select an option"),
    organisation_type: z.enum(["FOR_PROFIT", "NON_PROFIT", "GOVERNMENT", "UNIVERSITY", "OTHER"], {
        required_error: "Please select organization type",
        invalid_type_error: "Please select a valid organization type",
    }),
});

export type TSubGrantSubmissionFormData = z.infer<
    typeof SubGrantSubmissionSchema
>;

export interface ISubGrantSubmissionPaginatedData {
    id: string;
    /** True when the organisation applied on the partner portal */
    submitted_via_portal?: boolean;
    partner: string;
    sub_grant: string | ISubGrantPaginatedData;
    sub_grant_id: string;
    created_datetime: string;
    updated_datetime: string;
    organisation_name: string;
    organisation_type: string;
    principal_one_name: string;
    principal_one_designaation: string;
    principal_two_name: string;
    principal_two_designation: string;
    address: string;
    phone_number: string;
    fax: string;
    email: string;
    web_address: string;
    duns_number: string;
    has_conflict_of_interest: boolean;
    created_by: string;
    updated_by: string | null;
    status?: string;
    is_shortlisted?: boolean;
    has_assessment?: boolean;
    assessment_score?: number;
}

export interface ISubGrantSubmissionSingleData {
    id: string;
    partner: TPartnerData;
    sub_grant: ISubGrantSingleData;
    documents: [];
    created_datetime: string;
    updated_datetime: string;
    organisation_name: string;
    organisation_type: string;
    principal_one_name: string;
    principal_one_designaation: string;
    principal_two_name: string;
    principal_two_designation: string;
    address: string;
    phone_number: string;
    fax: string;
    email: string;
    web_address: string;
    duns_number: string;
    has_conflict_of_interest: boolean;
    created_by: string;
    updated_by: string | null;
}
