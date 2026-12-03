import { z } from "zod";
import { Permission } from "./permission";

export const CreateUserSchema = z.object({
  first_name: z.string().min(1, "Please enter first name"),
  last_name: z.string().min(1, "Please enter last name"),
  email: z.string().min(1, "Please enter an email").email("Email is not valid"),
  last_login: z.string().datetime().optional(),
  mobile_number: z.string().min(1, "Please enter a mobile number"),
  gender: z.enum(["MALE", "FEMALE", "Other"]),
  // password: z.string().min(1, "Please enter a password").optional(),
  location: z.string().min(1, "Please select location"),
  state: z.string().min(1, "Please enter state").optional(),
  address: z.string().min(1, "Please enter address").optional(),
  department: z.string().min(1, "Please select a department"),
  position: z.string().min(1, "Please select position"),
  user_type: z.string().min(1, "Please select user type").optional(),
  roles: z.array(z.string().min(1, "Please select user roles")).optional(),

  // confirm_password: z.string().min(1, "Please enter a password").optional(),
});
// .refine((data) => data.password === data.confirm_password, {
//   message: "Passwords don't match",
//   path: ["confirm_password"],
// });

export type TCreateUserFormValues = z.infer<typeof CreateUserSchema>;

export const UpdateUserSchema = z.object({
  first_name: z.string().min(1, "Please enter a first name"),
  last_name: z.string().min(1, "Please enter a last name"),
  email: z.string().email().min(1, "Please enter an email"),
  mobile_number: z.string().optional(),
  gender: z.string().optional(),
  location: z.string().optional(),
  department: z.string().optional(),
  position: z.string().optional(),
  designation: z.string().optional(), // Same as position
  user_type: z.string().optional(),
  roles: z.array(z.string().min(1, "Please select user roles")).optional(),
  is_active: z.boolean().optional(),

  // Bank Account Details (optional - for adhoc staff, consultants, etc.)
  bank_name: z.string().optional(),
  branch_name: z.string().optional(),
  account_name: z.string().optional(),
  account_number: z.string().optional(),
  sort_code: z.string().optional(),

  // Additional financial fields
  proposed_salary: z.string().optional(),
  payment_frequency: z.string().optional(),
}).superRefine((data, ctx) => {
  // AHNi staff need an office, department and position to work: they decide what
  // records they see, which menus they get, and their roles and approval limits.
  if ((data.user_type ?? "AHNI_STAFF") !== "AHNI_STAFF") return;
  const essentials = [
    ["location", "Please select an office"],
    ["department", "Please select a department"],
    ["position", "Please select a position"],
  ] as const;
  for (const [field, message] of essentials) {
    if (!data[field]) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message });
  }
});

export type TUpdateUserFormValues = z.infer<typeof UpdateUserSchema>;

interface Role {
  id: string;
  name: string;
}

export interface IUser {
  id: string;
  employee_id?: string | null;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  last_login: string;
  roles: Role[];
  permissions: Permission[];
  mobile_number: string;
  gender: "MALE" | "FEMALE" | "Other";
  assigned_modules: string[];
  designation: string;
  fullName: string;
  action: string;
  // Updated to match backend response structure - these are objects, not strings
  department?: {
    id: string;
    name: string;
  };
  position?: {
    id: string;
    name: string;
  };
  location?: {
    id: string;
    name: string;
  };
  actions: string;
  is_active: boolean;
  profile_picture: string;
  user_type: string;
  state: string;
  address: string;
  is_superuser?: boolean;
  is_staff?: boolean;
}
