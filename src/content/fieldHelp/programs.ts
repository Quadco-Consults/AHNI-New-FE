/**
 * ⓘ field help — Programs.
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

const levelScale = ['VERY_LOW → LOW → MEDIUM → HIGH → VERY_HIGH'];

/** Route-based help: applied automatically to shared Form* fields on /dashboard/programs/**. */
export const programsHelp = {
  // ----- Fund request -----
  available_balance: {
    text: 'The balance currently available to fund this request.',
    example: '4500000',
  },
  currency: {
    text: 'Currency of the amounts in this request.',
    rules: ['NGN or USD', 'Non-USD requests are converted to USD with the configured exchange rates for balance validation; a notice is shown.'],
  },
  financial_year: {
    text: 'The financial (budget) year this record belongs to. Pick from the financial years set up in Modules.',
  },
  uuid_code: {
    text: 'Generated automatically once Project, Month, Year and Location are chosen. You cannot edit it.',
    rules: ['Format: PROJECT-LOCATION CODE-YY-MM-SEQUENCE'],
    example: 'ACE1-1001000-ASO-25-11-01',
  },
  location_reviewer: {
    text: 'First check at the location (state/field office): reviews the request before the location authorizer.',
    rules: ['Only staff with review permission are listed.'],
  },
  location_authorizer: {
    text: 'Authorizes the request at the location level after the location reviewer, before it goes to HQ.',
    rules: ['Only staff with authorize permission are listed.'],
  },
  hq_reviewer: {
    text: 'Reviews the request at Head Office after the location sign-offs.',
  },
  hq_authorizer: {
    text: 'Authorizes the request at Head Office after the HQ reviewer.',
  },
  hq_approver: {
    text: 'Final approver of the fund request at Head Office.',
    rules: ['Only staff with approve permission are listed.'],
  },

  // ----- Activity plan -----
  objectives_sub_objectives: {
    text: 'The project objective or sub-objective this unplanned activity contributes to, as written in the project results framework.',
    example: 'SO2.1: Increase HIV testing coverage in Kano',
  },
  budget_line: {
    text: 'The project budget line that will pay for this activity.',
    example: 'Travel – Local',
  },
  activity_code: {
    text: 'The activity number from the work plan. For unplanned activities you can leave it blank and one is generated.',
    example: 'AUN.1.1.1',
  },
  ir: {
    text: 'Intermediate Result: the IR number/statement in the donor results framework that this activity supports.',
    example: 'IR 1.2',
  },
  is_resources_requied: {
    text: 'Choose Yes if the activity needs logistics support such as an official vehicle or driver.',
  },
  is_memo_required: {
    text: 'Choose Yes if an activity memo must be raised and approved before the activity can run.',
  },
  is_ea_required: {
    text: 'Choose Yes if the activity needs an Expense Authorization (EA) to release funds.',
  },
  is_results_achieved: {
    text: 'Whether the activity delivered its expected result. Choose Yes only once the result has been delivered.',
  },
  expected_results: {
    text: 'The measurable output or result this activity should produce.',
    example: '30 health workers trained on PMTCT guidelines',
  },
  follow_up_action: {
    text: 'What still needs to happen after the activity, and who will do it.',
    example: 'M&E officer to collect attendance sheets by Friday',
  },

  // ----- Risk management plan -----
  risk_number: {
    text: 'A whole number that identifies this risk in the project risk register.',
    rules: ['Required', 'Whole numbers only'],
    example: '7',
  },
  impact_description: {
    text: 'What would happen to the project (activities, budget, timeline, beneficiaries) if the risk occurs.',
    example: 'Supervision visits to Borno LGAs delayed by 2–4 weeks',
  },
  impact_level: {
    text: 'How severe the consequences would be if the risk happens.',
    rules: levelScale,
  },
  occurence_probability: {
    text: 'How likely the risk is to happen during the project period.',
    rules: levelScale,
  },
  total_risk_on_response: {
    text: 'The risk level that remains after your response (mitigation) is in place, i.e. residual risk.',
    rules: levelScale,
  },
  risk_response: {
    text: 'What you will do to avoid, reduce, transfer or accept the risk.',
    example: 'Pre-position commodities at the state warehouse before rainy season',
  },
  implementation_timeline: {
    text: 'How soon the risk response will be carried out.',
    rules: ['IMMEDIATE, SHORT_TERM, MEDIUM_TERM or LONG_TERM'],
  },
  risk_status: {
    text: 'Current state of the risk.',
    rules: ['OPEN — still a live risk', 'MITIGATED — response in place, risk reduced', 'CLOSED — no longer a risk'],
  },
  risk_category: {
    text: 'The type of risk. Categories are maintained under Modules › Programs › Risk Category.',
  },
  risk_owner: {
    text: 'The department accountable for monitoring this risk and carrying out the response.',
  },

  // ----- Work plan tracker -----
  description_of_output: {
    text: 'Describe what the activity actually produced.',
    example: 'Quarterly review meeting held with 12 facility in-charges',
  },
  achieved_results: {
    text: 'The number of outputs achieved, as a number only.',
    example: '12',
  },
  amount_expended_ngn: {
    text: 'Total spent on this activity so far, in Naira. The USD equivalent is calculated from the exchange rate below.',
  },

  // ----- Stakeholder register -----
  project_role: {
    text: 'The part this stakeholder plays in the project.',
    example: 'State HIV/AIDS programme coordinator; approves facility access',
  },
  importance: {
    text: 'How important the stakeholder is to project success, from 1 (low) to 5 (high).',
    rules: ['1–5', 'Score = Importance × Influence'],
  },
  influence: {
    text: 'How much power the stakeholder has to affect project decisions or outcomes, from 1 (low) to 5 (high).',
    rules: ['1–5', 'Score = Importance × Influence'],
  },
  score: {
    text: 'Calculated automatically as Importance × Influence (1–25). Higher scores need closer engagement.',
  },
  major_concerns: {
    text: 'The main interests or worries the stakeholder has about the project.',
    example: 'Wants data shared with SMoH before publication',
  },
  relationship_owner: {
    text: 'The AHNI staff member responsible for managing the relationship with this stakeholder.',
  },

  // ----- Stakeholder engagement plan -----
  project_deliverables: {
    text: 'The project outputs this engagement plan supports, so stakeholder communication can be tied to them.',
  },
  'stakeholders.*.influence': {
    text: 'How much this stakeholder can influence the project.',
    rules: ['LOW, MEDIUM or HIGH'],
  },
  'stakeholders.*.information_type': {
    text: 'What information this stakeholder needs from the project.',
    example: 'Quarterly performance report',
  },
  'stakeholders.*.decision_maker': {
    text: 'Who makes decisions on the stakeholder side for this engagement.',
    example: 'Honourable Commissioner for Health',
  },
  'stakeholders.*.frequency': {
    text: 'How often you will engage or share information with this stakeholder.',
    example: 'Monthly',
  },
  'stakeholders.*.type': {
    text: 'How you will engage the stakeholder (the channel or format).',
    example: 'Advocacy visit, email update, review meeting',
  },
  'stakeholders.*.commitment_level': {
    text: 'Where the stakeholder currently stands toward the project.',
    rules: ['UNAWARE → AGAINST → NEUTRAL → SUPPORT → LEADING'],
  },

  // ----- Adhoc staff / applicants -----
  adhoc_role: {
    text: 'The adhoc position this person is engaged for.',
  },
  health_facility: {
    text: 'The health facility the adhoc staff member is assigned to.',
  },
  lga: {
    text: 'The Local Government Area (LGA) of the place, such as the facility or travel destination.',
  },
  lga2: {
    text: 'A second LGA, only if the staff member also covers sites in another LGA.',
  },
  spoke_site_name: {
    text: 'If the staff member also supports a smaller spoke site linked to the main (hub) facility, enter its name.',
  },
  status_of_adhoc_staff: {
    text: 'Current engagement status of the adhoc staff member.',
    example: 'Active',
  },
  // TODO(policy): confirm what QMAP stands for and who should be entered here
  qmap_backstop: {
    text: 'The QMAP backstop who supports this staff member.',
  },
  programs_officer: {
    text: 'The AHNI Programs Officer who supervises this staff member.',
  },
  stl: {
    text: 'The State Team Lead (STL) this staff member reports to.',
  },
  seo: {
    text: 'The State Epidemiologist Officer (SEO) for this staff member’s state.',
  },
  sort_code: {
    text: 'The bank sort code for the account, if your bank uses one.',
  },
  tax_identification_number: {
    text: 'The staff member’s Tax Identification Number (TIN).',
  },
  monthly_pay: {
    text: 'The agreed GROSS monthly pay in Naira (₦), before tax. Payment schedules derive the daily rate as monthly pay ÷ 22 working days, then deduct 5% WHT and stamp duty.',
    example: '₦220,000 a month → ₦10,000 a day',
  },
  interview_type: {
    text: 'How applicants will be interviewed.',
    rules: ['COMMITTEE — a panel; select at least one committee member', 'Non-COMMITTEE — a single interviewer'],
  },

  // ----- Annual supervision plan -----
  reviewer_id: {
    text: 'First person to check the annual supervision plan after submission. Optional.',
  },
  authorizer_id: {
    text: 'Authorizes the plan after the reviewer. Optional.',
  },
  approver_id: {
    text: 'Gives final approval of the plan. Only approved plans can be linked to travel requests.',
  },

  // ----- Supportive supervision plan -----
  remediation_plan: {
    text: 'What will be done to fix the gaps found during the visit: the action, who is responsible and by when.',
    example: 'Facility in-charge to update ART register by 30 Nov; PO to verify on next visit',
  },
  level1_approver: {
    text: 'First person to approve the supportive supervision plan.',
    rules: ['Required', 'Approvals run in order: Level 1 → Level 2 → Level 3'],
  },
  level2_approver: {
    text: 'Second approver, after Level 1. Leave blank if only one approval is needed.',
    rules: ['Optional'],
  },
  level3_approver: {
    text: 'Third approver, after Level 2. Leave blank if not needed.',
    rules: ['Optional'],
  },
  is_agree_on_visit_plan: {
    text: 'Whether the facility and the supervision team agreed on the visit date.',
    rules: ['Yes or No'],
  },

  // ----- Activity plan / activity tracker -----
  project: {
    text: 'The AHNi project this record belongs to. Projects are set up in the Projects module.',
  },
  activity_description: {
    text: 'What the activity is, in one or two sentences, as it should appear on the work plan.',
    rules: ['Required'],
    example: 'Conduct 3-day PMTCT refresher training for 30 health workers in Kano',
  },
  responsible_person: {
    text: 'The person who will lead the activity and answer for its delivery.',
    example: 'State Programme Officer, Kano',
  },
  activity_name: {
    text: 'The work plan activity this upload is for.',
  },
  financialYear: {
    text: 'The financial (budget) year the uploaded activities belong to.',
  },
  financial_year_id: {
    text: 'The financial year this annual supervision plan covers. Financial years are set up in Modules.',
    rules: ['Required'],
  },

  // ----- Risk management plan -----
  risk_description: {
    text: 'What could go wrong: describe the risk event and its cause.',
    rules: ['Required'],
    example: 'Flooding in the rainy season may cut road access to riverine LGAs',
  },

  // ----- Fund request -----
  month: {
    text: 'The month this request or plan is for. On fund requests it is part of the Unique Identifier Code.',
    rules: ['Required'],
  },
  year: {
    text: 'The year this request or plan is for. On fund requests it is part of the Unique Identifier Code.',
    rules: ['Required'],
  },
  project_title: {
    text: 'The project the funds are requested for.',
    rules: ['Required'],
  },
  activity: {
    text: 'The activity this budget line in the request is for.',
    rules: ['Required'],
  },
  quantity: {
    text: 'How many units of the item or service are needed.',
    rules: ['Required'],
    example: '25 participants',
  },
  unit_cost: {
    text: 'Cost of one unit of the item or service.',
    rules: ['Required'],
    example: '15000',
  },
  cost: {
    text: 'Cost of one unit of the item or service.',
    example: '15000',
  },
  frq: {
    text: 'Frequency: how many times the cost recurs in this request.',
    rules: ['Required'],
    example: '2',
  },
  request_amount: {
    text: 'The total amount requested for this line, normally Quantity × Unit Cost × Frequency.',
    rules: ['Required'],
  },
  amount: {
    text: 'The total amount requested for this line, normally Quantity × Unit Cost × Frequency.',
  },
  comment: {
    text: 'Any note that explains this line of the request.',
    example: 'Includes transport for 5 facility staff',
  },

  // ----- Stakeholder register -----
  organization: {
    text: 'The institution or organisation the stakeholder belongs to.',
    rules: ['Required'],
    example: 'Kano State Ministry of Health',
  },
  office_address: {
    text: 'The physical address of the stakeholder’s office.',
    rules: ['Required'],
  },
  designation: {
    text: 'The stakeholder’s job title or position in their organisation.',
    rules: ['Required'],
    example: 'Director, Public Health',
  },
  phone_number: {
    text: 'The stakeholder’s phone number.',
    rules: ['Required'],
    example: '08031234567',
  },
  contact_person_name: {
    text: 'The person to reach day to day if not the stakeholder directly, such as a personal assistant or desk officer.',
    rules: ['Required'],
  },
  contact_person_email: {
    text: 'Email address of the contact person.',
    rules: ['Required', 'Must be a valid email address'],
  },
  contact_person_phone_number: {
    text: 'Phone number of the contact person.',
    rules: ['Required'],
  },

  // ----- Travel request / site visit -----
  visit_type: {
    text: 'The purpose category of the trip.',
    rules: [
      'Supportive, Integrated or Emergency Supportive Supervision need an AHNi facility and can be linked to an approved Annual Supervision Plan',
      'Choose Other to describe a different type',
    ],
  },
  other_visit_type: {
    text: 'Describe the type of trip when none of the listed types fit.',
    rules: ['Required when the type is Other'],
    example: 'Data quality assessment',
  },
  other_type_description: {
    text: 'Describe the type of trip when none of the listed types fit.',
    rules: ['Required when the type is Other'],
    example: 'Data quality assessment',
  },
  annual_plan: {
    text: 'For supervision visits, pick the approved Annual Supervision Plan this trip delivers. Optional.',
    rules: ['Only approved plans are listed'],
  },
  planned_visit: {
    text: 'The visit in the selected annual plan that this trip carries out. Picking one fills in the visit details for you.',
    rules: ['Optional', 'Only visits of the same type are listed'],
  },
  facility: {
    text: 'The AHNi-supported health facility being visited or supervised.',
    rules: ['Required for supportive supervision visits'],
  },
  specific_address: {
    text: 'The full address of the hotel, office or venue you will visit.',
    example: 'Kano State Ministry of Health Training Hall, Audu Bako Secretariat, Kano',
  },
  purpose: {
    text: 'Why the trip is needed and what it aims to achieve.',
    rules: ['Required'],
  },
  expected_outcomes: {
    text: 'The results or deliverables you expect from the trip.',
    rules: ['Optional'],
    example: 'Supervision report and action plan agreed with 4 facilities',
  },
  expected_outcome: {
    text: 'The results or deliverables you expect from the trip.',
    example: 'Supervision report and action plan agreed with 4 facilities',
  },
  estimated_budget: {
    text: 'Your estimate of the total trip cost in Naira (₦).',
    rules: ['Optional', 'Numbers only'],
  },
  special_requirements: {
    text: 'Any special arrangements the trip needs, such as equipment, permits or accessibility needs.',
    rules: ['Optional'],
  },
  additional_comments: {
    text: 'Anything else the reviewers should know about this travel request.',
    rules: ['Optional'],
  },
  workplan_activity: {
    text: 'The work plan activity whose budget pays for this trip. Pick a project first.',
    rules: ['Choose a WorkPlan Activity or an Unplanned Activity — one, not both'],
  },
  unplanned_activity: {
    text: 'An approved unplanned activity whose budget pays for this trip, if it is not in the work plan. Pick a project first.',
    rules: ['Choose a WorkPlan Activity or an Unplanned Activity — one, not both'],
  },
  team_members: {
    text: 'The AHNi staff taking part in the visit.',
  },
  user: {
    text: 'The staff member to add to the travel team.',
    rules: ['Required'],
  },
  role: {
    text: 'The part this person plays on the trip.',
    rules: ['Team Lead, Supervisor, Technical Expert, Coordinator, Observer or Support Staff'],
  },
  // TODO(policy): confirm whether per-day allowance, transport and accommodation follow a fixed rate schedule.
  per_day_allowance: {
    text: 'Daily allowance for this team member, in Naira (₦).',
    rules: ['0 or more'],
  },
  transport_cost: {
    text: 'Transport cost for this team member for the trip, in Naira (₦).',
    rules: ['0 or more'],
  },
  accommodation_cost: {
    text: 'Accommodation cost for this team member for the trip, in Naira (₦).',
    rules: ['0 or more'],
  },
  approver: {
    text: 'Final approver of the travel request, after the reviewer and authorizer.',
  },
  rejection_reason: {
    text: 'Explain why you are rejecting the request, so the requester knows what to change.',
    example: 'Dates clash with the state review meeting; please move to the following week',
  },
} satisfies Record<string, FieldHelp>;

/** Explicit help for fields whose names are reused with different meanings, raw labels, or forms outside /dashboard/programs. */
export const programsFormHelp = {
  // ----- Fund request -----
  fundRequestType: {
    text: 'Main is the regular request for the month. Supplementary is an extra request for the same period, for needs not covered in the main one.',
    rules: ['MAIN or SUPPLEMENTARY'],
  },
  fundRequestLocation: {
    text: 'The AHNI office/location the funds are requested for. Its code is used in the Unique Identifier Code.',
  },
  frUnitCost: {
    text: 'Cost of one unit of the item or service.',
    rules: ['Cannot be negative'],
    example: '15000',
  },
  frFrequency: {
    text: 'How many times the cost recurs in this request.',
    rules: ['At least 1'],
    example: '2 trips',
  },
  frCostCategory: {
    text: 'The finance cost category the spend is charged to. Categories are set up by Finance.',
  },

  // ----- Module setup (rendered on /dashboard/modules/programs) -----
  moduleCode: {
    text: 'A short code for the programme module, used in reports and lists.',
    example: 'PM, HTS',
  },
  moduleBudgetLines: {
    text: 'Budget lines that activities under this module can be charged to.',
  },
  interventionCode: {
    text: 'Optional short code for the intervention area.',
  },
  interventionBudgetLines: {
    text: 'Budget lines that activities in this intervention area can be charged to.',
  },
  supervisionCriteriaCategory: {
    text: 'The evaluation category this criterion is grouped under on supervision checklists.',
  },

  // ----- Unplanned activity (edit) / work plan -----
  activityNumber: {
    text: 'The activity number used in the work plan. Unplanned activities can stay as UNPLANNED.',
    example: 'AUN.1.1.1',
  },
  activityJustification: {
    text: 'Why this activity is needed and why it was not in the original work plan.',
  },
  objectivesIr: {
    text: 'The objective, Intermediate Result (IR) or sub-objective from the results framework that this activity supports.',
    example: 'IR 1.2 – Improved quality of HIV services',
  },
  unitCostNgn: {
    text: 'Cost of one occurrence of the activity, in Naira. Monthly frequency below sets how many times it happens.',
  },
  costCategory: {
    text: 'The broad finance category for the spend. Lists are maintained by Finance under Modules.',
  },
  costGrouping: {
    text: 'The finance cost grouping this spend rolls up to. Lists are maintained by Finance under Modules.',
  },
  costInput: {
    text: 'The specific cost input (item of spend). Lists are maintained by Finance under Modules.',
  },
  interventionArea: {
    text: 'The programme intervention area this activity falls under.',
  },
  indicator: {
    text: 'The indicator that will measure whether the expected result was achieved.',
    example: 'Number of health workers trained',
  },
  mov: {
    text: 'Means of Verification: the evidence that proves the activity happened and the indicator was met.',
    example: 'Attendance sheets, training report, photos',
  },

  // ----- Cost sheet (sub-activity) -----
  costUnits: {
    text: 'How many people or items the cost applies to.',
    rules: ['Whole number, at least 1', 'Total = Units × Days × Frequency × Rate'],
    example: '25 participants',
  },
  costDays: {
    text: 'Number of days each unit is paid for.',
    rules: ['Whole number, at least 1'],
    example: '3-day training',
  },
  costFrequency: {
    text: 'How many times the activity takes place.',
    rules: ['Whole number, at least 1'],
    example: '2 sessions',
  },
  costRate: {
    text: 'Cost per unit per day, in Naira.',
    rules: ['0 or more'],
    example: '₦10,000 lunch and refreshment per participant per day',
  },

  // ----- Work plan tracker -----
  usdRate: {
    text: 'Naira per US dollar used to convert the amount expended to USD. The rate is saved with this tracker entry.',
    example: '1600',
  },
  trackerVariance: {
    text: 'Difference between the cost sheet budget and the amount expended, also shown as a % of the budget. Calculated by the system.',
  },
  trackerAchievement: {
    text: 'How much of the planned output has been achieved, as a percentage.',
    rules: ['0–100'],
  },

  // ----- Travel request / site visit -----
  siteVisitType: {
    text: 'The purpose category of the trip.',
    rules: [
      'Supportive Supervision types must be at an AHNI facility',
      'They can be linked to an approved Annual Supervision Plan',
      'Choose Other to describe a different type',
    ],
  },
  visitReviewer: {
    text: 'First-level check of the travel request.',
  },
  visitAuthorizer: {
    text: 'Second-level sign-off after the reviewer.',
  },
  visitApprover: {
    text: 'Final approval of the travel request.',
  },
  travelTotalPerPerson: {
    text: 'Accommodation + Meals + Transport + Per Diem for one traveller.',
  },
  travelTotalCost: {
    text: 'Total per person × number of team members.',
  },

  // ----- Annual supervision plan (manual) -----
  annualVisitType: {
    text: 'The kind of supervision planned for this location.',
    rules: ['Supportive', 'Integrated Supportive (several programme areas in one visit)', 'Emergency Supportive (unscheduled, in response to an issue)'],
  },
  requiresEvaluation: {
    text: 'Choose Yes if a supervision evaluation (checklist) must be completed for this visit.',
  },
  preferredQuarter: {
    text: 'The quarter you plan to carry out the visit.',
    rules: ['Q1 Oct–Dec', 'Q2 Jan–Mar', 'Q3 Apr–Jun', 'Q4 Jul–Sep'],
  },
  durationDays: {
    text: 'Expected length of the visit in days.',
    rules: ['1–30 days'],
  },
  locationCode: {
    text: 'Filled in automatically from the selected location.',
  },

  // ----- Supportive supervision plan composition -----
  sspMonthYear: {
    text: 'Month and year the supervision is planned for.',
    rules: ['Month as MM, year as YYYY', 'Both required'],
    example: '03 / 2026',
  },

  // ----- Supervision evaluation -----
  evaluationSiteVisit: {
    text: 'The supervision trip this evaluation is for.',
    rules: ['Only Supportive Supervision travel requests that are Authorized or EA Generated are listed.'],
  },
} satisfies Record<string, FieldHelp>;
