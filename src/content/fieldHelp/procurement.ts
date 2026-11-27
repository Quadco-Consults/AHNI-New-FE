/**
 * ⓘ field help — Procurement (dashboard + procurement-management).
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

export const procurementHelp: Record<string, FieldHelp> = {
  // ----- Purchase request (standalone / from memo) -----
  date_required: {
    text: 'The date the goods or services must be delivered or available. Leave enough time for sourcing, approvals and delivery.',
  },
  deliver_to: {
    text: 'The AHNI office or location the goods should be delivered to.',
  },
  special_instruction: {
    text: 'Anything the procurement team or vendor must know: specifications, brand restrictions, delivery instructions.',
    rules: ['Required — pre-filled with "Standard procurement request" if left empty'],
    example: 'HP LaserJet-compatible toner only; deliver to the Abuja store before 10am.',
  },
  procurement_plan_reference: {
    text: 'The reference of the procurement plan line this request carries out, so plan execution can be tracked.',
    example: 'PHO/OODC/1.1',
  },
  procurement_start_date: {
    text: 'When procurement for this request is planned to start, as recorded in the procurement plan.',
  },
  // TODO(policy): confirm when each mode applies under AHNI / donor procurement policy.
  mode_of_procurement: {
    text: 'How the goods or services will be sourced.',
    rules: [
      'Local or International Procurement',
      'Contracted Service (SLA) — an ongoing service agreement',
      'Direct Contracting / Single Source, or Sole Source — only one supplier is approached',
    ],
  },
  // Thresholds verified in ahni-be procurements/utils/procurement_method_classifier.py
  // (the system suggests a method; it does not block a different choice).
  // TODO(policy): confirm these match the signed procurement policy.
  procurement_method: {
    text: 'The sourcing method used for this purchase. The system suggests one from the total value and type of purchase; choose differently only if policy allows.',
    rules: [
      'Goods (total value): up to ₦50,000 Micro Purchase · up to ₦500,000 Local Shopping · up to ₦5m RFQ · up to ₦50m NLCB · above ₦50m NCB',
      'Works: below ₦50m RFQ · ₦50m+ RFP · ₦100m+ NCB. Professional services: below ₦50m RFQ · ₦50m+ RFP',
      'Competitive bidding: ICB / ILCB (international), NCB / NLCB (national); "Limited" = invited vendors only',
      'Shopping (national / local) and Micro Purchase — quotation-based methods',
      'RFQ — price quotations; RFP — technical and financial proposals',
      'Single / Sole Source — one supplier only',
    ],
  },

  // ----- Memo routing (verified: CC = reviewers, Through = authorisers) -----
  through: {
    text: 'The person(s) the memo goes THROUGH — they authorise it after it has been reviewed.',
    rules: ['Order: CC (review) → Through (authorise) → Approver'],
  },
  copy: {
    text: 'People copied (CC) on the memo — they REVIEW it first.',
    rules: ['Order: CC (review) → Through (authorise) → Approver'],
  },

  // ----- Purchase / service orders -----
  payment_terms: {
    text: 'When and how the vendor will be paid.',
    example: '100% within 30 days of delivery and invoice; or 50% advance, 50% on completion',
  },
  delivery_lead_time: {
    text: 'How long the vendor needs to deliver after receiving the order.',
    example: '14 days from PO date',
  },
  transaction_type: {
    text: 'The kind of transaction. It sets the Withholding Tax (WHT) rate deducted from the vendor payment.',
    rules: [
      'Supply of Goods — WHT 2%',
      'Professional Services — WHT 5%',
      'Other Services / Rent / Contracts — WHT 10%',
      'Dividends — WHT 10%',
    ],
  },

  // ----- Activity memo expenses -----
  'expenses.*.quantity': {
    text: 'How many units are needed. For a Service line this is the number of persons.',
    rules: ['0 to 9,999,999,999'],
  },
  'expenses.*.unit_cost': {
    text: 'Cost of ONE unit (or one person per duration unit for services) in Naira — not the line total.',
    rules: ['Up to 10 digits before the decimal point'],
    example: '₦15,000 per participant per day',
  },
  'expenses.*.duration': {
    text: 'How long the service is needed, in the Duration Unit chosen next to it. Defaults to 1 if empty.',
    example: '3 (months)',
  },
  'expenses.*.num_of_facility': {
    text: 'Number of facilities or sites the service covers. Defaults to 1 if empty.',
  },
  'expenses.*.uom': {
    text: 'Unit of Measure — filled in from the selected item and cannot be edited here. Change it on the item in Config → Items.',
    example: 'pieces, packs, litres',
  },
  'expenses.*.total_cost': {
    text: 'Calculated automatically.',
    rules: ['Goods / Work: Quantity × Unit Cost', 'Service: # of Persons × Duration × # of Facilities × Unit Cost'],
    example: '20 persons × 3 days × 2 facilities × ₦15,000 = ₦1,800,000',
  },

  // ----- Activity memo header -----
  activity: {
    text: 'The workplan activity this memo funds. Optional, but linking it ties the spend to the workplan.',
  },
  requested_date: {
    text: 'The date the memo is raised / the activity funds are requested.',
  },

  // ----- RFQ / RFP creation -----
  rfq_id: {
    text: 'Unique reference for this RFQ, quoted by vendors and on the CBA and PO.',
    rules: ['Required', 'Generated automatically as RFQ-<EOI number>-<year> when created from an EOI'],
  },
  rfp_id: {
    text: 'Unique reference for this RFP, quoted by vendors in their proposals.',
    example: 'AHNI/RFP/2024/001',
  },
  background: {
    text: 'Context vendors need: why AHNI is buying, the project it supports and what is expected.',
  },
  request_type: {
    text: 'The type of solicitation document vendors receive.',
    rules: ['Request for Quotation — vendors submit prices', 'Invitation to Tender — a formal tender'],
  },
  job_category: {
    text: 'Whether this solicitation is for Goods or Services.',
  },
  procurement_type: {
    text: 'Procurement — a programme or operational purchase; Administrative — an admin (internal) requirement.',
  },
  eoi_tender: {
    text: 'The Expression of Interest this solicitation follows on from, if any.',
  },
  opening_date: {
    text: 'Date the solicitation opens to vendors.',
  },
  closing_date: {
    text: 'Last date vendors can submit. Should be after the Opening Date.',
  },
  budget_range: {
    text: 'Indicative budget for the work. Optional.',
    example: '₦5M – ₦10M',
  },
  // TODO(policy): confirm standard RFP criteria and weights; the placeholder is only an example.
  evaluation_criteria: {
    text: 'How proposals will be scored. List each criterion with its weight; weights should add up to 100%.',
    example: 'Technical experience 40%, Financial capacity 30%, Value for money 30%',
  },
  qualification_criteria: {
    text: 'Minimum pass/fail requirements a vendor must meet before its proposal is scored.',
    example: 'CAC registration; current tax clearance certificate',
  },
  'criteria.*.criteria': {
    text: 'A requirement vendors must respond to in their bid. Add one row per criterion.',
    rules: ['Options come from Procurement → Modules → Solicitation evaluation criteria'],
  },
  'lots.*.estimated_budget': {
    text: 'Your cost estimate for this lot in Naira. Optional.',
    example: '5000000',
  },
  'items.*.lot': {
    text: 'The lot (package) this item belongs to. Vendors bid per lot.',
    rules: ['Required when the tender uses multiple lots', 'Optional for single-lot tenders ("No Lot Required")'],
  },
  'items.*.unit': {
    text: 'Unit of Measure the quantity is counted in. Filled in from the item when available.',
    example: 'pieces, cartons, kg, metres',
  },
  'items.*.specifications': {
    text: 'Technical details vendors must meet for this item (size, standard, brand equivalence, packaging).',
    example: 'A4, 80gsm, white, 500 sheets per ream',
  },

  // ----- Manual bid entry (RFQ) -----
  validity_period: {
    text: 'How long the vendor’s prices remain valid.',
    example: '90 days',
  },
  warranty: {
    text: 'Warranty the vendor offers on the goods or work, as stated in the bid.',
    example: '12 months',
  },
  brand_quoted: {
    text: 'Brand or manufacturer of the items the vendor quoted.',
  },
  currency: {
    text: 'Currency the vendor wants to be paid in.',
    rules: ['Naira, USD or EUR'],
  },
  has_bank_account: {
    text: 'Whether the vendor has a corporate bank account, as stated in the bid.',
  },
  is_cac_registered: {
    text: 'Whether the vendor is registered with the Corporate Affairs Commission (CAC).',
  },
  previous_experience: {
    text: 'Whether the vendor has supplied AHNI before.',
  },

  // ----- Competitive bid analysis -----
  cba_type: {
    text: 'Who evaluates the bids.',
    rules: [
      'COMMITTEE — selected team members score the bids; pick them below',
      'NON COMMITTEE — no evaluation committee is set up',
    ],
  },
  cba_date: {
    text: 'The date the bid analysis is carried out.',
  },
  lot: {
    text: 'For multi-lot tenders, the lot this analysis covers. Bids are compared lot by lot.',
  },
  assignee: {
    text: 'The procurement officer responsible for this CBA. Defaults to the officer the purchase request is assigned to.',
  },

  // ----- Vendor performance -----
  vendor_service: {
    text: 'The goods or service the vendor delivered that you are reviewing.',
    example: 'Printing of training materials',
  },
  location_of_service: {
    text: 'Where the vendor delivered the goods or service.',
    example: 'AHNI Abuja office; Kano state office',
  },
  reviewed_period_start: {
    text: 'Start of the period this performance review covers.',
  },
  reviewed_period_end: {
    text: 'End of the period this performance review covers.',
  },

  // ----- Vendor registration -----
  type_of_business: {
    text: 'Legal form of the company as registered with CAC.',
    rules: ['Limited Liability', 'Public Limited Company', 'Registered Business Enterprise'],
  },
  year_or_incorperation: {
    text: 'Year the company was incorporated, as shown on the CAC certificate.',
    rules: ['4-digit year'],
    example: '2015',
  },
  company_registration_number: {
    text: 'The CAC registration number (RC for companies, BN for business names).',
    example: 'RC 1234567',
  },
  tin: {
    text: 'The vendor’s Tax Identification Number issued by FIRS.',
    example: '12345678-0001',
  },
  website: {
    text: 'Company website. "https://" is added automatically if left out.',
    example: 'example.com.ng',
  },
  nature_of_business: {
    text: 'What the company mainly does or supplies.',
    example: 'Supply of medical consumables',
  },
  company_name: {
    text: 'The vendor’s registered company name, exactly as on the CAC certificate.',
    rules: ['Required'],
  },
  email: {
    text: 'The vendor’s email address. AHNI sends notices and correspondence about this registration or bid to it.',
    rules: ['Required', 'Must be a valid email address'],
    example: 'info@company.com.ng',
  },
  mobile_number_1: {
    text: 'The company’s main phone number.',
    rules: ['Required'],
    example: '08031234567',
  },
  mobile_number_2: {
    text: 'An alternative company phone number. Optional.',
  },
  mobile_number_3: {
    text: 'Another alternative company phone number. Optional.',
  },
  state: {
    text: 'The Nigerian state where the company’s head office is located.',
    rules: ['Required'],
  },
  company_address: {
    text: 'The company’s full head-office address.',
    rules: ['Required'],
    example: '12 Adeola Odeku Street, Victoria Island, Lagos',
  },
  company_chairman: {
    text: 'Full name of the company’s Chairman or Managing Director.',
    rules: ['Required'],
  },
  bank_name: {
    text: 'The bank the company uses (its bankers).',
    rules: ['Required'],
    example: 'Zenith Bank Plc',
  },
  bank_address: {
    text: 'Address of the bank branch where the company holds its account.',
    rules: ['Required'],
  },
  account_name: {
    text: 'The name on the company’s bank account. Payments are made to this account, so it should match the company name.',
    rules: ['Required'],
  },
  number_of_permanent_staff: {
    text: 'How many permanent (full-time) employees the company has. Optional.',
    example: '25',
  },
  submitted_categories: {
    text: 'The categories of goods or services the company can supply. Select every category that applies; you can be prequalified for these.',
  },

  // ----- Prequalification -----
  approved_categories: {
    text: 'Tick the categories, from those the vendor applied for, in which the vendor is approved (prequalified).',
  },

  // ----- Vendor EOI response -----
  contact_person: {
    text: 'Name of the person AHNI should contact about this submission.',
    rules: ['Required'],
  },
  phone: {
    text: 'Phone number of the contact person.',
    rules: ['Required'],
    example: '08031234567',
  },
  business_address: {
    text: 'The company’s full business address.',
  },
  business_registration_number: {
    text: 'The company’s CAC registration number (RC or BN).',
    example: 'RC 1234567',
  },
  tax_identification: {
    text: 'The company’s Tax Identification Number (TIN) issued by FIRS.',
    example: '12345678-0001',
  },
  years_in_business: {
    text: 'How many years the company has been operating.',
    example: '8',
  },
  annual_turnover: {
    text: 'The company’s annual turnover in US dollars, as in its latest financial statements.',
  },
  certifications: {
    text: 'Certifications, licences and accreditations the company holds that are relevant to this opportunity.',
    example: 'ISO 9001:2015; PCN premises licence',
  },
  company_profile: {
    text: 'A short overview of the company: history, size and core competencies.',
    rules: ['Required'],
  },
  relevant_experience: {
    text: 'Similar contracts or projects the company has delivered, with clients and results.',
    rules: ['Required'],
  },
  proposed_approach: {
    text: 'How the company plans to meet the requirements described in the EOI.',
    rules: ['Required'],
  },
  technical_proposal: {
    text: 'Technical details of the offer: specifications, methodology and how quality will be assured.',
  },
  implementation_timeline: {
    text: 'The proposed delivery timeline with key milestones.',
    example: 'Mobilisation week 1; delivery week 4; training week 5',
  },
  team_composition: {
    text: 'The team that will deliver the work: structure and key personnel with their roles.',
  },
  bid_amount: {
    text: 'The total amount of the bid in US dollars.',
  },
  financial_proposal: {
    text: 'A breakdown of the bid amount and the financial terms (payment terms, taxes, validity).',
  },

  // ----- EOI / solicitation setup -----
  eoi_number: {
    text: 'The reference number of this Expression of Interest. Vendors quote it, and RFQs created from it carry it.',
    rules: ['Required'],
  },
  financial_year: {
    text: 'The financial year this record belongs to.',
    rules: ['Required'],
  },
  lot_mode: {
    text: 'How the tender is packaged.',
    rules: [
      'Single Lot — all items in one package; vendors bid on everything together',
      'Multiple Lots — one lot per selected category; vendors bid on the lots they specialise in',
    ],
  },
  categories: {
    text: 'The vendor categories this EOI or solicitation is for. Vendors registered in these categories are the ones targeted.',
  },
  selected_vendors: {
    text: 'The specific vendors invited to respond to this solicitation.',
  },
  title: {
    text: 'A short title for the solicitation that vendors will see.',
    rules: ['Required'],
    example: 'Supply of Laboratory Reagents to State Offices',
  },
  purchase_request: {
    text: 'The approved purchase request this document is raised from.',
  },
  packet_number: {
    text: 'The number that identifies this lot (packet) in the tender.',
    rules: ['Required', 'Whole number, 1 or more'],
    example: '1',
  },
  uom: {
    text: 'Unit of Measure — what one unit of this item means. Purchase requests and orders count quantities in it.',
    rules: ['Required'],
    example: 'pieces, packs, cartons, litres',
  },

  // ----- RFP content -----
  project_scope: {
    text: 'The work to be done: what is included, where and for whom.',
  },
  objectives: {
    text: 'What AHNI wants to achieve with this engagement.',
  },
  deliverables: {
    text: 'The specific outputs the vendor must hand over.',
    example: 'Inception report; trained staff list; final report',
  },
  timeline: {
    text: 'How long the engagement will run.',
    example: '6 months, 1 year, ongoing',
  },
  technical_requirements: {
    text: 'Specific technical specifications or standards proposals must meet. Optional.',
  },

  // ----- RFQ distribution / advertisement -----
  // TODO(policy): confirm when each solicitation type may be used (value thresholds, number of vendors).
  solicitation_type: {
    text: 'How the RFQ is distributed to vendors.',
    rules: [
      'Limited Solicitation — all prequalified vendors in the selected categories',
      'Closed Solicitation — only the prequalified vendors you select',
      'Single Sourcing — one specific prequalified vendor',
      'National Open Tender — creates a public EOI instead of sending directly to vendors',
    ],
  },
  // TODO(policy): confirm the minimum prequalification score vendors need.
  min_qualification_score: {
    text: 'Only vendors with at least this prequalification score are treated as eligible. Optional.',
    rules: ['0 – 100'],
  },
  geographical_restrictions: {
    text: 'Regions vendors must be located in or able to serve. Separate several with commas. Optional.',
    example: 'Lagos, Kano, FCT',
  },
  require_certifications: {
    text: 'Certifications eligible vendors must hold. Separate several with commas. Optional.',
    example: 'ISO 9001, NAFDAC registration',
  },
  estimated_value: {
    text: 'Your estimate of the total value of the RFQ, in US dollars. Optional.',
  },
  technical_requirements_summary: {
    text: 'A short summary of the key technical requirements, shown in the advertisement.',
    rules: ['Required'],
  },
  submission_deadline: {
    text: 'Date and time by which vendors must submit. Should be after the Opening Date.',
    rules: ['Required'],
  },
  contact_person_name: {
    text: 'The AHNI staff member vendors should contact with questions about this RFQ.',
    rules: ['Required'],
  },
  contact_person_email: {
    text: 'Email address vendors should use for questions about this RFQ.',
    rules: ['Required', 'Must be a valid email address'],
  },
  contact_person_phone: {
    text: 'Phone number vendors can call about this RFQ. Optional.',
  },
  documents_available: {
    text: 'Tick if vendors can download the solicitation documents.',
  },
  pre_bid_meeting_date: {
    text: 'Date and time of the pre-bid meeting where vendors can ask questions. Optional.',
  },
  pre_bid_meeting_location: {
    text: 'Where the pre-bid meeting takes place: an address or an online meeting link. Optional.',
  },
  pre_bid_meeting_mandatory: {
    text: 'Tick if vendors must attend the pre-bid meeting.',
  },

  // ----- CBA setup & approval -----
  committee_members: {
    text: 'The AHNI staff who make up the evaluation committee for a Committee CBA.',
    rules: ['Internal staff only; vendors and external consultants cannot be selected'],
  },
  reviewers: {
    text: 'Staff who review the CBA — step 1 of its approval.',
    rules: ['At least one', 'Order: Reviewers → Authorisers → Approvers'],
  },
  authorisers: {
    text: 'Staff who authorise the CBA after it has been reviewed — step 2 of its approval.',
    rules: ['At least one', 'Order: Reviewers → Authorisers → Approvers'],
  },
  approvers: {
    text: 'Staff who give final approval to the CBA — step 3 of its approval.',
    rules: ['At least one', 'Order: Reviewers → Authorisers → Approvers'],
  },
  remarks: {
    text: 'Your comments on this CBA decision. Explain the reason if you reject it.',
  },

  // ----- Purchase request header & sign-off -----
  ref_number: {
    text: 'The purchase request reference. Generated automatically by the system and cannot be edited.',
  },
  date_of_request: {
    text: 'The date the purchase request is raised.',
    rules: ['Required'],
  },
  requesting_department: {
    text: 'The department asking for the goods or services.',
    rules: ['Required'],
  },
  requested_by: {
    text: 'The person raising the request. Set automatically to you, or to the activity memo’s requester when created from a memo.',
  },
  reviewed_by: {
    text: 'The person who reviews this request or order first, before it goes for authorisation.',
    rules: ['Order: Reviewer → Authoriser → Approver'],
  },
  authorised_by: {
    text: 'The person who authorises this request after it has been reviewed.',
    rules: ['Order: Reviewer → Authoriser → Approver'],
  },
  authorized_by: {
    text: 'The person who authorises this order after it has been reviewed.',
    rules: ['Order: Reviewer → Authoriser → Approver'],
  },
  approved_by: {
    text: 'The final approver — the last person to sign off, after review and authorisation.',
  },
  vendor_representative_name: {
    text: 'Name of the vendor’s authorised representative who will sign the order. Optional.',
    example: 'MD, CEO or contact person',
  },

  // ----- Activity memo -----
  subject: {
    text: 'A short subject line for the memo.',
    example: 'Request for funds for quarterly data review meeting in Kano',
  },
  comment: {
    text: 'The body of the memo: what is requested, why, and any other notes for the approvers.',
  },
  // TODO(policy): confirm FCO / budget line / cost coding definitions with Finance.
  fconumber: {
    text: 'FCO (Funding/Cost Object) — the funding code(s) the costs will be charged to. You can select more than one.',
  },
  budget_line: {
    text: 'The line in the approved project budget that will cover these costs.',
  },
  modules: {
    text: 'The programme module(s) the activity belongs to. Modules are set up under Programs → Modules.',
  },
  cost_categories: {
    text: 'The budget cost category the expenses fall under.',
  },
  cost_grouping: {
    text: 'The cost grouping used to report these expenses. Optional.',
  },
  cost_input: {
    text: 'The cost input (type of expense) used for budget tracking.',
  },
  funding_source: {
    text: 'The donor or grant funding this activity.',
  },
  intervention_areas: {
    text: 'The programme intervention area(s) this activity supports.',
  },

  // ----- Procurement plan -----
  project: {
    text: 'The project (grant) the procurement plan belongs to.',
    rules: ['Required'],
  },
  milestone_name: {
    text: 'A short name for this procurement milestone.',
    rules: ['Required'],
    example: 'Bids opened',
  },
  milestone_description: {
    text: 'What has to happen for this milestone to be complete.',
    rules: ['Required'],
  },

  // ----- Vendor performance -----
  // TODO(policy): confirm the supervisor’s role in a vendor performance review.
  supervisors: {
    text: 'The staff member(s) supervising this vendor performance review.',
  },
};

/**
 * Help for fields whose `name` means different things in different procurement forms
 * (or that render outside the mapped routes), and for raw labels / table headers.
 * Passed explicitly: `info={procurementFormHelp.rfqTenderType}`.
 */
export const procurementFormHelp = {
  // ----- Financial coding (activity memo / memo edit) -----
  // TODO(policy): confirm FCO / budget line / cost coding definitions with Finance.
  fco: {
    text: 'FCO (Funding/Cost Object) — the funding code(s) the costs will be charged to. You can select more than one.',
  },
  budgetLine: {
    text: 'The line in the approved project budget that will cover these costs.',
  },
  module: {
    text: 'The programme module(s) the activity belongs to. Modules are set up under Programs → Modules.',
  },
  costCategory: {
    text: 'The budget cost category the expenses fall under.',
  },
  costGrouping: {
    text: 'The cost grouping used to report these expenses. Optional.',
  },
  costInput: {
    text: 'The cost input (type of expense) used for budget tracking.',
  },
  fundingSource: {
    text: 'The donor or grant funding this activity.',
  },
  interventionArea: {
    text: 'The programme intervention area(s) this activity supports.',
  },
  memoApprover: {
    text: 'The person the memo is addressed to ("TO") — the final approver.',
  },
  expenseType: {
    text: 'Choose the kind of line first; it filters the item list and decides how the total is calculated.',
    rules: [
      'Regular Item (Goods) — Quantity × Unit Cost',
      'Service/Personnel — also asks for duration and # of facilities',
      'Work — items set up with Item Type "WORK"',
    ],
  },

  // ----- Item tables (PR / PO / SO) -----
  itemFco: {
    text: 'FCO / budget line (Funding/Cost Object) this item is charged to.',
  },
  itemUom: {
    text: 'Unit of Measure — what one unit of quantity means. Filled in from the item where available.',
    example: 'pieces, packs, cartons, litres',
  },
  itemUnitCost: {
    text: 'Price of ONE unit in Naira. The line total is Quantity × Unit price and is calculated for you.',
    example: '10 cartons × ₦8,500 = ₦85,000',
  },
  poPurchaseRequest: {
    text: 'The approved purchase request this order fulfils. Not needed when the order is created from a CBA.',
  },

  // ----- RFQ / RFP creation -----
  // TODO(policy): confirm when each tender type may be used (value thresholds, number of vendors).
  rfqTenderType: {
    text: 'How vendors are invited to quote.',
    rules: [
      'Single Source / Closed Source — only the vendors you select are invited',
      'Limited Solicitation — vendors in the categories you choose',
      'Opened Source / National Open Tender — open solicitation, not limited to selected vendors',
      'Set to National Open Tender automatically when created from an Open Tender EOI',
    ],
  },
  rfpTenderType: {
    text: 'How vendors are invited to submit proposals: National Open Tender (open to all), Limited Solicitation (selected categories) or Single Source.',
  },
  selectedVendors: {
    text: 'The vendors invited to quote. Shown for Closed Source and Single Source tenders. Hold Ctrl/Cmd to select several.',
  },
  rfqItemQuantity: {
    text: 'How many units you need, counted in the UOM beside it.',
    rules: ['Required, at least 1'],
  },
  lotCategories: {
    text: 'The vendor categories (from the EOI) this lot covers. Select at least one.',
  },

  // ----- EOI -----
  eoiType: {
    text: 'New Vendor — invites vendors to register / prequalify. Open Tender — an open solicitation that leads to an RFQ or RFP.',
  },
  eoiSolicitation: {
    text: 'The solicitation that follows this Open Tender: RFQ (price quotations) or RFP (technical and financial proposals).',
  },
  eoiStartDate: {
    text: 'The date the EOI opens. Past dates cannot be selected.',
  },
  eoiEndDate: {
    text: 'The last day the EOI is open. Cannot be before the Start Date.',
  },

  // ----- CBA evaluation & approval -----
  committeeTechnicalScore: {
    text: 'Score for experience, team and methodology.',
    rules: ['0 – 40 points', 'Total of all four sections is out of 100'],
  },
  committeeFinancialScore: {
    text: 'Score for the vendor’s financial capacity, stability and bank references.',
    rules: ['0 – 20 points'],
  },
  committeeCommercialScore: {
    text: 'Score for price competitiveness and value for money.',
    rules: ['0 – 30 points'],
  },
  committeeDocumentsScore: {
    text: 'Score for completeness and validity of the documents submitted.',
    rules: ['0 – 10 points'],
  },
  memberTechnicalScore: {
    text: 'Your technical score for this vendor.',
    rules: ['0 – 100', 'Overall = 70% Technical + 30% Price', '80+ Excellent, 60–79 Good, below 60 Poor'],
  },
  memberPriceScore: {
    text: 'Your price score for this vendor (competitiveness, value for money).',
    rules: ['0 – 100', 'Counts for 30% of the overall score'],
  },
  approvalSignature: {
    text: 'Type your full name. It is recorded as your signature on this approval step and is required to approve.',
  },

  // ----- Vendor performance / price intelligence -----
  evaluators: {
    text: 'Staff who will score this vendor’s performance.',
  },
  priceSource: {
    text: 'Where the price came from, so others can judge how reliable it is.',
    rules: ['Market Survey, Vendor Quote, Online Research, Phone Inquiry or Other'],
  },
} satisfies Record<string, FieldHelp>;
