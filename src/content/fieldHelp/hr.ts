/**
 * ⓘ field help — HR (all /dashboard/hr pages).
 *
 * Keys are the react-hook-form field `name` used by FormInput / FormSelect / FormTextArea /
 * FormRadio / FormCombobox / FormMultiSelect / FormCheckBox. Array fields use `*` for the index
 * (e.g. `items.*.quantity`). Only add a key if the name means the same thing in every form of
 * this module; otherwise pass an explicit `info` prop in that form instead.
 *
 * Content rules: say what to enter and the rule the system applies (from validation/options).
 * Never invent policy (limits, thresholds) — mark anything needing policy sign-off with
 * // TODO(policy).
 */

import type { FieldHelp } from '@/components/ui/info-tip';

export const hrHelp: Record<string, FieldHelp> = {
  // ----- Employee record / onboarding: basic information -----
  date_of_hire: {
    text: 'The employee’s first official working day with AHNI.',
  },
  designation: {
    text: 'The job position the employee is hired into. Options come from the organisation’s positions list.',
  },
  // TODO(policy): confirm what Internal / External / Both means for an employee record.
  employment_type: {
    text: 'How this employee is classified for recruitment and reporting.',
    rules: ['Internal', 'External', 'Both'],
  },
  phone_number: {
    text: 'Main mobile number we can reach the person on, including the network prefix.',
    example: '0803 123 4567 or +234 803 123 4567',
  },
  require_email_access: {
    text: 'Tick if this employee needs an organisational email account set up.',
  },
  serial_id_code: {
    text: 'The employee’s staff ID number. It is shown as the Employee ID on leave records and compensation lists.',
    example: 'AHNI-1a2b3c4d',
  },
  // TODO(policy): confirm which number AHNI records as "SS #" (e.g. social security / NSITF number).
  ss_number: {
    text: 'The employee’s social security number.',
    rules: ['Required'],
  },

  // ----- Onboarding: emergency contact & beneficiaries -----
  home_phone: {
    text: 'A second number for this contact — a landline or another mobile.',
    rules: ['Both Home Phone and Mobile/Other are required.'],
    example: '0809 765 4321',
  },
  percentage_of_benefit: {
    text: 'The share of the benefit this primary beneficiary should receive, as a percentage.',
    example: '50 (for 50%)',
  },
  relationship: {
    text: 'How this person is related to the employee.',
    example: 'Spouse, Brother, Mother',
  },

  // ----- Onboarding: salary account -----
  account_name: {
    text: 'The name on the bank account, exactly as the bank has it.',
  },
  account_number: {
    text: 'The employee’s salary account number. Nigerian bank accounts use the 10-digit NUBAN number.',
    example: '0123456789',
  },
  sort_code: {
    text: 'The bank branch sort code. Ask the bank or check a cheque leaf if you don’t know it.',
  },

  // ----- Onboarding: pension -----
  has_existing_retirement_savings: {
    text: 'Tick if you already have a Retirement Savings Account (RSA) with a PFA, for example from a previous employer.',
  },
  is_match_existing_pfa: {
    text: 'Tick if the PFA details entered above are for that existing RSA. Leave unticked if they are for a new PFA.',
  },
  pfa_name: {
    text: 'The Pension Fund Administrator (PFA) that manages your Retirement Savings Account.',
    example: 'ARM Pensions, Stanbic IBTC Pension Managers',
  },
  pfa_registeration_date: {
    text: 'The date your Retirement Savings Account was opened with the PFA.',
  },
  pfc_account_name: {
    text: 'Account name of the Pension Fund Custodian (PFC) linked to your PFA. Your PFA can provide this.',
  },
  pfc_account_number: {
    text: 'Account number of the Pension Fund Custodian (PFC) linked to your PFA. Your PFA can provide this.',
  },
  rsa_number: {
    text: 'Your Retirement Savings Account PIN, issued by your PFA. It starts with “PEN” followed by 12 digits.',
    example: 'PEN100123456789',
  },

  // ----- Onboarding: qualifications -----
  certificate_name: {
    text: 'The qualification or certificate as written on the document.',
    example: 'BSc Nursing, MPH, Registered Nurse (RN)',
  },
  date_of_qualification: {
    text: 'The date the qualification was awarded, as shown on the certificate.',
  },

  // ----- Onboarding: system authorisation -----
  // TODO(policy): confirm what to enter when no computer was previously granted (the field is required).
  computer_name: {
    text: 'Name of the computer previously assigned to the employee, if any.',
    rules: ['Required by the form'],
  },
  // TODO(policy): confirm what to enter when no mailbox alias was previously approved (the field is required).
  email_alias: {
    text: 'The mailbox alias previously approved for the employee, if any.',
    rules: ['Required by the form'],
  },
  is_training_completed: {
    text: 'Tick once the employee has completed the training required before system access is granted.',
  },
  user_login_name: {
    text: 'The username the employee will sign in with.',
    example: 'c.okafor',
  },

  // ----- Compensation (pay groups, compensation spread) -----
  amount_or_percentage: {
    text: 'Choose Amount for a fixed naira value, or Percentage for a rate. The matching field appears once you choose.',
  },
  // TODO(policy): confirm whether Basic Salary is an annual or a monthly figure. Payroll generation divides it by 12, but Gross Total adds it to the allowances as entered.
  basic: {
    text: 'Basic salary in naira (₦).',
    rules: ['Payroll generation treats this figure as annual and divides it by 12.'],
  },
  compensation_name: {
    text: 'The pay component this compensation rule is for.',
    example: 'Housing, Transport, 13th Month',
  },
  gross_total: {
    text: 'Calculated automatically — you cannot edit it.',
    rules: ['Gross Total = Basic Salary + Total Allowance + 13th Month'],
  },
  miscellaneous: {
    text: 'Any other regular allowance in naira that is not covered by Housing, Transport or Meal.',
  },
  nhis: {
    text: 'Fixed NHIS (health insurance) deduction in naira — an amount, not a percentage.',
    rules: ['Deducted as entered in each payroll run.'],
    example: '5000',
  },
  pay_group: {
    text: 'The position/grade/level combination these amounts apply to. They act as the compensation template for that pay group.',
  },
  pension: {
    text: 'Employee pension deduction as a percentage of gross salary. Enter the number only.',
    rules: ['0–100', 'Payroll: pension = gross salary × rate ÷ 100'],
    example: '8 for 8%',
  },
  tax: {
    text: 'Tax deduction as a percentage of gross salary. Enter the number only.',
    rules: ['0–100', 'Payroll: tax = gross salary × rate ÷ 100'],
    example: '7 for 7%',
  },
  thirteenth_month: {
    text: '13th-month payment in naira, if this employee or pay group receives one. Leave 0 if not.',
    rules: ['Included in Gross Total'],
  },
  total_allowance: {
    text: 'Calculated automatically — you cannot edit it.',
    rules: ['Total Allowance = Housing + Transport + Meal + Miscellaneous'],
  },
  year: {
    text: 'The year the payroll is for.',
    rules: ['Between 2020 and 2030'],
  },

  // ----- Performance & goals -----
  cycle_name: {
    text: 'The kind of appraisal. It sets the review cycle period automatically.',
    rules: [
      'Annual performance review — 12 months',
      'Introductory probation review — 3 months',
      'Promotion probation review — 3 months',
    ],
  },
  'evaluators.*.evaluator': {
    text: 'The person who will rate this employee in this appraisal.',
  },
  'evaluators.*.evaluator_type': {
    text: 'The evaluator’s relationship to the employee being appraised.',
    rules: ['Self Evaluation — the employee rates themselves', 'Supervisor — their line manager', 'Peer — a colleague at a similar level'],
  },
  'narratives.*.weight': {
    text: 'How much this task counts towards the goal, as a percentage.',
    rules: ['More than 0 and no more than 100', 'All task weights must add up to exactly 100% before you can save'],
    example: 'Three tasks: 50 + 30 + 20',
  },

  // ----- Recruitment: interviews & advertisements -----
  application_method: {
    text: 'How candidates should apply.',
    rules: ['Email — send to the Application Email', 'Online Portal — apply through the jobs portal', 'Both — either route'],
  },
  background: {
    text: 'Short context for the advert: why the role exists and what it supports.',
  },
  commencement_date: {
    text: 'When the successful candidate is expected to start. Filled in from the staffing requisition when an advert is created from one.',
  },
  experience_years_min: {
    text: 'Minimum years of relevant work experience. Enter 0 if experience is not required.',
    rules: ['Cannot be negative'],
  },
  interview_type: {
    text: 'Committee — a panel of interviewers. Non Committee — a single interviewer.',
  },
  job_type: {
    text: 'Who the advert is aimed at.',
    rules: ['Internal — current AHNI staff', 'External — candidates from outside AHNI', 'Both — internal and external candidates'],
  },
  salary_range: {
    text: 'Optional. Write the pay exactly as it should appear on the advert.',
    example: 'Competitive, or NGN 500,000 – 800,000 monthly',
  },
  subject_line_format: {
    text: 'Tells email applicants what to put in the subject line so applications can be sorted.',
    example: 'Programme Officer – Kano',
  },

  // ----- Workforce need analysis -----
  wisn_required_staff_count: {
    text: 'How many staff this position needs, based on a WISN (Workload Indicators of Staffing Need) workload calculation. The system compares it with current headcount to show a shortage or surplus.',
    rules: ['Must be a positive number'],
    example: '12',
  },

  // ----- Separation -----
  exit_date: {
    text: 'The employee’s last working day.',
  },
  exit_method: {
    text: 'How the employment is ending.',
    rules: [
      'Voluntary Separation — the employee resigns',
      'End Of Project — the role ends with the project',
      'Dismissal — AHNI ends the employment',
    ],
  },
  // TODO(policy): do not state a required notice period here until confirmed.
  notice_period: {
    text: 'Length of the notice given, in days.',
    example: '30',
  },
  submit_date: {
    text: 'The date the separation was formally submitted, e.g. the date on the resignation letter.',
  },

  // ----- Grievance -----
  document_name: {
    text: 'A short name for the file you attach, so it is easy to identify.',
    example: 'Email thread with supervisor',
  },

  // ----- Travel expense report (TER) -----
  'activities.*.inter_city_taxi_fee': {
    text: 'Road transport between cities for this day, in naira.',
    example: 'Abuja → Lafia bus/taxi fare',
  },
  'activities.*.others': {
    text: 'Any other cost for this day not covered by the fields above, in naira.',
    example: 'Toll fees, local transport within the site',
  },
  'activities.*.registration_fee': {
    text: 'Conference, workshop or training registration fees paid for this day, in naira.',
  },
  'activities.*.visa_free': {
    text: 'Choose Yes if no visa was needed for this trip.',
    example: 'Yes for travel within Nigeria or to ECOWAS countries',
  },
  site_visit_id: {
    text: 'The travel request (site visit) this report is for. Only approved travel requests are listed.',
  },

  // ----- Timesheet (old timesheet management) -----
  date_type: {
    text: 'Single Date — a timesheet for one day. Date Range (Week) — one timesheet for the whole week (defaults to the current week).',
  },

  // ----- Leave (old leave management) -----
  handoverNotes: {
    text: 'What your backup needs to know: ongoing tasks, deadlines, where files are, who to contact.',
    example: 'Weekly report drafted on the shared drive; vendor follow-up due Thursday.',
  },
  leaveType: {
    text: 'The kind of leave you are requesting. Your available balance for the selected type is shown below the field.',
  },

  // ----- Ad hoc staff (requisition, applicants) — field names of the ad hoc screens under HR -----
  requesting_department: {
    text: 'The department asking for the ad hoc staff. It owns the requisition and the budget.',
    rules: ['Required'],
  },
  number_of_positions: {
    text: 'How many people you need to hire for this same role.',
    rules: ['Required', 'At least 1'],
  },
  // TODO(policy): confirm what each priority level means for HR turnaround time.
  priority: {
    text: 'How urgently the role needs to be filled.',
    rules: ['Low, Medium, High or Urgent'],
  },
  proposed_salary: {
    text: 'The monthly pay you propose for this role, in the currency selected.',
    rules: ['Required', 'Cannot be negative'],
    example: '150000 (₦150,000 per month)',
  },
  fco: {
    text: 'The Funding/Cost Object (FCO) code the cost of this hire will be charged to.',
    rules: ['Required', 'Search by FCO name or code'],
  },
  budget_line: {
    text: 'The budget line within the project budget that will pay for this hire.',
    rules: ['Required'],
  },
  total_budget: {
    text: 'The total amount set aside for this requisition, if you know it.',
    rules: ['Optional'],
  },
  skills_required: {
    text: 'The practical skills the person must have on day one.',
    example: 'Microsoft Excel, data entry, filing',
  },
  experience_years: {
    text: 'Minimum years of relevant work experience.',
    rules: ['Whole number, 0 or more'],
  },
  education_level: {
    text: 'The minimum education level for the role.',
  },
  key_responsibilities: {
    text: 'The main duties, one per line. They are copied to the advert.',
  },
  reporting_to: {
    text: 'The staff member the ad hoc hire will report to. They become the advert\'s supervisor.',
    rules: ['Required'],
  },
  cluster_ref: {
    text: 'The cluster of the chosen state office where the person will work. It is copied to the advert, and applicants can state a cluster preference.',
    rules: ['Optional', 'Only clusters of the selected location are listed'],
  },
  lga: {
    text: 'The Local Government Area where the person will work.',
    rules: ['Optional'],
    example: 'Onitsha North',
  },
  work_arrangement: {
    text: 'Whether the person works on site, remotely or a mix of both.',
  },
  business_justification: {
    text: 'Why the role is needed now and what will happen if it is not filled.',
    rules: ['Required'],
    example: 'Two additional data clerks needed for the Q3 HIV testing campaign in 12 Kano facilities.',
  },
  urgency_reason: {
    text: 'Why the role must be filled quickly. Most useful when Priority is High or Urgent.',
    rules: ['Optional'],
  },
  alternative_considered: {
    text: 'Other options you looked at before asking for new staff (e.g. reassigning existing staff).',
    rules: ['Optional'],
  },
  reviewer_id: {
    text: 'First person in the approval chain. They review the requisition before it goes to the Authorizer.',
    rules: ['Required', 'Order: Reviewer → Authorizer → Final Approver'],
  },
  authorizer_id: {
    text: 'Second person in the approval chain. They authorize after the Reviewer has reviewed.',
    rules: ['Required'],
  },
  approver_id: {
    text: 'Last person in the approval chain. Once they approve, the requisition can be turned into an advert.',
    rules: ['Required'],
  },
  source: {
    text: 'How the candidate reached HR. Online applications are added automatically; use E-mail submission or Recommended list for the others.',
  },
  recommended_by: {
    text: 'Who recommended the candidate, or where the e-mailed CV came from.',
    rules: ['Required for a recommended candidate'],
    example: 'State Coordinator, Anambra',
  },
  position_title: {
    text: 'The role you want to fill. Search and pick it from the configured positions.',
    rules: ['Required'],
  },
  currency: {
    text: 'The currency of the Proposed Salary.',
    rules: ['Required', 'NGN (₦), USD ($) or EUR (€)', 'Defaults to NGN'],
  },
  qualifications: {
    text: 'The degrees, diplomas or certificates the person must have.',
    rules: ['Required'],
    example: 'OND/HND in Statistics or Computer Science',
  },
  job_description: {
    text: 'What the role is for: its purpose, main objectives and the context of the work.',
    rules: ['Required'],
  },
  additional_notes: {
    text: 'Anything else HR or the approvers should know about this requisition.',
    rules: ['Optional'],
  },

  // ----- Employee record / onboarding: personal & contact details -----
  date_of_birth: {
    text: 'The employee’s date of birth, as shown on official ID.',
    rules: ['Required', 'Must be a valid date'],
  },
  department: {
    text: 'The department or unit the employee works in. Options come from the departments set up in Modules → Config.',
    rules: ['Required'],
  },
  marital_status: {
    text: 'The employee’s current marital status.',
    rules: ['Single, Married or Divorced'],
  },
  other_number: {
    text: 'A second phone number for the employee, if they have one.',
    rules: ['Optional'],
    example: '0909 876 5432',
  },
  address: {
    text: 'Full residential address, including street, town or city and state.',
    rules: ['Required'],
    example: '12 Aminu Kano Crescent, Wuse II, Abuja, FCT',
  },
  own_computer: {
    text: 'Tick if the employee has their own computer.',
  },
  email_address: {
    text: 'The emergency contact’s email address.',
    rules: ['Required', 'Must be a valid email address'],
    example: 'ngozi.eze@gmail.com',
  },
  mobile_phone: {
    text: 'The emergency contact’s mobile number, or another number they can be reached on.',
    rules: ['Both Home Phone and Mobile/Other are required.'],
    example: '0803 123 4567',
  },
  bank_name: {
    text: 'The bank that holds the employee’s salary account. Write the full bank name.',
    rules: ['Required'],
    example: 'Access Bank, First Bank of Nigeria',
  },
  institution_name: {
    text: 'The school, university or professional body that awarded the qualification.',
    rules: ['Required'],
    example: 'Ahmadu Bello University, Zaria',
  },
  authorization_officer: {
    text: 'The staff member who authorised the employee’s system access. Pick them from the user list.',
    rules: ['Required'],
  },
  authorization_date: {
    text: 'The date the employee’s system access was authorised.',
    rules: ['Required'],
  },
  witness_name: {
    text: 'Full name of the person who witnessed the employee signing this beneficiary form.',
    rules: ['Required'],
  },
  witness_date: {
    text: 'The date the witness signed.',
    rules: ['Required'],
  },
  new_project: {
    text: 'The project to assign the employee to. Only advertised projects are listed.',
    rules: ['Required'],
  },
  replace_project: {
    text: 'The employee’s current project that the new project replaces. Shown only when you choose to replace a project.',
    rules: ['Required when replacing'],
  },

  // ----- Shared across HR forms (goals, appraisals, separation, compensation spread) -----
  employee: {
    text: 'The staff member this record is for. Pick them from the employee list.',
    rules: ['Required'],
  },

  // ----- Compensation (pay groups, compensation spread) -----
  grade: {
    text: 'The salary grade, chosen from the grades set up in configuration. Position, Grade and Level together make the pay group.',
    rules: ['Required'],
  },
  level: {
    text: 'The level (step) within the grade, chosen from the configured levels.',
    rules: ['Required'],
  },
  housing: {
    text: 'Housing allowance in naira (₦).',
    rules: ['Included in Total Allowance'],
    example: '150000',
  },
  transport: {
    text: 'Transport allowance in naira (₦).',
    rules: ['Included in Total Allowance'],
    example: '50000',
  },
  meal: {
    text: 'Meal allowance in naira (₦).',
    rules: ['Included in Total Allowance'],
    example: '30000',
  },

  // ----- Goals -----
  goalTarget: {
    text: 'Choose “for myself” to set a goal for your own record, or “for an employee” and then pick the employee.',
    rules: ['Required'],
  },

  // ----- Recruitment: advertisement -----
  grade_level: {
    text: 'The grade the advertised position is on, chosen from the configured grades.',
    rules: ['Required'],
  },
  locations: {
    text: 'The office or state where the successful candidate will work.',
    rules: ['Required'],
  },
  duration: {
    text: 'How long the contract is for, written as it should appear on the advert.',
    rules: ['Required'],
    example: '18 months, 2 years, Permanent',
  },
  supervisor: {
    text: 'The position this role reports to. Filled in from the requisition when the advert is created from one.',
    rules: ['Optional'],
    example: 'State Programme Manager',
  },
  organization_name: {
    text: 'The hiring organisation, as it should appear on the advert.',
    example: 'Achieving Health Nigeria Initiative (AHNi)',
  },
  organization_background: {
    text: 'A short description of AHNi and its mission for the top of the advert. Standard text is filled in when the advert is created from a requisition.',
  },
  project_name: {
    text: 'The project the role is for, if it is a project position.',
    rules: ['Optional'],
    example: 'GAVI-supported RI and PHC Integration Project',
  },
  donor_name: {
    text: 'The donor or funder of the project.',
    rules: ['Optional'],
    example: 'GAVI, Global Fund, USAID',
  },
  project_duration: {
    text: 'How long the project runs.',
    rules: ['Optional'],
    example: '18 months, 2 years',
  },
  project_location: {
    text: 'Where the project works.',
    rules: ['Optional'],
    example: '11 priority LGAs in Kaduna State',
  },
  project_objectives: {
    text: 'A short summary of what the project aims to achieve.',
    rules: ['Optional'],
  },
  project_scope: {
    text: 'The project’s main activities and interventions.',
    rules: ['Optional'],
  },
  role_description: {
    text: 'What the successful candidate will do: key duties and responsibilities. Filled in from the requisition’s key responsibilities when the advert is created from one.',
    rules: ['Optional'],
  },
  education_requirements: {
    text: 'The qualifications candidates must hold. Filled in from the requisition when the advert is created from one.',
    rules: ['Optional'],
    example: 'MBBS, MPH or MSc Public Health',
  },
  experience_requirements: {
    text: 'The kind of work experience candidates need, in more detail than the minimum years.',
    rules: ['Optional'],
    example: 'At least 3 years managing routine immunisation programmes at state level.',
  },
  technical_skills: {
    text: 'Software, tools or technical skills candidates must have.',
    rules: ['Optional'],
    example: 'DHIS2, Microsoft Excel, Power BI, SPSS',
  },
  soft_skills: {
    text: 'Personal skills and competencies needed for the role.',
    rules: ['Optional'],
    example: 'Strong communication, leadership, organisational skills',
  },
  location_context_requirement: {
    text: 'Local knowledge the role needs, such as the area, its communities or languages.',
    rules: ['Optional'],
    example: 'Knowledge of Kano State and fluency in Hausa',
  },
  application_deadline: {
    text: 'The last date candidates can apply.',
    rules: ['Optional'],
  },
  application_email: {
    text: 'The address emailed applications should be sent to.',
    rules: ['Optional', 'Must be a valid email address'],
    example: 'careers@ahnigeria.org.ng',
  },
  application_instructions: {
    text: 'Step-by-step instructions telling candidates how to apply and what to send.',
    rules: ['Optional'],
    example: 'E-mail your suitability statement and CV as a single document to the address below.',
  },
  equal_opportunity_statement: {
    text: 'The equal opportunity statement printed on the advert.',
    example: 'AHNi is an Equal Opportunity Employer.',
  },
  disclaimer: {
    text: 'A notice to candidates printed at the end of the advert, for example about fraud.',
    example: 'AHNi does not charge candidates a fee for a test or interview.',
  },
  any_other_info: {
    text: 'Anything else candidates should know that does not fit the fields above.',
    rules: ['Optional'],
  },

  // ----- Recruitment: application (entered by HR) -----
  applicant_first_name: {
    text: 'The applicant’s first name, as on their CV or ID.',
    rules: ['Required', 'At least 3 characters'],
  },
  applicant_middle_name: {
    text: 'The applicant’s middle name.',
    rules: ['Required', 'At least 3 characters'],
  },
  applicant_last_name: {
    text: 'The applicant’s surname, as on their CV or ID.',
    rules: ['Required', 'At least 3 characters'],
  },
  applicant_email: {
    text: 'The applicant’s email address. Messages about the application are sent here.',
    rules: ['Required', 'Must be a valid email address'],
  },
  position_applied: {
    text: 'Filled in from the advert — you cannot change it.',
  },
  application_notes: {
    text: 'Any extra notes about this application.',
    rules: ['Optional'],
  },
  interviewer: {
    text: 'The one person who will interview the candidates (Non Committee interview).',
    rules: ['Required'],
  },

  // ----- Separation -----
  reason_for_leaving: {
    text: 'Why the employee is leaving, in a few words.',
    rules: ['Optional'],
    example: 'Relocating to another state for family reasons',
  },

  // ----- Travel expense report (TER) -----
  travel_purpose: {
    text: 'Why you travelled: the activity, where it took place and the project it was for.',
    rules: ['Required'],
    example: 'Supportive supervision visit to 5 health facilities in Lafia, Nasarawa State',
  },

  // ----- Leave settings (old leave management) -----
  // TODO(policy): confirm carry-forward rules (any cap on days carried, and when carried days expire).
  carry_forward: {
    text: 'Whether unused days of this leave type can be moved into the next leave year.',
    rules: ['Yes or No'],
  },
  // TODO(policy): confirm whether and how unused leave days can be paid out.
  leave_conversion: {
    text: 'Whether unused days of this leave type can be converted to pay instead of being taken.',
    rules: ['Yes or No'],
  },
  // TODO(policy): confirm what this number is (e.g. the yearly entitlement for this leave type).
  number_of_days: {
    text: 'The number of days set for this leave type.',
    rules: ['Required'],
  },
  // TODO(policy): confirm whether this maximum applies per request or per leave year.
  maximum_leave_days: {
    text: 'The most days that can be taken of this leave type.',
    rules: ['Required'],
  },
  // TODO(policy): confirm how the value of a leave day is worked out (fixed amount or based on salary).
  value_of_a_leave_day: {
    text: 'The amount in naira (₦) one leave day is worth when leave days are converted to pay.',
    rules: ['Required'],
  },
};

/**
 * Explicit help for fields whose `name` is reused with different meanings in the HR module,
 * for raw labels, and for forms that also render outside /dashboard/hr (where the route lookup
 * would not find hrHelp). Pass these with `info={hrFormHelp.x}`.
 */
export const hrFormHelp = {
  // ----- Onboarding -----
  beneficiaryName: {
    text: 'Full name of the primary beneficiary, surname first.',
    example: 'Okafor, Chiamaka',
  },
  contingentBeneficiaryName: {
    text: 'Person who receives a primary beneficiary’s share if that beneficiary dies before you. Surname first.',
    example: 'Okafor, Emeka',
  },
  legalName: {
    text: 'Enter the names exactly as they appear on official ID documents. Middle name is optional.',
  },

  // ----- Compensation -----
  compensationAmount: {
    text: 'Fixed amount in naira (₦) for this component.',
  },
  compensationPayGroup: {
    text: 'The pay group (position, grade and level) this compensation applies to.',
  },
  // TODO(policy): confirm what the percentage is applied to (basic salary or gross).
  compensationPercentage: {
    text: 'Rate as a percentage. Enter the number only.',
    example: '10 for 10%',
  },
  compensationPeriod: {
    text: 'How often this component is paid or deducted.',
    rules: ['Daily', 'Weekly', 'Monthly', 'Annually', 'One-Off'],
  },
  compensationType: {
    text: 'Earning — adds to the employee’s pay. Deduction — is taken off it.',
  },

  // ----- Grievance -----
  // TODO(policy): confirm whether this is the incident date or the filing date.
  grievanceDate: {
    text: 'The date the issue happened, or when it started if it is ongoing.',
  },
  grievanceTitle: {
    text: 'A short summary of the issue.',
    example: 'Unpaid field allowance for March site visits',
  },
  // TODO(policy): confirm how whistleblowing reports are handled (e.g. confidentiality) before describing it further.
  grievanceType: {
    text: 'What kind of report this is.',
    rules: ['Complaint — a personal grievance about how you have been treated', 'Whistleblowing — reporting suspected wrongdoing such as fraud or misconduct'],
  },

  // ----- Interviews (CreateInterviewModal also opens on /dashboard/my-recruitments) -----
  interviewEnd: {
    text: 'When the interview ends.',
  },
  interviewers: {
    text: 'Everyone on the interview panel for a Committee interview.',
    rules: ['Select at least one person'],
  },
  interviewSingle: {
    text: 'The one person who will interview the candidates.',
  },
  interviewStart: {
    text: 'When the interview starts. The same time is used for every shortlisted applicant this creates interviews for.',
  },
  interviewType: {
    text: 'Committee — a panel of interviewers. Non Committee — a single interviewer.',
  },

  // ----- Old leave management -----
  leaveDuration: {
    text: 'Whether you are off for the full day or only the morning or afternoon.',
    rules: ['Full Day', 'Half Day (Morning)', 'Half Day (Afternoon)'],
  },

  // ----- Performance (ImprovedEvaluatorForm also renders under /dashboard/performance) -----
  ratingScale: {
    text: 'Pick the score that best describes performance on this item.',
    rules: ['1 — Needs Improvement', '2 — Below Expectations', '3 — Meets Expectations', '4 — Exceeds Expectations', '5 — Outstanding'],
  },

  // ----- Aptitude tests -----
  correctAnswer: {
    text: 'The answer used to mark this question automatically.',
    rules: ['Only Multiple Choice and True/False questions are auto-marked.'],
  },
  passingScore: {
    text: 'Minimum percentage of the total marks a candidate needs to pass.',
    rules: ['0–100'],
    example: '60 → a candidate needs 60 of 100 marks',
  },
  questionCategory: {
    text: 'The skill area the question tests. Used to filter questions in the question bank.',
  },
  questionMarks: {
    text: 'Marks awarded for this question.',
    rules: ['At least 1'],
  },
  questionType: {
    text: 'How candidates answer the question.',
    rules: [
      'Multiple Choice / True-False — marked automatically',
      'Short Answer / Essay — written answers marked by hand when grading',
    ],
  },
  testDuration: {
    text: 'Time candidates have to finish the test. The timer starts when they begin.',
    rules: ['At least 1 minute'],
    example: '45',
  },
  totalMarks: {
    text: 'Maximum marks for the whole test. Pass/fail is worked out against this.',
  },

  // ----- Staffing requisition (also opens on /dashboard/global-hub) -----
  employmentStatus: {
    text: 'The working pattern for the role.',
    rules: ['Full Time', 'Reduced Schedule — fewer than full-time hours', 'Temporary', 'Intern'],
  },
  fcoNumber: {
    text: 'The Fund/Cost Object (FCO) code that will fund this position.',
  },
  justification: {
    text: 'Explain why the position is needed now.',
    example: 'Workload increase from new grant activities in Kaduna; replacing a staff member who resigned.',
  },
  natureOfHire: {
    text: 'How the role will be filled.',
    rules: ['External Advert — advertised to candidates outside AHNI', 'Internal Advert — advertised to current staff'],
  },
  officeType: {
    text: 'Where the role sits. Choosing State Office adds an SPM/STL/Project Director approver.',
  },
  positionNature: {
    text: 'New Position — the role does not exist yet; adds a Director of Finance approver. Replacement — replacing someone who is leaving or has left.',
  },
  positionType: {
    text: 'The contract type for the role.',
    rules: ['Fixed Term', 'Permanent', 'Temporary', 'Consultancy'],
  },
  workingTools: {
    text: 'Tick if the tools the new staff member needs (e.g. laptop, desk) are already available.',
  },
} satisfies Record<string, FieldHelp>;
