/**
 * ⓘ field help — Projects.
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

/** Route map for /dashboard/projects (used by the Create/Edit Project summary form). */
export const projectsHelp: Record<string, FieldHelp> = {
  project_id: {
    text: 'The reference code AHNi uses for this project. It is used to identify the project across modules, so enter it exactly as in the award documents.',
    rules: ['Required'],
  },
  location: {
    text: 'Every state/location where the project runs activities. Select all that apply.',
    rules: ['Select at least one'],
    example: 'Benue, Kogi, FCT',
  },
  intervention_areas: {
    text: 'The technical areas the project works in. Used to group and filter projects.',
    example: 'HIV care & treatment, TB, PMTCT',
  },
  goal: {
    text: 'The overall, long-term change the project contributes to, in one or two sentences.',
    example: 'Reduce HIV-related deaths among adults and children in Benue State.',
  },
  budget: {
    text: 'The total estimated project budget for the whole project period, in the currency selected above.',
    rules: ['Required'],
    example: '450,000,000',
  },
  currency: {
    text: 'The currency the project budget is expressed in, normally the currency of the award.',
    rules: ['NGN or USD'],
  },
  budget_performance: {
    text: 'How spending compares with the budget so far, e.g. the burn rate or amount spent to date.',
    example: '62% of budget spent at month 18',
  },
  ahni_role: {
    text: 'Prime Recipient — AHNi receives the award directly from the donor. Subrecipient — AHNi receives funds through another organisation that holds the main grant.',
  },
  prime_recipient_organization: {
    text: 'The organisation that holds the main award and passes funds to AHNI.',
  },
  expected_results: {
    text: 'The main measurable results the project expects to deliver by the end date.',
    example: '15,000 people living with HIV on treatment; 90% virally suppressed',
  },
};

/** Explicit help, passed as `info={projectsFormHelp.x}` (or `content=` on InfoTip). */
export const projectsFormHelp = {
  // ----- Create / Edit Project (Summary) -----
  projectNarrative: {
    text: 'A short description of the project: the problem, who it serves, what it will do and how.',
  },
  projectManagers: {
    text: 'Staff responsible for managing this project. Select one or more.',
    rules: ['At least one is required'],
  },
  fundingSources: {
    text: 'The donor(s) funding this project. Donors are maintained under Modules › Funding Sources.',
    rules: ['At least one is required'],
  },
  targetPopulation: {
    text: 'The groups of people the project is designed to reach.',
    rules: ['At least one is required'],
    example: 'Adolescent girls and young women, people living with HIV',
  },
  objectives: {
    text: 'What the project must achieve to reach its goal. Add each objective with its sub-objectives.',
    rules: ['At least one objective is required'],
  },

  // ----- Objective dialog -----
  objective: {
    text: 'A specific result the project commits to achieve, which contributes to the overall goal.',
    example: 'Increase access to HIV testing services in 10 LGAs of Benue State.',
  },
  subObjective: {
    text: 'A smaller, measurable step under the objective. Add as many as you need.',
    example: 'Train 200 community testers by Q2.',
  },

  // ----- Targets -----
  indicator: {
    text: 'The standard indicator this target measures. Choose Custom Indicator if yours is not listed and type its name.',
    example: 'TX_CURR — people currently receiving ART',
  },
  // TODO(policy): confirm AHNi's fiscal-year months (the list labels FYxx as covering two calendar years).
  fiscalYear: {
    text: 'The fiscal year the target applies to. FY26 is shown as (2025/2026) because it spans two calendar years.',
  },
  annualTarget: {
    text: 'The total number you plan to reach in the fiscal year for this indicator. Achievements recorded later are compared against it.',
    rules: ['Cannot be negative'],
    example: 'TX_CURR annual target: 12,000',
  },
  quarterlyBreakdown: {
    text: 'Split the annual target into the amount planned for each quarter, so progress can be checked quarter by quarter.',
    example: 'Annual 12,000 → Q1 2,500 · Q2 3,000 · Q3 3,000 · Q4 3,500',
  },
} satisfies Record<string, FieldHelp>;

/*
 * More route-map keys for /dashboard/projects, added after `projectsFormHelp` so they can reuse it.
 * Skipped as ambiguous or not rendered: description, file (hidden input), grant (commented out),
 * name, narrative (project narrative vs performance narrative), target (one name used for two
 * different Performance fields), title (project title vs document title).
 */
Object.assign(projectsHelp, {
  // ----- Create / Edit Project (Summary) -----
  project_managers: projectsFormHelp.projectManagers,
  funding_sources: projectsFormHelp.fundingSources,
  beneficiaries: projectsFormHelp.targetPopulation,

  // ----- Document upload -----
  document_type: {
    text: 'What kind of document you are uploading, so it can be found and filtered later. Types are maintained under Modules › Document Types.',
    rules: ['Required'],
    example: 'Award letter, Work plan, Quarterly report',
  },

  // ----- Partners (AddPartner) -----
  partner_type: {
    text: 'The role this organisation plays in AHNi’s projects.',
    rules: ['Required', 'Implementing, Funding, Technical, Government, Private Sector, NGO, Academic…'],
  },
  address: {
    text: 'The partner’s street address.',
    rules: ['Required'],
  },
  state: {
    text: 'The Nigerian state where the partner is based. It fills the City list.',
    rules: ['Required'],
  },
  city: {
    text: 'The city where the partner is based.',
    rules: ['Required', 'Choose the State first'],
  },
  phone: {
    text: 'The partner’s main phone number.',
    rules: ['Required'],
    example: '+234 803 123 4567',
  },
  email: {
    text: 'The partner’s main contact email address.',
    rules: ['Required'],
  },
  website: {
    text: 'The partner’s website address.',
    rules: ['Required'],
    example: 'https://example.org',
  },

  // ----- Funding sources / donors (AddFundingSource) -----
  email_donor: {
    text: 'The donor’s general email address. Optional, but must be a valid email if entered.',
  },
  address_donor: {
    text: 'The donor’s office address. Optional.',
  },
  contact_person_name: {
    text: 'The person at the donor AHNi deals with on this funding, e.g. the agreement or program officer. Optional.',
  },
  email_contact_person: {
    text: 'The donor contact person’s email address. Optional, but must be a valid email if entered.',
  },
  contact_person_phone: {
    text: 'The donor contact person’s phone number. Optional.',
  },
} satisfies Record<string, FieldHelp>);
