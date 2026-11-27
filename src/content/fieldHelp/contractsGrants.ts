/**
 * ⓘ field help — Contracts & Grants (/dashboard/c-and-g).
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

export const contractsGrantsHelp: Record<string, FieldHelp> = {
  // ----- Grants -----
  award_refrence_number: {
    text: 'The reference number on the donor agreement or contract document for this award.',
    rules: ['Required'],
    example: 'The agreement number printed on the signed award letter.',
  },

  // ----- Sub-grants (advert & award set-up) -----
  sub_grant_administrator: {
    text: 'The AHNI staff member who manages this sub-grant from advert to close-out.',
    rules: ['Required', 'Chosen from active system users'],
  },
  duration: {
    text: 'How long the sub-grant will run once awarded.',
    rules: ['Required', 'Choose from 3 months up to 5 years'],
  },
  submission_start_date: {
    text: 'The date the sub-grant advert opens and organisations can start submitting applications.',
    rules: ['Required'],
  },
  submission_end_date: {
    text: 'The closing date for applications. Submissions are reviewed after this date.',
    rules: ['Required', 'Should be on or after the advert start date'],
  },
  technical_staff: {
    text: 'The AHNI programme or technical person the sub-grantee will work with on technical matters.',
    rules: ['Required', 'Chosen from active system users'],
  },
  business_unit: {
    text: 'The AHNI department (business unit) that owns this sub-award.',
    rules: ['Required'],
  },

  // ----- Sub-grant applications (manual submission) -----
  partner: {
    text: 'The partner organisation this application is from. Pick it from the partners already registered.',
    rules: ['Required'],
  },
  organisation_name: {
    text: 'The organisation’s full legal name exactly as on its CAC registration certificate.',
    rules: ['Required'],
    example: 'Hope Community Health Initiative (Ltd/Gte)',
  },
  web_address: {
    text: 'The organisation’s website.',
    rules: ['Required', 'If you leave out http:// or https://, https:// is added for you'],
    example: 'www.hopechi.org.ng',
  },
  // TODO(policy): confirm what applicants should enter for non-USG awards (field is required) and whether UEI now replaces DUNS.
  duns_number: {
    text: 'The organisation’s DUNS number, used for U.S. Government (USG) funded awards.',
    rules: ['Required by this form', 'Numbers only'],
  },
  has_conflict_of_interest: {
    text: 'Whether the organisation has a written Financial Conflict of Interest policy that applies to U.S. Public Health Service (PHS) agency funding.',
    rules: ['Required', 'Yes or No'],
  },
  organisation_type: {
    text: 'The legal type of the applying organisation.',
    rules: ['For Profit', 'Not for Profit or Nongovernmental', 'Governmental', 'University or Other'],
    example: 'A registered NGO / CBO → Not for Profit or Nongovernmental.',
  },

  // ----- Sub-grant award selection -----
  award_amount: {
    text: 'The amount awarded to this applicant from the sub-grant. Compare it with the Total Available shown above.',
    rules: ['Required', 'Numbers only, in the currency selected'],
    example: '15000 (USD) or 24000000 (NGN)',
  },
  award_currency: {
    text: 'The currency of the award amount.',
    rules: ['Required', 'USD or NGN'],
  },
  award_date: {
    text: 'The date the award decision was made.',
    rules: ['Required'],
  },

  // ----- Contract requests -----
  request_type: {
    text: 'What you are asking C&G to contract. Consultant, Adhoc and Facilitator requests ask for a number of people; Service requests ask for a service type.',
    rules: ['SERVICE — a firm/vendor delivering a service', 'CONSULTANT, ADHOC, FACILITATOR — individuals'],
  },
  consultants_count: {
    text: 'How many people you need under this request.',
    rules: ['Required for Consultant, Adhoc and Facilitator requests'],
    example: '3',
  },
  fco: {
    text: 'The FCO number (charge code) the cost of this contract will be charged to. The list comes from the FCO numbers set up in Finance.',
    rules: ['Required'],
  },
  technical_monitor: {
    text: 'The AHNI staff member who will oversee the work technically and confirm deliverables are satisfactory.',
    rules: ['Required'],
  },
  current_reviewer: {
    text: 'The first person to review this request after you submit it.',
    rules: ['Required'],
  },
  authorizer: {
    text: 'The person who authorises the request after review.',
    rules: ['Optional'],
  },
  approver: {
    text: 'The person who gives final approval after authorisation.',
    rules: ['Optional'],
  },

  // ----- Agreements -----
  subcategory: {
    text: 'A narrower service subcategory, if the selected service category has any. Used to filter the agreement types offered.',
    rules: ['Optional'],
  },
  consultant_id: {
    text: 'The consultant this agreement is for. Only consultants already in the system are listed.',
    rules: ['Required for Consultant agreements'],
  },
  facilitator_id: {
    text: 'The facilitator this agreement is for. Only facilitators already in the system are listed.',
    rules: ['Required for Facilitator agreements'],
  },
  adhoc_staff_id: {
    text: 'The adhoc staff member this agreement is for.',
    rules: ['Required for Adhoc Staff agreements'],
  },
  vendor_id: {
    text: 'The vendor providing the service under this agreement.',
    rules: ['Required for SLA, Security, Insurance, Lease, HMO and Ticketing agreements'],
  },
  contract_cost: {
    text: 'The total value of the agreement for its whole period, in naira (₦).',
    rules: ['Numbers only'],
    example: '4500000',
  },
  response_time: {
    text: 'How quickly the vendor must respond after an issue is reported.',
    example: '4 hours for critical issues',
  },
  resolution_time: {
    text: 'How quickly the vendor must fix an issue after it is reported.',
    example: '24 hours for critical issues',
  },
  uptime_percentage: {
    text: 'The minimum share of time the service must be available.',
    rules: ['Number, up to 2 decimal places'],
    example: '99.5',
  },
  service_hours: {
    text: 'When the vendor provides the service or support.',
    example: 'Mon–Fri 8am–5pm; 24/7 for generators',
  },
  monthly_cost: {
    text: 'The recurring monthly charge for the service.',
    rules: ['Numbers only', 'Optional'],
  },
  payment_frequency: {
    text: 'How often the vendor is paid under this agreement.',
    rules: ['Monthly, Quarterly, Annually, Milestone-based or On Demand'],
  },
  penalty_terms: {
    text: 'What happens when the vendor misses the service levels above.',
    example: 'Deduction from the monthly invoice for each missed resolution target, at the rate agreed with the vendor.',
  },
  escalation_matrix: {
    text: 'Who to contact, in order, when an issue is not resolved in time.',
    example: 'Level 1: Helpdesk → Level 2: Account Manager → Level 3: Operations Director',
  },

  // ----- Consultancy / facilitator recruitment -----
  interview_type: {
    text: 'Committee interviews are scored by a panel; you add the committee members below. Non-committee interviews have no panel attached.',
    rules: ['Required'],
  },
  position_under_contract: {
    text: 'The role this person will hold under the contract.',
    example: 'M&E Consultant',
  },
  start_duration_date: {
    text: 'The first day of the assignment.',
    rules: ['Required'],
  },
  end_duration_date: {
    text: 'The last day of the assignment.',
    rules: ['Required', 'Should be after the start date'],
  },
  'language_proficiency.*.proficiency_speaking': {
    text: 'How well the person speaks this language.',
    example: 'Excellent, Good or Fair',
  },
  'special_consultant_services.*.services_performed': {
    text: 'Short-term consultancy services the person has delivered before — separate from the regular jobs listed under Employment History.',
    example: 'Baseline survey for an HIV prevention project',
  },

  // ----- Consultancy reports -----
  report_date: {
    text: 'The date this report is submitted.',
    rules: ['Required'],
  },
  consultancy_start_date: {
    text: 'The first day of the period this report covers.',
    rules: ['Required'],
  },
  consultancy_end_date: {
    text: 'The last day of the period this report covers.',
    rules: ['Required'],
  },
  consultancy_duration: {
    text: 'The number of days in the reporting period, worked out from the start and end dates. Filled in automatically — you cannot edit it.',
  },
  executive_summary: {
    text: 'A short overview of the assignment and its main results, for readers who will not read the full report.',
    rules: ['Required'],
  },
  achievements: {
    text: 'What you did and delivered during the period. Link each activity to a deliverable in your scope of work.',
    rules: ['Required'],
    example: 'Trained 40 health workers in Kano on PMTCT (Deliverable 2).',
  },
  challenges_recommendations: {
    text: 'Problems that affected the work and what you suggest to address them.',
    rules: ['Required'],
  },

  // ----- Deliverables -----
  deadline: {
    text: 'The date the deliverable must be submitted by.',
    rules: ['Required'],
  },

  // ----- Close-out plans (per activity) -----
  'tasks.*.activities.*.designation': {
    text: 'The position responsible for completing this close-out activity.',
    rules: ['Optional — leave blank for section-header rows'],
  },
  'tasks.*.activities.*.status': {
    text: 'Where this close-out activity stands now.',
    rules: ['Pending, In Progress, Completed or On Hold'],
  },
  'tasks.*.activities.*.start_date': {
    text: 'When work on this close-out activity starts.',
    rules: ['Optional — leave blank for section-header rows'],
  },
  'tasks.*.activities.*.end_date': {
    text: 'When this close-out activity must be finished.',
    rules: ['Optional — leave blank for section-header rows'],
  },

  // ----- Consultancy / adhoc staff database -----
  health_facility_assignment: {
    text: 'The health facility this staff member is assigned to work at.',
  },
  spoke_site_name: {
    text: 'The spoke (satellite) site linked to the facility, if the person works there.',
  },
  lga2: {
    text: 'A second Local Government Area, only if the person covers more than one.',
  },
  status_of_adhoc_staff: {
    text: 'The person’s current engagement status, as free text.',
    example: 'Active',
  },
  // TODO(policy): confirm what QMAP stands for and who should be entered here.
  qmap_backstop: {
    text: 'Name of the QMAP backstop for this staff member.',
  },
  stl: {
    text: 'The State Team Lead (STL) this staff member reports to, chosen from AHNI staff.',
  },
  seo: {
    text: 'Name of the State Epidemiologist Officer (SEO) for this staff member’s state.',
  },
  sort_code: {
    text: 'The bank’s sort code for the branch holding the account.',
    rules: ['Optional'],
  },
  tax_identification_number: {
    text: 'The person’s Tax Identification Number (TIN).',
    rules: ['Optional'],
  },
  monthly_pay: {
    text: 'The agreed amount paid to this person each month.',
    rules: ['Numbers only', 'Optional'],
  },
  contract_start_date: {
    text: 'The first day of the person’s current contract.',
  },
  contract_end_date: {
    text: 'The last day of the person’s current contract.',
  },
  contract_number: {
    text: 'The number on the person’s signed contract or agreement.',
  },
  proposed_salary: {
    text: 'The pay proposed for this person under the contract.',
    rules: ['Numbers only'],
  },
  health_facility: {
    text: 'The health facility or assignment location where this person works.',
  },
  lga: {
    text: 'The Local Government Area where this person works.',
  },
  programs_officer: {
    text: 'The AHNi Programs Officer who supervises this person, chosen from AHNi staff.',
  },
  first_name: {
    text: 'The person’s first (given) name, as on their ID.',
    rules: ['Required'],
  },
  last_name: {
    text: 'The person’s surname, as on their ID.',
    rules: ['Required'],
  },
  gender: {
    text: 'The person’s gender, as on their ID.',
  },
  state_of_origin: {
    text: 'The Nigerian state the person is from.',
  },
  place_of_birth: {
    text: 'Where the person was born.',
    example: 'Kaduna, Nigeria',
  },
  citizenship: {
    text: 'The country the person is a citizen of.',
    example: 'Nigeria',
  },
  qualifications: {
    text: 'The person’s academic qualifications and professional certifications.',
    example: 'MBBS; MPH (Epidemiology); Certified Data Manager',
  },
  experience: {
    text: 'A short summary of relevant work experience.',
    example: '6 years facilitating HIV and TB trainings for state health workers',
  },
  account_name: {
    text: 'The name on the bank account the person will be paid into, exactly as the bank holds it.',
  },
  bank_name: {
    text: 'The bank that holds the account.',
    example: 'First Bank',
  },

  // ----- Referees and next of kin (consultant / facilitator records) -----
  'referee_one.name': { text: 'Full name of the first referee.', rules: ['Required'] },
  'referee_one.email': { text: 'Email address of the first referee.', rules: ['Required'] },
  'referee_one.phone_number': { text: 'Phone number of the first referee.', rules: ['Required'] },
  'referee_one.designation': {
    text: 'The first referee’s job title and organisation.',
    example: 'Head of Department, Community Medicine, ABUTH Zaria',
  },
  'referee_one.address': { text: 'Contact address of the first referee.' },
  'referee_two.name': { text: 'Full name of the second referee.', rules: ['Required'] },
  'referee_two.email': { text: 'Email address of the second referee.', rules: ['Required'] },
  'referee_two.phone_number': { text: 'Phone number of the second referee.', rules: ['Required'] },
  'referee_two.designation': {
    text: 'The second referee’s job title and organisation.',
    example: 'Programme Manager, State AIDS Control Agency',
  },
  'referee_two.address': { text: 'Contact address of the second referee.' },
  'next_of_kin.name': { text: 'Full name of the person’s next of kin.', rules: ['Required'] },
  'next_of_kin.phone_number': { text: 'Phone number of the next of kin.', rules: ['Required'] },
  'next_of_kin.relationship': {
    text: 'How the next of kin is related to the person.',
    rules: ['Required'],
    example: 'Spouse, Brother, Mother',
  },
  'next_of_kin.address': { text: 'Home address of the next of kin.', rules: ['Required'] },

  // ----- Consultancy adverts, interviews and acceptance -----
  background: {
    text: 'Context for the assignment: the project, the problem it addresses and why the work is needed.',
    rules: ['Required'],
  },
  job_description: {
    text: 'The main duties of the role being advertised.',
    rules: ['Optional'],
  },
  supervisor: {
    text: 'The AHNi staff member who supervises the consultant and their work.',
    rules: ['Required'],
  },
  applicant: {
    text: 'An existing consultant to add to this consultancy. Only consultants already in the system are listed.',
    rules: ['Required'],
  },
  consultancy: {
    text: 'The consultancy advert the interview is for.',
    rules: ['Required'],
  },
  country: {
    text: 'The country you are in as you accept the contract.',
    rules: ['Required'],
  },
  city: {
    text: 'The city you are in as you accept the contract.',
    rules: ['Required'],
  },
  full_name_confirmation: {
    text: 'Type your full name exactly as shown in “Your Name on Record”. This is your electronic signature accepting the contract.',
    rules: ['Required', 'Must match the name on record (capital letters do not matter)'],
  },

  // ----- Agreements -----
  reviewer_id: {
    text: 'The first person to review this agreement.',
  },
  authorizer_id: {
    text: 'The person who authorises the agreement after review.',
  },
  approver_id: {
    text: 'The person who gives final approval of the agreement.',
  },
  key_deliverables: {
    text: 'The main outputs the vendor must deliver under the agreement.',
    rules: ['Optional — you can add them later'],
    example: 'Quarterly generator servicing at 5 offices; monthly service report',
  },
  performance_kpis: {
    text: 'How the vendor’s performance will be measured.',
    rules: ['Optional — you can add them later'],
    example: 'Response within 4 hours; 99% uptime',
  },

  // ----- Contract requests -----
  comment: {
    text: 'Explain why the request is being rejected, so the requester knows what to fix.',
    rules: ['Required'],
  },

  // ----- Consultancy reports -----
  purpose: {
    text: 'The purpose of the consultancy this report covers.',
    rules: ['Required'],
  },
  consultant: {
    text: 'The consultant this report is for.',
    rules: ['Required'],
  },

  // ----- Deliverable review -----
  feedback: {
    text: 'Your comments on the submission. Say what must change if you are asking for changes.',
    rules: ['Optional when approving', 'Required when requesting changes'],
  },

  // ----- Sub-grant applications (organisation details) -----
  principal_one_name: {
    text: 'Full name of the organisation’s MD/CEO or most senior officer.',
    rules: ['Required'],
  },
  principal_one_designaation: {
    text: 'The title of that principal officer.',
    rules: ['Required'],
    example: 'Executive Director',
  },
  principal_two_name: {
    text: 'Full name of a second principal officer, such as a director.',
    rules: ['Required'],
  },
  principal_two_designation: {
    text: 'The title of the second principal officer.',
    rules: ['Required'],
    example: 'Director of Finance',
  },
  fax: {
    text: 'The organisation’s fax number.',
    rules: ['Required by this form'],
  },

  // ----- Grant modifications -----
  subgrant: {
    text: 'The sub-grant this modification applies to. Filled in for you.',
  },
  grant: {
    text: 'The project (grant) the sub-award is made under.',
    rules: ['Required'],
  },
};

/**
 * Help for fields whose `name` is reused with different meanings, or that render outside
 * /dashboard/c-and-g (dialogs, Programs adhoc pages, My Deliverables). Pass explicitly:
 *   <FormInput name="amount" info={contractsGrantsFormHelp.obligationAmount} />
 */
export const contractsGrantsFormHelp = {
  // ----- Grants -----
  grantAwardType: {
    text: 'The kind of funding instrument the donor used for this award.',
    rules: ['CO_OPERATIVE_AGREEMENT', 'CONTRACT', 'IDQ'],
  },

  // ----- Grant / sub-grant finance dialogs (amounts shown in USD) -----
  obligationAmount: {
    text: 'Funds the donor has formally committed (obligated) in this tranche. The total award is often obligated in several instalments, so this can be less than the award value.',
    rules: ['Required', 'In USD — totals and balances are shown in USD'],
    example: '250000',
  },
  obligationDescription: {
    text: 'What this obligation covers, so it can be traced to the donor notice.',
    rules: ['Required'],
    example: 'Obligation 3 per modification no. 4 — FY2026 Q1–Q2',
  },
  disbursementAmount: {
    text: 'The amount actually paid out in this disbursement.',
    rules: ['Required', 'Must be greater than 0', 'In USD'],
    example: '25000.00',
  },
  disbursementDescription: {
    text: 'What the payment was for.',
    rules: ['Required'],
    example: 'Q1 advance to sub-recipient',
  },
  disbursementDate: {
    text: 'The date the money was paid out.',
    rules: ['Required'],
  },
  disbursementMethod: {
    text: 'How the money was paid.',
    rules: ['Bank Transfer, Wire Transfer, Check, Cash or Electronic Payment', 'Optional'],
  },
  disbursementReference: {
    text: 'The bank or payment reference, so the payment can be matched to statements.',
    rules: ['Optional'],
    example: 'FBN/TRF/2026/001234',
  },
  expenditureWorkPlanActivity: {
    text: 'The work plan activity this spending belongs to, if any.',
    rules: ['Optional'],
  },
  expenditureAmount: {
    text: 'The amount spent. Check it against the Available Balance shown above (obligated minus spent so far).',
    rules: ['Required', 'In USD'],
  },
  expenditureDescription: {
    text: 'What the money was spent on.',
    rules: ['Required'],
    example: 'Training of 30 community health workers, Lafia',
  },

  // ----- Grant / sub-grant modifications -----
  modificationNumber: {
    text: 'The number of this modification, as shown on the donor modification document.',
    rules: ['Required', 'Numbers only'],
    example: '3',
  },
  modificationType: {
    text: 'What the modification changes. Obligation changes ask for amounts; performance-period changes ask for new start and end dates.',
    rules: [
      'Increase Obligation / De-Obligation — add or remove funds',
      'Increase / Reduce Performance Period — change the dates',
      'Scope Change — change the work, not money or dates',
    ],
  },
  modificationAmountUsd: {
    text: 'The amount being added (Increase) or removed (De-Obligation), in USD.',
    rules: ['Required for obligation changes'],
  },
  modificationAmountNgn: {
    text: 'The same change expressed in naira.',
    rules: ['Required for obligation changes'],
  },
  modificationReason: {
    text: 'Why the modification is needed.',
    rules: ['Required'],
  },
  modificationApprovedBy: {
    text: 'The person who approved this modification.',
    rules: ['Required'],
  },
  subGrantModificationAmount: {
    text: 'The amount this modification adds to the sub-grant.',
    rules: ['Required', 'Numbers only'],
  },
  subGrantModificationDate: {
    text: 'The date the modification takes effect.',
    rules: ['Required'],
  },

  // ----- Sub-grants -----
  subGrantAwardType: {
    text: 'The type of sub-grant being advertised.',
    rules: ['Competitive Grant', 'Fixed Amount', 'Cost Reimbursement', 'Cooperative Agreement'],
  },
  subGrantLocations: {
    text: 'The states or locations where the sub-grant work will take place.',
    rules: ['Required — select at least one'],
  },
  subGrantAmountUsd: {
    text: 'The total value of the sub-grant in US dollars.',
    rules: ['Required', 'Numbers only'],
    example: '50000',
  },
  // TODO(policy): confirm the exchange rate to use; the form currently applies a fixed rate in code.
  subGrantAmountNgn: {
    text: 'Calculated automatically from the USD amount — you cannot edit it.',
    rules: ['Updates when the USD amount changes'],
  },
  subawardType: {
    text: 'The proposed type of sub-award.',
    rules: ['STANDARD', 'REIMBURSEMENT', 'FIXED AMOUNT AWARD', 'IN-KIND'],
  },
  subGrantees: {
    text: 'The partner organisation(s) receiving this sub-award.',
  },
  subawardAmountUsd: {
    text: 'The total value of the sub-award over its whole life (all years), in US dollars.',
    rules: ['Required', 'Numbers only'],
  },
  subawardAmountNgn: {
    text: 'The same life-of-project value in naira.',
    rules: ['Required', 'Numbers only'],
  },
  subawardStartDate: {
    text: 'The first day of the sub-award’s period of performance.',
    rules: ['Required'],
  },
  subawardEndDate: {
    text: 'The last day of the sub-award’s period of performance. Costs after this date are outside the award.',
    rules: ['Required'],
  },

  // ----- Multi-beneficiary award -----
  allocationUsd: {
    text: 'How much of the sub-grant budget this beneficiary gets. The local amount and percentage update automatically.',
    rules: ['Total allocated cannot exceed the budget'],
  },
  allocationLocal: {
    text: 'Calculated from the USD amount in the same ratio as the sub-grant’s USD and local budgets.',
  },
  allocationPercentage: {
    text: 'This beneficiary’s share of the total budget. Changing it recalculates both amounts.',
    example: '25 = a quarter of the budget',
  },
  awardPeriodStart: {
    text: 'The first day of the award period for all selected beneficiaries.',
    rules: ['Required before you can award'],
  },
  awardPeriodEnd: {
    text: 'The last day of the award period for all selected beneficiaries.',
    rules: ['Required before you can award'],
  },

  // ----- Pre-award assessment -----
  keyFindings: {
    text: 'Explain your answer: what you checked and what you found.',
    rules: ['Required for this question before you can submit'],
    example: 'Audited accounts for 2024 and 2025 seen; no qualified opinion.',
  },

  // ----- Agreements -----
  agreementType: {
    text: 'Who or what the agreement is with. It decides which list you pick from next.',
    rules: [
      'Consultant / Facilitator / Adhoc Staff — an individual',
      'SLA, Security, Insurance, Lease, HMO, Ticketing — a vendor',
    ],
  },
  agreementJobCategory: {
    text: 'The job category of the work. It filters the service categories offered next.',
    rules: ['Required'],
  },
  agreementServiceCategory: {
    text: 'The category of service being contracted. It filters the agreement types offered.',
    rules: ['Required for vendor (service) agreements'],
  },
  agreementStartDate: {
    text: 'The first day of the agreement’s period of performance.',
    rules: ['Required'],
  },
  agreementEndDate: {
    text: 'The last day of the agreement’s period of performance. Work after this date needs an extension.',
    rules: ['Required'],
  },
  agreementModificationType: {
    text: 'Extension changes only the end date; Modification changes terms or cost; Both does both.',
    rules: ['A new end date is asked for Extension and Both'],
  },
  agreementAdditionalCost: {
    text: 'Any extra amount this change adds to the contract value, in naira (₦). Leave blank if there is no cost change.',
    rules: ['Optional', 'Numbers only'],
  },

  // ----- Contract request -----
  requestServiceType: {
    text: 'The kind of service you need a vendor for.',
    rules: ['Required for Service requests'],
  },

  // ----- Consultancy / facilitator adverts (also used on Programs adhoc pages) -----
  contractRequest: {
    text: 'The contract request (or, on adhoc pages, the adhoc requisition) this advert is created from. Its location is filled in for you.',
    rules: ['Required'],
  },
  advertLocations: {
    text: 'Where the selected people will work.',
    rules: ['Required — select at least one'],
  },
  gradeLevel: {
    text: 'The grade this role is pegged to. Grades are managed in settings.',
  },
  commencementDate: {
    text: 'The date the engagement is expected to start.',
    rules: ['Required'],
  },
  advertEndDate: {
    text: 'The date the engagement ends.',
    rules: ['Required', 'Should be after the commencement date'],
  },
  numberToEngage: {
    text: 'How many people you plan to engage from this advert.',
    rules: ['Required', 'Numbers only'],
    example: '5',
  },
  scopeObjectives: {
    text: 'The specific results the contract should achieve. One per line works best.',
    rules: ['Required'],
    example: 'Train 60 CHWs in 3 LGAs; Produce an end-of-training report.',
  },

  // ----- Deliverables -----
  deliverableTitle: {
    text: 'A short name for the deliverable.',
    rules: ['Required'],
    example: 'Monthly Progress Report – March',
  },
  deliverableStaffType: {
    text: 'Which group of contracted staff the deliverable is for. The list of people below changes to match.',
    rules: ['Consultant, Facilitator or Adhoc Staff'],
  },
  deliverableAssignee: {
    text: 'The person who must submit this deliverable. The list depends on the staff type, location and cluster chosen above.',
    rules: ['Required'],
  },
  deliverableSubmissionNotes: {
    text: 'Anything the reviewer should know about what you are submitting.',
    rules: ['Optional'],
    example: 'Final version; data tables are in Annex 2.',
  },
} satisfies Record<string, FieldHelp>;
