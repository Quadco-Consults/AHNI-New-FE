/**
 * ⓘ field help — Finance.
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

// The route map `financeHelp` (looked up by field name) is at the end of this file, because it
// reuses entries from `financeFormHelp`.

/** Explicit help, passed as `content={financeFormHelp.x}` / `info={financeFormHelp.x}`. */
export const financeFormHelp = {
  // ----- Chart of accounts (AccountForm) -----
  accountCode: {
    text: 'The unique number that identifies this account in the chart of accounts and on journals and reports.',
    rules: ['Required'],
    example: '1110 – Checking Account (NGN); 6000 – Expenses',
  },
  accountType: {
    text: 'The main class of the account. It decides which financial statement the balance appears on.',
    rules: [
      'Assets / Liabilities / Equity → Balance Sheet',
      'Revenue / Expenses → Income Statement',
      'Changing the type clears the detail type',
    ],
  },
  quickbooksAccountType: {
    text: 'A more specific classification within the Account Type (for example Bank or Fixed Asset). Only detail types that belong to the selected Account Type are listed.',
    example: 'Account Type Assets → Bank, Fixed Asset, Accounts Receivable…',
  },
  parentAccount: {
    text: 'Groups this account under a header account so reports can roll up sub-accounts into one total. Choose “No Parent” for a top-level account.',
    rules: ['Only accounts marked as Header Account are listed'],
    example: '1110 Checking Account – NGN under 1100 Cash and Cash Equivalents',
  },
  headerAccount: {
    text: 'A header is a grouping account that other accounts sit under; it summarises its sub-accounts. Leave off for an account you post transactions to.',
  },

  // ----- Journal entries (JournalEntryForm) -----
  entryDate: {
    text: 'The accounting date of the entry. It decides which month/period the amounts are reported in.',
  },
  journalReference: {
    text: 'Optional reference that links the entry to its source document so it can be traced later.',
    example: 'PV-2026-0142, bank transfer ref, invoice number',
  },
  balanceCheck: {
    text: 'A journal entry can only be saved when total debits equal total credits.',
    rules: ['At least 2 lines', 'Difference must be zero (within 0.01)'],
  },
  debit: {
    text: 'Enter on a line where the account increases for assets/expenses (or decreases for liabilities, equity, revenue). Use either Debit or Credit on a line, not both.',
    example: 'Paying ₦50,000 rent: Debit Rent Expense ₦50,000',
  },
  credit: {
    text: 'Enter on a line where the account increases for liabilities, equity or revenue (or decreases for assets). Total credits must equal total debits.',
    example: 'Paying ₦50,000 rent from the bank: Credit Bank ₦50,000',
  },

  // ----- Payments -----
  paymentVoucher: {
    text: 'A payment request is the approved request for money; a payment voucher is the finance document that authorises paying it from a specific bank account and expense account.',
    rules: [
      'WHT/VAT shown above are deducted from the gross amount',
      'Withholdings are recorded for the next tax remittance',
    ],
  },
  receivingBankAccount: {
    text: 'The bank account the requested funds will be transferred into, usually the location’s project account.',
    rules: ['No tax is deducted on this internal fund transfer'],
  },

  // ----- Tax set-up (TaxTypeForm / TaxCodeForm) -----
  taxCategory: {
    text: 'The family of tax this type belongs to. It is used to group deductions in tax remittances and the tax summary report.',
    rules: [
      'WHT — Withholding Tax deducted from payments to vendors',
      'VAT — Value Added Tax',
      'PAYE — tax deducted from staff salaries',
      'Other — any other statutory deduction',
    ],
  },
  taxRate: {
    text: 'The percentage applied to the gross amount.',
    rules: ['Between 0 and 100', 'Up to 2 decimal places'],
    example: 'VAT 7.5; WHT on contracts 5; WHT on consultancy 10',
  },
  taxTypeCode: {
    text: 'A short unique code used to identify this tax type in lists and reports.',
    example: 'WHT-PROF, VAT-STD',
  },
  taxCode: {
    text: 'Short unique code for this tax. Use Auto Generate to build one from the tax type; it is saved in capitals.',
    example: 'VAT-001, WHT-002',
  },
  calculationMethod: {
    text: 'Percentage — the rate is a % of the amount. Fixed Amount — the same amount is charged regardless of the transaction value.',
  },
  taxCodeRate: {
    text: 'The rate for this tax code: a % when the method is Percentage, or an amount when it is Fixed Amount.',
    rules: ['Must be between 0 and 100'],
    example: 'Nigeria VAT 7.5; Contract WHT 5.0',
  },
  effectiveDate: {
    text: 'The first date this tax code applies. Add an expiry date if it stops applying.',
    rules: ['Required', 'Expiry date (if any) must be after this date'],
  },
  compoundTax: {
    text: 'Tick if this tax is calculated on an amount that already includes another tax (tax on tax). Leave unticked for most taxes.',
  },
  taxAccountCode: {
    text: 'The chart-of-accounts code the tax amounts post to, so deductions land in the right payable account automatically.',
    example: '2200 – Tax Payable',
  },

  // ----- Tax remittance -----
  remittancePeriod: {
    text: 'The date range of deductions to include. All pending withholdings for the selected authority and tax type within these dates are batched into one remittance.',
    rules: ['Defaults to the current month'],
  },
  remittanceStatus: {
    text: 'Submitted — the return has been filed with the tax authority but not yet paid. Paid — payment has been made.',
    rules: ['Paid requires remittance date, payment reference, bank account and chart of account'],
  },

  // ----- Classifications (budget structure) -----
  fcoNumber: {
    text: 'The funding source (FCO) number. It is the top level of the budget structure: FCO Number → Cost Category → Cost Grouping → Cost Input → Budget Line.',
  },
  fcoCode: {
    text: 'Short unique code for this FCO number, used on budget lines and reports.',
  },
  costCategoryParent: {
    text: 'The FCO number (funding source) this cost category belongs to.',
    rules: ['Required', 'Structure: FCO Number → Cost Category → Cost Grouping → Cost Input → Budget Line'],
  },
  costGroupingParent: {
    text: 'The cost category this grouping sits under.',
    rules: ['Required', 'Structure: FCO Number → Cost Category → Cost Grouping → Cost Input → Budget Line'],
  },
  costInputParent: {
    text: 'The cost grouping this cost input sits under.',
    rules: ['Required', 'Structure: FCO Number → Cost Category → Cost Grouping → Cost Input → Budget Line'],
  },
  standardRate: {
    text: 'The usual unit cost for this input, per the unit of measure entered.',
    rules: ['Optional', 'Cannot be negative'],
    example: 'Unit of measure “day” · Standard rate 25,000 (₦ per day)',
  },
  budgetLineParent: {
    text: 'The cost input this budget line belongs to. Budget lines are the lowest level that spending is charged against.',
    rules: ['Required'],
  },
  // TODO(policy): confirm how Budget Line "Account Code" differs from "GL Account" (both are free text in the form).
  budgetLineAccountCode: {
    text: 'The chart-of-accounts code that spending on this budget line posts to.',
    example: '6000',
  },
  // TODO(policy): confirm how Budget Line "GL Account" differs from "Account Code".
  budgetLineGlAccount: {
    text: 'The general-ledger account reference for this budget line, if different from the account code.',
  },

  // ----- Banking -----
  bankGlAccount: {
    text: 'The chart-of-accounts (general ledger) account this bank account’s balance is reported under. Pick the one that matches the account type and currency.',
    example: '1110 – Checking Account (NGN); 1111 – Checking Account (USD)',
  },
  bankAccountType: {
    text: 'How the bank classifies the account. Use Checking for current accounts used for day-to-day payments.',
  },
  bankCurrency: {
    text: 'The currency the account is held in. It cannot be mixed: transfers only go between accounts of the same currency; use Convert USD to NGN to move between currencies.',
  },
  exchangeRate: {
    text: 'Naira received for each US dollar, as quoted by the bank or bureau on the day of conversion.',
    rules: ['Required, greater than 0', 'NGN equivalent = USD amount × rate'],
    example: '$10,000 × ₦1,580.50 = ₦15,805,000',
  },
  bankCharges: {
    text: 'Fees the bank or bureau deducted for the conversion, in Naira. They are subtracted from the NGN equivalent.',
    rules: ['Net NGN deposited = NGN equivalent − bank charges'],
  },
  transferToAccount: {
    text: 'The account receiving the money.',
    rules: ['Only accounts in the same currency as the From account are listed', 'Amount cannot exceed the From account’s balance'],
  },
  distributionLocations: {
    text: 'Split money from the main account across location accounts. Each line is one transfer.',
    rules: [
      'Location accounts are those whose name contains “location”, “state” or “office”',
      'Total distributed cannot exceed the main account balance',
    ],
  },

  // ----- Bank reconciliation -----
  statementBalance: {
    text: 'The closing balance shown on the bank statement for the period.',
  },
  bookBalance: {
    text: 'The closing balance in AHNI’s cash book/ledger for the same account and period. Differences from the statement balance are what the reconciliation explains.',
    example: 'Statement ₦4,200,000 vs book ₦4,050,000 → ₦150,000 to reconcile (e.g. uncleared cheques)',
  },
  reconciliationPeriod: {
    text: 'The month being reconciled. Use the month of the bank statement you are matching against.',
  },
  statementPeriod: {
    text: 'The bank statement record the imported transactions will be attached to. If the period isn’t listed, create the statement first.',
  },
  statementFile: {
    text: 'The bank statement export to import.',
    rules: ['CSV, XLSX or XLS', 'Maximum 10 MB'],
  },

  // ----- Payables / receivables -----
  billPaymentRequest: {
    text: 'The approved payment request this vendor bill is for. Its details are filled in automatically.',
  },
  paymentTerms: {
    text: 'How long after the document date payment is due. The due date is calculated automatically from it.',
    example: 'Net 30 on a bill dated 1 March → due 31 March',
  },
  customerPaymentTerms: {
    text: 'The usual time this customer is given to pay.',
    rules: ['Net 15 / 30 / 45 / 60 — days after the invoice date', 'Cash on Delivery / Prepaid — pay on or before delivery'],
  },
  billTaxAmount: {
    text: 'Total tax charged on the bill (e.g. VAT), in the bill currency. It is added to the line totals.',
  },
  billLineAccount: {
    text: 'The expense category this line is charged to. Optional, but it makes reports and coding more accurate.',
  },
  // Verified: the backend stores this but does not enforce it.
  creditLimit: {
    text: 'The maximum amount this customer should owe at any time. For reference — the system does not currently block invoices above it.',
    rules: ['Cannot be negative'],
  },
  customerTaxRate: {
    text: 'Default tax % applied to sales for this customer when Taxable Customer is ticked.',
    rules: ['Between 0 and 100'],
    example: '7.5',
  },

  // ----- QuickBooks -----
  syncInterval: {
    text: 'How often AHNI pushes and pulls changes with QuickBooks when automatic sync is on.',
  },
  autoJournal: {
    text: 'When on, journal entries are created automatically for synced transactions instead of being posted manually.',
  },
  accountMapping: {
    text: 'Default chart-of-accounts codes used when a synced transaction has no specific account mapped.',
    example: '4000 – Revenue; 6000 – Expenses',
  },

  // ----- Obligations -----
  obligationType: {
    text: 'What created the commitment. A commitment is money AHNi has committed to pay (a PO, contract or approved request) but not yet paid; it becomes expenditure as payments are liquidated against it. (A donor’s obligation - the part of the award the donor has obligated - is recorded on the project.)',
    rules: ['Purchase Order, Contract, Service Agreement, Grant Commitment or Other'],
  },
  obligationDate: {
    text: 'The date AHNI became committed to pay, e.g. the PO or contract signature date.',
  },
  obligationAmount: {
    text: 'The total amount committed. Payments recorded later reduce the remaining balance.',
    rules: ['Must be greater than 0'],
  },
  obligationBudgetLine: {
    text: 'The budget line the commitment is charged to, so funds are shown as committed in budget reports.',
  },
  liquidationAmount: {
    text: 'The amount paid now against this obligation. Partial payments are allowed.',
    rules: ['Cannot exceed the remaining balance'],
  },

  // ----- Petty cash / honour certificates -----
  // Verified: authorizer limits are enforced when they approve.
  pettyCashAuthorizer: {
    text: 'The person who will authorise this petty cash payment. Each authorizer’s approval limit is shown beside their name — pick one whose limit covers the amount, or the approval will be refused.',
  },
  pettyCashAccountCode: {
    text: 'The chart-of-accounts code the expense should be charged to, if known.',
    example: '5100-001 – Travel & Transport',
  },
  // TODO(policy): confirm which WHT rate applies to each honour certificate service type.
  honourTaxRate: {
    text: 'Withholding tax % deducted from the gross amount before payment.',
    rules: ['Between 0 and 100'],
  },

  // ----- Expense recovery -----
  allocationPercentage: {
    text: 'Share of the vendor bill to recover from this customer/co-tenant. The recovery amount is calculated from it.',
    rules: ['Total of all allocations cannot exceed 100%'],
    example: '40% of a ₦1,000,000 bill = ₦400,000',
  },
} satisfies Record<string, FieldHelp>;

/** Explicit help for the user account/profile page (features/accounts, rendered at /account and /dashboard/account). */
export const accountsFormHelp = {
  role: {
    text: 'The system roles assigned to you. They control which modules and actions you can access; contact an administrator to change them.',
  },
  mobileNumber: {
    text: 'Phone number colleagues and the system can reach you on.',
    example: '+234 803 123 4567',
  },
} satisfies Record<string, FieldHelp>;

const activeToggle: FieldHelp = {
  text: 'Switch off to deactivate this record without deleting it. Inactive records are kept for history but are no longer offered for selection in new entries.',
};

/**
 * Route map for /dashboard/finance. <FormLabel> and the shared Form* fields look help up here by the
 * react-hook-form field `name`. Labels that already show an explicit InfoTip carry `info={false}`.
 * Skipped as ambiguous (different meaning per form): account_code, account_name, amount,
 * bank_account_id, code, description, is_taxable, name, status, tax_rate, title.
 */
export const financeHelp: Record<string, FieldHelp> = {
  // ----- Shared across Finance forms -----
  is_active: activeToggle,
  currency: {
    text: 'The currency the amounts on this record are in. Only the currencies offered in the list can be used.',
    example: 'NGN – Nigerian Naira',
  },
  project: {
    text: 'The project this record relates to, if any. Choose “No Project” when it is not tied to a project.',
  },
  department: {
    text: 'The AHNi department responsible for this record. Optional free text.',
    example: 'Finance, Programs, Admin',
  },
  notes: {
    text: 'Optional extra information for anyone reviewing or processing this record later.',
  },
  reference_number: {
    text: 'Optional reference that links this record to its source document, so it can be traced later.',
    example: 'PV-2026-0142, PO-0087, bank transfer ref',
  },
  email: {
    text: 'Email address for this contact. Optional, but must be a valid email if entered.',
    example: 'accounts@example.com',
  },
  phone: {
    text: 'Main landline or office phone number. Optional.',
    example: '+234 9 123 4567',
  },
  mobile: {
    text: 'Mobile phone number. Optional.',
    example: '+234 803 123 4567',
  },
  website: {
    text: 'Website address. Optional, but must be a full URL including https:// if entered.',
    example: 'https://example.com',
  },
  address: {
    text: 'Physical address. Optional.',
  },
  bank_name: {
    text: 'The bank where the account is held. Optional.',
    example: 'Central Bank of Nigeria',
  },

  // ----- Chart of accounts (AccountForm) -----
  account_type: financeFormHelp.accountType,
  quickbooks_account_type: financeFormHelp.quickbooksAccountType,
  parent_account: financeFormHelp.parentAccount,
  is_header: financeFormHelp.headerAccount,

  // ----- Journal entries (JournalEntryForm) -----
  entry_date: { ...financeFormHelp.entryDate, rules: ['Required'] },

  // ----- Classifications (budget structure) -----
  fco_number: financeFormHelp.costCategoryParent,
  cost_category: financeFormHelp.costGroupingParent,
  cost_grouping: financeFormHelp.costInputParent,
  cost_input: financeFormHelp.budgetLineParent,
  gl_account: financeFormHelp.budgetLineGlAccount,
  unit_of_measure: {
    text: 'The unit this cost input is counted or priced in. The standard rate is per one of these units.',
    example: 'day, trip, piece, kg',
  },
  standard_rate: financeFormHelp.standardRate,

  // ----- Tax set-up (TaxTypeForm / TaxAuthorityForm) -----
  tax_category: {
    text: 'The family of tax: WHT (withholding tax on payments to vendors), VAT, PAYE (tax deducted from staff salaries) or Other.',
    rules: ['On the tax summary report, choose All Tax Categories to include every category'],
  },
  rate: {
    text: 'The percentage of the gross amount deducted for this tax type.',
    rules: ['Required', 'Between 0 and 100'],
    example: '5.00',
  },
  contact_email: {
    text: 'Email address for the tax authority’s office. Optional, but must be a valid email if entered.',
  },
  contact_phone: {
    text: 'Phone number for the tax authority’s office. Optional.',
    example: '+234-XXX-XXX-XXXX',
  },

  // ----- Tax remittance -----
  tax_authority_id: {
    text: 'The tax authority the tax will be remitted to.',
    rules: ['Required', 'Only active tax authorities are listed'],
  },
  tax_type_id: {
    text: 'The type of tax being remitted (e.g. WHT, VAT, PAYE). Only deductions of this type are included.',
    rules: ['Required', 'Only active tax types are listed'],
  },
  period_from: {
    text: 'Start of the date range. Only tax deductions dated within the range are included.',
    rules: ['Required'],
  },
  period_to: {
    text: 'End of the date range. Only tax deductions dated within the range are included.',
    rules: ['Required', 'Must be on or after Period From'],
  },
  remittance_date: {
    text: 'The date the tax payment was made to the tax authority.',
    rules: ['Required when marking the remittance as Paid'],
  },

  // ----- Payments -----
  payment_date: {
    text: 'The date the payment is (or will be) made from the bank.',
    rules: ['Required'],
  },
  payment_reference: {
    text: 'The bank transaction reference or cheque number for this payment, so it can be matched to the bank statement.',
    rules: ['Required'],
    example: 'TRX123456, CHQ001',
  },
  chart_account_id: {
    text: 'The chart-of-accounts expense account this payment is charged to.',
    rules: ['Required'],
    example: '6000 – Expenses',
  },
  reviewer_id: {
    text: 'Optional first sign-off for this fund transfer — the Finance Manager.',
    rules: ['Order: Reviewer → Authorizer → Approver'],
  },
  authorizer_id: {
    text: 'Optional second sign-off for this fund transfer — the Director of Finance.',
    rules: ['Order: Reviewer → Authorizer → Approver'],
  },
  approver_id: {
    text: 'Optional final sign-off for this fund transfer — the Managing Director.',
    rules: ['Order: Reviewer → Authorizer → Approver'],
  },

  // ----- Customers (CustomerForm) -----
  customer_type: {
    text: 'Whether the customer is a person or an organisation. It decides which name fields are required.',
    rules: ['Company → Company Name required', 'Individual → First Name and Last Name required'],
  },
  company_name: {
    text: 'The registered name of the organisation.',
    rules: ['Required when Type is Company'],
  },
  first_name: {
    text: 'The customer’s first name.',
    rules: ['Required when Type is Individual'],
  },
  last_name: {
    text: 'The customer’s surname.',
    rules: ['Required when Type is Individual'],
  },
  display_name: {
    text: 'The name this customer is shown under in lists and dropdowns.',
    rules: ['Required'],
    example: 'Acme Ltd, or Adaeze Okafor',
  },
  'billing_address.line1': {
    text: 'Street address the customer is billed at.',
    rules: ['Required'],
    example: '12 Adeola Odeku Street',
  },
  'billing_address.line2': {
    text: 'Extra address detail such as suite, floor or building name. Optional.',
  },
  'billing_address.city': { text: 'City of the billing address.', rules: ['Required'] },
  'billing_address.state': { text: 'State of the billing address. Choose from the list.', rules: ['Required'] },
  'billing_address.postal_code': { text: 'Postal code of the billing address.', rules: ['Required'] },
  'billing_address.country': { text: 'Country of the billing address.', rules: ['Required'], example: 'Nigeria' },
  same_as_billing: {
    text: 'Tick to use the billing address as the shipping address. Untick to enter a different shipping address.',
  },
  'shipping_address.line1': { text: 'Street address goods or documents are delivered to.' },
  'shipping_address.line2': { text: 'Extra address detail such as suite, floor or building name. Optional.' },
  'shipping_address.city': { text: 'City of the shipping address.' },
  'shipping_address.state': { text: 'State of the shipping address. Choose from the list.' },
  'shipping_address.postal_code': { text: 'Postal code of the shipping address.' },
  'shipping_address.country': { text: 'Country of the shipping address.' },
  payment_terms: financeFormHelp.customerPaymentTerms,
  credit_limit: financeFormHelp.creditLimit,
  send_statements: {
    text: 'Tick to include this customer in statement mailings.',
  },

  // ----- Obligations -----
  obligation_type: financeFormHelp.obligationType,
  obligation_date: { ...financeFormHelp.obligationDate, rules: ['Required'] },
  budget_line_item: financeFormHelp.obligationBudgetLine,
  expected_completion_date: {
    text: 'When the goods, work or service under this obligation are expected to be delivered or finished. Optional.',
  },
  contract_number: {
    text: 'The number of the contract or agreement behind this obligation, if there is one.',
  },
  vendor_name: {
    text: 'The vendor or supplier AHNi is committed to pay.',
  },
  vendor_contact: {
    text: 'Phone number for the vendor contact.',
    example: '+234 803 123 4567',
  },
  vendor_email: {
    text: 'Email address for the vendor. Optional, but must be a valid email if entered.',
  },

  // ----- Honour certificates -----
  recipient_name: {
    text: 'Full name of the person being paid for the service.',
    rules: ['Required', 'At least 2 characters'],
  },
  recipient_email: {
    text: 'Recipient’s email address. Optional, but must be a valid email if entered.',
  },
  recipient_phone: {
    text: 'Recipient’s phone number. Optional.',
    example: '+234 803 123 4567',
  },
  recipient_address: {
    text: 'Recipient’s address. Optional.',
  },
  service_type: {
    text: 'The kind of service the recipient provided.',
    rules: ['Facilitation, Training, Consultation or Volunteer Allowance'],
  },
  service_description: {
    text: 'What the recipient did, for which activity, so reviewers can confirm the payment.',
    rules: ['Required', 'At least 10 characters'],
    example: 'Facilitated 2-day HTS refresher training for 25 health workers in Makurdi',
  },
  service_date_from: {
    text: 'The first day the service was provided.',
    rules: ['Required'],
  },
  service_date_to: {
    text: 'The last day the service was provided. Use the same date as From Date for a one-day service.',
    rules: ['Required'],
  },
  amount_figures: {
    text: 'The gross amount due for the service, in figures, before any tax is deducted.',
    rules: ['Required', 'Must be greater than 0'],
    example: '50000 (₦50,000)',
  },
};
