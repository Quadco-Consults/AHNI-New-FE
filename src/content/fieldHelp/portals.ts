/**
 * ⓘ field help — Public portals (vendor, consultant, job applications, EOI, RFQ/RFP).
 *
 * Keys are the react-hook-form field `name` used by FormInput / FormSelect / FormTextArea /
 * FormRadio / FormCombobox / FormMultiSelect / FormCheckBox. Array fields use `*` for the index
 * (e.g. `items.*.quantity`). Only add a key if the name means the same thing in every form of
 * this module; otherwise pass an explicit `info` prop in that form instead.
 *
 * Content rules: say what to enter and the rule the system applies (from validation/options).
 * Never invent policy (limits, thresholds) — mark anything needing policy sign-off with
 * // TODO(policy).
 *
 * Audience: vendors, consultants and job applicants (not AHNI staff) — keep wording polite and simple.
 * Names deliberately NOT mapped (they mean different things on different portal forms):
 * `email`, `name`, `title`, `date`, `state`, `purpose`, `description`, `status`.
 */

import type { FieldHelp } from '@/components/ui/info-tip';

export const portalsHelp: Record<string, FieldHelp> = {
  // ----- Vendor registration (EOI → Registration form on /eoi/[id]) -----
  company_registration_number: {
    text: 'The registration number on your Corporate Affairs Commission (CAC) certificate.',
    rules: ['Required', 'Companies use the RC number; business names use the BN number'],
    example: 'RC 1234567',
  },
  type_of_business: {
    text: 'How your business is registered with CAC.',
    rules: ['Limited Liability', 'Public Limited Company', 'Registered Business Enterprise (business name)'],
  },
  year_or_incorperation: {
    text: 'The year your business was registered, as shown on your CAC certificate.',
    rules: ['Required', 'Year only — 4 digits'],
    example: '2015',
  },
  website: {
    text: 'Your company website address.',
    rules: ['Required', 'If you leave out https://, it is added for you'],
    example: 'acmesupplies.com.ng',
  },
  mobile_number_1: {
    text: 'The main phone number we should call about your registration or bids.',
    rules: ['Required', 'Numbers 2 and 3 are optional extra contacts'],
    example: '+234 803 123 4567',
  },
  nature_of_business: {
    text: 'A short description of what your company does or supplies.',
    rules: ['Required'],
    example: 'Supply of medical consumables and laboratory reagents',
  },
  company_address: {
    text: 'Your registered office address in full.',
    rules: ['Required'],
    example: '12 Adeola Odeku Street, Victoria Island, Lagos',
  },
  company_chairman: {
    text: 'Full name of your Chairman or Managing Director.',
    rules: ['Required'],
  },
  bank_name: {
    text: 'The bank that holds the account you want to be paid into.',
    example: 'Zenith Bank',
  },
  bank_address: {
    text: 'Address of the bank branch where the account is held.',
    rules: ['Required'],
    example: 'Zenith Bank, Wuse II Branch, Abuja',
  },
  account_name: {
    text: 'The account name exactly as your bank shows it.',
    rules: ['Required'],
    example: 'Acme Supplies Limited',
  },
  account_number: {
    text: 'The account number payments should be made into. Nigerian bank accounts use a 10-digit NUBAN.',
    rules: ['Required'],
    example: '0123456789',
  },
  tin: {
    text: 'Your company Tax Identification Number (TIN), as issued by the tax authority (FIRS).',
    rules: ['Required'],
  },
  number_of_permanent_staff: {
    text: 'How many full-time permanent employees your company has today.',
    rules: ['Optional', 'Numbers only'],
    example: '25',
  },

  // ----- Consultant job application (/consultant-jobs/[id]) -----
  position_under_contract: {
    text: 'The position you are applying for, as named in the advert.',
    rules: ['Required'],
    example: 'M&E Consultant',
  },
  start_duration_date: {
    text: 'The date you could start this assignment.',
    rules: ['Required'],
  },
  end_duration_date: {
    text: 'The date you could complete this assignment.',
    rules: ['Required'],
  },
  citizenship: {
    text: 'The country you are a citizen of.',
    rules: ['Required'],
    example: 'Nigeria',
  },
  'education.*.name': {
    text: 'The full name of the school, college or university.',
    rules: ['At least one education entry is required', 'Use “Add Education” for more'],
    example: 'University of Ibadan',
  },
  'education.*.degree': {
    text: 'The qualification you obtained.',
    example: 'MPH, B.Sc, HND',
  },
  'education.*.major': {
    text: 'Your main course of study.',
    example: 'Public Health',
  },
  'education.*.date': {
    text: 'The date the qualification was awarded (or you graduated).',
  },
  'language_proficiency.*.proficiency_speaking': {
    text: 'How well you speak this language.',
    example: 'Excellent, Good or Fair',
  },
  'language_proficiency.*.proficiency_reading': {
    text: 'How well you read this language.',
    example: 'Excellent, Good or Fair',
  },
  'employment_history.*.employer_telephone': {
    text: 'A phone number for the employer, so your work history can be checked.',
    example: '+234 803 123 4567',
  },
  'special_consultant_services.*.services_performed': {
    text: 'Past consultancy work similar to this assignment — what you did and for whom.',
    example: 'Baseline survey design and data analysis for a USAID-funded HIV project',
  },
  'referees.*.name': {
    text: 'Someone who knows your work and agrees to be contacted about you.',
    rules: ['At least one referee is required', 'Name, email and phone number are all required'],
  },
  'referees.*.phone_number': {
    text: 'A phone number where your referee can be reached.',
    example: '+234 803 123 4567',
  },

  // ----- Adhoc job application (/adhoc-jobs/[id]) -----
  other_names: {
    text: 'Your first name and any middle names.',
    example: 'Amina Grace',
  },
  state_of_origin: {
    text: 'Your state of origin in Nigeria.',
    rules: ['Required'],
  },
  qualification: {
    text: 'List your educational qualifications and any certifications.',
    rules: ['Required'],
    example: 'B.Sc Microbiology (UNIJOS, 2018); Certificate in HIV Testing Services',
  },
  years_of_experience: {
    text: 'Total years of work experience relevant to this role.',
    rules: ['Required', 'Whole number, 0 or more'],
    example: '3',
  },

  // ----- Shared by job applications (consultant + adhoc) -----
  phone_number: {
    text: 'A phone number where we can reach you.',
    rules: ['Required'],
    example: '+234 803 123 4567',
  },

  // ----- Consultancy report (/consultant-portal/reports/create) -----
  executive_summary: {
    text: 'A short overview of the consultancy and its main results — what a busy reader needs to know.',
    rules: ['Required'],
  },
  achievements: {
    text: 'What you did during the period and what you delivered against your terms of reference.',
    rules: ['Required'],
    example: 'Trained 40 health workers in Kano; submitted draft M&E plan on 12 March.',
  },
  challenges_recommendations: {
    text: 'Problems that affected the work and what you suggest doing about them.',
    rules: ['Required'],
  },
  consultancy_duration: {
    text: 'Worked out automatically from the start and end dates of your contract.',
  },
  project: {
    text: 'The project your consultancy is under.',
    rules: ['Required'],
  },
  supervisor: {
    text: 'The person at AHNi who supervises your consultancy.',
    rules: ['Required'],
  },
  report_date: {
    text: 'The date you are submitting this report.',
    rules: ['Required'],
  },
  consultancy_start_date: {
    text: 'The first day of your consultancy. It is filled in from your contract where available.',
    rules: ['Required'],
  },
  consultancy_end_date: {
    text: 'The last day of your consultancy. It is filled in from your contract where available.',
    rules: ['Required'],
  },

  // ----- Travel request (/consultant-portal/travel-requests/create) -----
  other_visit_type: {
    text: 'Describe the kind of trip if none of the listed types fit.',
    rules: ['Required when the visit type is Other'],
    example: 'Research visit',
  },
  lga: {
    text: 'The Local Government Area you will visit, if you know it.',
    rules: ['Optional'],
  },
  special_requirements: {
    text: 'Anything special the trip needs, such as equipment, dietary or accessibility needs.',
    rules: ['Optional'],
  },
  expected_outcomes: {
    text: 'What you expect the trip to produce.',
    rules: ['Optional'],
    example: 'Training report and attendance list for 25 participants',
  },

  // ----- Vendor portal -----
  password: {
    text: 'The password for your vendor portal account.',
    rules: ['Required'],
  },
  'dispute_details.dispute_reason': {
    text: 'Explain why you disagree with the selected items, for example the quantity you actually delivered.',
    example: 'We delivered 200 cartons, not 180; signed waybill attached.',
  },
  vendor_notes: {
    text: 'Any comments for AHNi about this service order.',
    rules: ['Optional'],
  },
};

/** Help passed explicitly with `info={portalsFormHelp.x}` (raw labels, or names that clash). */
export const portalsFormHelp = {
  // ----- RFQ bid (vendor portal) -----
  rfqUnitPrice: {
    text: 'Your price for ONE unit of this item, in Naira. The total for the line is calculated for you.',
    rules: ['Required for every item', 'Must be greater than 0'],
    example: '₦2,500.00 × Qty 40 = ₦100,000.00',
  },
  rfqTotalPrice: {
    text: 'Unit price × quantity requested. Calculated automatically — you cannot edit it.',
  },
  rfqDeliveryTime: {
    text: 'How long after the order is confirmed you will deliver the items.',
    rules: ['Required'],
    example: '14 days from receipt of purchase order',
  },
  rfqPaymentTerms: {
    text: 'When and how you expect to be paid for this supply.',
    rules: ['Required'],
    example: '100% within 30 days of delivery and invoice',
  },
  rfqValidityPeriod: {
    text: 'How long your quoted prices remain valid after you submit.',
    rules: ['Required'],
    example: '90 days from submission',
  },
  rfqWarranty: {
    text: 'Any warranty or guarantee you offer on the goods. Leave blank if none.',
    example: '12 months manufacturer warranty',
  },

  // ----- RFP proposal (vendor portal) -----
  rfpProposalDetails: {
    text: 'Your proposal narrative: how you understand the requirement, your approach, team, timeline and why you are a good fit.',
    rules: ['Required', 'Between 50 and 10,000 characters'],
  },

  // ----- Vendor banking & tax (vendor portal profile) -----
  vendorAccountNumber: {
    text: 'The account payments should be made into. Nigerian bank accounts use a 10-digit NUBAN.',
    example: '0123456789',
  },
  vendorSortCode: {
    text: 'The bank branch sort code, if your bank provided one. Leave blank if you do not know it.',
  },
  vendorSwiftCode: {
    text: 'Only needed if you are paid from abroad. Your bank can give you its SWIFT/BIC code.',
    example: 'ZEIBNGLA',
  },
  vendorCurrency: {
    text: 'The currency you would like to be paid in.',
    rules: ['NGN, USD, EUR or GBP'],
  },
  vendorTaxId: {
    text: 'Your company Tax Identification Number (TIN), as issued by the tax authority (FIRS).',
  },
  // TODO(policy): confirm whether AHNI honours vendor-selected payment terms or applies its own standard terms.
  vendorPaymentTerms: {
    text: 'The number of days after invoicing that you expect to be paid.',
    rules: ['15, 30, 45 or 60 days'],
  },
  vendorRegistrationNumber: {
    text: 'Your CAC registration number (RC or BN) as recorded when you registered. It cannot be changed here.',
  },

  // ----- Vendor certifications -----
  certificationName: {
    text: 'The name of the certificate or licence you are uploading.',
    example: 'ISO 9001:2015, Tax Clearance Certificate, PCN Premises Licence',
  },
  certificationExpiry: {
    text: 'The date the certificate stops being valid. Certificates past this date show as Expired.',
  },
  certificationDocument: {
    text: 'A clear scan or photo of the certificate.',
    rules: ['PDF, JPG or PNG', 'Up to 10MB'],
  },

  // ----- Delivery / GRN / service orders -----
  deliveryDate: {
    text: 'The date the goods were delivered, or the date you plan to deliver them.',
  },
  trackingNumber: {
    text: 'The waybill or tracking number from your courier, so AHNI can follow the shipment. Leave blank for self-delivery.',
  },
  proofOfDelivery: {
    text: 'A signed delivery note, waybill or photo showing the goods were received.',
    rules: ['Optional', 'Image or PDF', 'Maximum 5MB'],
  },
  grnResponseType: {
    text: 'Your response to the Goods Received Note (AHNI’s record of what was received).',
    rules: [
      'Acknowledge — the GRN is correct',
      'Dispute — some items or quantities are wrong',
      'Provide Info — ask a question or add details',
    ],
  },
  grnDisputeItems: {
    text: 'Tick each item whose received or accepted quantity you disagree with.',
  },
  grnResponseMessage: {
    text: 'Explain your response. For a dispute, say what you believe the correct quantities are and why.',
    rules: ['At least 10 characters'],
  },
  serviceStartConfirmation: {
    text: 'The date you will start providing the service under this order.',
    rules: ['Required'],
  },

  // ----- Consultant portal -----
  paymentReason: {
    text: 'What this payment is for, including the period or deliverable it covers.',
    rules: ['Required'],
    example: 'Monthly consultancy fee for March 2026',
  },
  paymentDate: {
    text: 'The date you would like this payment to be processed.',
    rules: ['Required'],
  },
  paymentAmount: {
    text: 'The amount you are requesting, in Naira.',
    rules: ['Required', 'Must be greater than 0'],
    example: '₦450,000.00',
  },
  paymentDocuments: {
    text: 'Evidence for this request, such as your invoice, timesheet or report.',
    rules: ['At least one file is required', 'PDF, Word, Excel or image', 'Maximum 10MB per file'],
  },
  bulkTemplateFile: {
    text: 'Download the Excel template in Step 1, fill in the green columns, then upload it here.',
    rules: ['Excel only (.xlsx or .xls)', 'Maximum 10MB'],
  },
  timesheetPeriod: {
    text: 'The first and last day of the period this timesheet covers.',
    rules: ['Both dates are required', 'End date must be on or after the start date'],
  },
  timesheetActivity: {
    text: 'A short summary of the work you did during this period.',
    rules: ['Required'],
    example: 'Data quality assessment in 5 facilities, Bauchi',
  },
  travelVisitType: {
    text: 'The kind of trip. If none fit, choose Other and describe it.',
  },
  travelPurpose: {
    text: 'Why the trip is needed and what you aim to achieve.',
    rules: ['Required', 'At least 20 characters'],
  },
  travelAddress: {
    text: 'Where exactly you will be — facility, office or venue and its address.',
    rules: ['Required', 'At least 10 characters'],
    example: 'General Hospital Minna, Hospital Road, Minna, Niger State',
  },
  travelBudget: {
    text: 'Your best estimate of the trip cost in Naira, if you know it.',
    rules: ['Optional', 'Numbers only'],
  },
  consultantAccountNumber: {
    text: 'The account your consultancy fees should be paid into. Nigerian bank accounts use a 10-digit NUBAN.',
    rules: ['Required', 'Maximum 10 characters'],
    example: '0123456789',
  },
  consultantSortCode: {
    text: 'Your bank branch sort code, if you have it. Optional.',
  },
  consultantTin: {
    text: 'Your personal Tax Identification Number (TIN).',
    rules: ['Required'],
  },

  // ----- Job application (/jobs/[id]) -----
  applicantName: {
    text: 'Your full legal name, as it appears on your certificates and ID.',
    rules: ['Surname and First Name are required', 'Middle Name is optional'],
  },
  applicantPhone: {
    text: 'A phone number where we can reach you about this application.',
    rules: ['Required'],
    example: '+234 803 123 4567',
  },
  applicantCitizen: {
    text: 'Choose YES if you hold Nigerian citizenship. If NO, you will be asked whether you are authorised to work in Nigeria.',
    rules: ['Required'],
  },
  workedForAhniWhen: {
    text: 'The period you worked for AHNi, and your role if you remember it.',
    example: 'Jan 2020 – Dec 2021, Data Clerk',
  },
  professionalReferences: {
    text: 'People who know your work (e.g. former supervisors) and agree to be contacted.',
    rules: ['Referee 1 name, phone and email must be filled in to submit', 'Referees 2 and 3 are added if provided'],
  },
  hrContact: {
    text: 'Someone in the HR team of your current employer. Leave blank if this does not apply to you.',
  },
  resume: {
    text: 'Your up-to-date CV.',
    rules: ['Required', 'PDF, DOC or DOCX', 'Maximum 5MB'],
  },
  coverLetter: {
    text: 'A short letter explaining why you are suited to this role.',
    rules: ['Optional', 'PDF, DOC or DOCX', 'Maximum 5MB'],
  },

  // ----- Onboarding / pre-boarding (new hires via emailed link) -----
  ninNumber: {
    text: 'Your 11-digit National Identification Number (NIN) from NIMC.',
    example: '12345678901',
  },
  bvn: {
    text: 'Your 11-digit Bank Verification Number. Dial *565*0# on the phone line linked to your bank to see it.',
  },
  onboardingTaxId: {
    text: 'Your personal Tax Identification Number (TIN), if you have one.',
  },
  onboardingAccountNumber: {
    text: 'The account your salary should be paid into. Nigerian bank accounts use a 10-digit NUBAN.',
    example: '0123456789',
  },
  onboardingAccountName: {
    text: 'The account name exactly as your bank shows it.',
  },
  emergencyContact: {
    text: 'The person we should call first if something happens to you at work.',
    example: 'Spouse, parent or sibling',
  },
  nextOfKin: {
    text: 'Your closest relative, recorded in your staff file. This can be the same person as your emergency contact.',
  },
} satisfies Record<string, FieldHelp>;
