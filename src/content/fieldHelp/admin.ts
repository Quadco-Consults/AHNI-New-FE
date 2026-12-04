/**
 * ⓘ field help — Admin (fleet, assets, inventory, facility, travel, payment requests…).
 *
 * Keys are the react-hook-form field `name` used by FormInput / FormSelect / FormTextArea /
 * FormRadio / FormCombobox / FormMultiSelect / FormCheckBox. Array fields use `*` for the index
 * (e.g. `items.*.quantity`). Only add a key if the name means the same thing in every form of
 * this module; otherwise pass an explicit `info` prop in that form instead (see `adminFormHelp`).
 *
 * Content rules: say what to enter and the rule the system applies (from validation/options).
 * Never invent policy (limits, thresholds) — mark anything needing policy sign-off with
 * // TODO(policy).
 */

import type { FieldHelp } from '@/components/ui/info-tip';

const approvalFlow = 'Requests move Reviewer → Authorizer → Approver; each person must act before it reaches the next.';

export const adminHelp: Record<string, FieldHelp> = {
  // ----- Approval workflow (same meaning in every admin form) -----
  reviewer: {
    text: 'The first person to check this request. They confirm the details are complete and correct before it moves on.',
    rules: [approvalFlow, 'Required.'],
  },
  authorizer: {
    text: 'The second sign-off, after the reviewer. Usually the person accountable for the budget or unit.',
    rules: [approvalFlow, 'Required.'],
  },
  approver: {
    text: 'The final sign-off. Once the approver approves, the request is fully approved.',
    rules: [approvalFlow, 'Required.'],
  },
  // TODO(policy): confirm the official expansion/wording for "FCO" at AHNI.
  fco: {
    text: 'The FCO number (finance charge code) this cost is booked against. It ties the spend to the right budget and funding line.',
    rules: ['Required.', 'Pick from the FCO list set up under Finance configuration.'],
  },

  // ----- Asset / facility maintenance -----
  maintenance_datetime: {
    text: 'Date the maintenance request is raised. Filled in automatically with today’s date.',
  },
  maintenance_type: {
    text: 'Corrective = fixing something that is broken or faulty. Preventive = planned servicing to stop problems before they happen.',
    example: 'Generator not starting → Corrective; 3-monthly AC servicing → Preventive.',
  },
  // TODO(policy): confirm what "Rate" represents (e.g. number of units/visits) — the code only multiplies it.
  rate: {
    text: 'Multiplier used to work out the total cost estimate.',
    rules: ['Total Cost Estimate = Rate × Cost Estimate', 'Required.'],
    example: 'Rate 3 × Cost Estimate ₦25,000 = ₦75,000',
  },
  cost_estimate: {
    text: 'Your best estimate of the cost in Naira (₦), e.g. from a technician’s quote. Enter numbers only.',
    example: '45000',
  },
  total_cost_estimate: {
    text: 'Calculated automatically as Rate × Cost Estimate. You cannot edit it.',
  },
  description_type: {
    text: 'Complaints = what the user has noticed (symptoms). Diagnosis = the confirmed cause after inspection.',
  },
  problem_description: {
    text: 'Describe the fault: what is wrong, where it is and since when.',
    example: 'Conference-room AC leaking water and not cooling since Monday.',
  },
  facility: {
    text: 'The AHNi office facility that needs maintenance. Its location is filled in automatically.',
  },

  // ----- Asset register -----
  assignee: {
    text: 'The staff member who is responsible for and uses this asset day to day.',
  },
  asset_code: {
    text: 'The unique asset tag number written on the asset label. Use the same code as on the physical tag so audits can match them.',
  },
  plate_number: {
    text: 'The vehicle number plate exactly as shown on the plate.',
    example: 'ABJ 123 XY',
  },
  chasis_number: {
    text: 'The 17-character Vehicle Identification Number (VIN/chassis number), found on the vehicle papers or the dashboard/door frame.',
  },
  engine_number: {
    text: 'The engine number as written on the vehicle papers or stamped on the engine block.',
  },
  odometer_reading: {
    text: 'The current mileage shown on the dashboard, in kilometres. Fuel requests use it as the starting point for distance and fuel-efficiency figures.',
    example: '84250',
  },
  manufacture_year: {
    text: 'Year the vehicle was manufactured (4 digits).',
    example: '2020',
  },
  fuel_type: {
    text: 'The fuel the vehicle runs on.',
    rules: ['Petrol, Diesel, Electric, Hybrid, CNG or LPG'],
  },
  vehicle_type: {
    text: 'Body type of the vehicle.',
    rules: ['Sedan, SUV, Truck, Van, Pickup, Bus, Motorcycle or Other'],
  },
  registration_number: {
    text: 'The registration number on the vehicle licence / registration papers.',
  },
  registration_expiry_date: {
    text: 'Date the current vehicle licence/registration expires, as shown on the papers.',
  },
  insurance_policy_number: {
    text: 'The policy number on the vehicle’s insurance certificate.',
  },
  insurance_expiry_date: {
    text: 'Date the current insurance cover ends, as shown on the certificate.',
  },
  last_service_date: {
    text: 'Date the vehicle was last serviced.',
  },
  next_service_date: {
    text: 'Date the next service is due.',
  },
  service_interval_km: {
    text: 'How many kilometres the vehicle can run between services.',
    example: '5000',
  },
  serial_number: {
    text: 'The manufacturer’s serial number, usually on a sticker underneath or at the back of the equipment.',
    example: 'Dell laptop: 5CG1234XYZ',
  },
  donor: {
    text: 'The donor/funding source that paid for this asset.',
  },
  acquisition_date: {
    text: 'Date the asset was purchased or received by AHNI.',
  },
  insurance_duration: {
    text: 'How long the asset’s current insurance cover runs.',
    example: '12 months',
  },
  depreciation_rate: {
    text: 'The rate at which the asset loses value each year, as a number.',
    example: '20',
  },
  asset_condition: {
    text: 'The physical condition of the asset now. The list comes from Asset Conditions configuration.',
  },
  estimated_life_span: {
    text: 'Expected useful life of the asset (or of the project it serves).',
    example: '5 years',
  },
  classification: {
    text: 'Asset classification from the Asset Classification configuration list.',
  },
  usd_cost: {
    text: 'Purchase cost in US Dollars. Enter numbers only.',
    rules: ['Required.'],
  },
  ngn_cost: {
    text: 'Purchase cost in Naira. Enter numbers only.',
    rules: ['Required.'],
    example: '1250000',
  },
  unit: {
    text: 'Number of units of this asset recorded on this entry.',
    rules: ['Required; numbers only.'],
    example: '1',
  },
  implementer: {
    text: 'The implementing partner that holds or uses the asset.',
  },
  uom: {
    text: 'Unit of measurement — how the item is counted or issued.',
    example: 'pcs, box, ream, litre, kg',
  },
  item_type: {
    text: 'Step 1 of the category picker: Goods, Service or Work. It filters the Parent Category list.',
  },
  parent_category: {
    text: 'Step 2 of the category picker (e.g. Assets, Consumables). Choose Item Type first.',
  },

  // ----- Fuel consumption -----
  assigned_driver: {
    text: 'The driver who collected the fuel for this vehicle.',
  },
  odometer: {
    text: 'The vehicle’s dashboard reading (km) at the time of fuelling. The system compares it with the previous reading to show distance covered and fuel efficiency.',
    rules: ['Required; must be greater than 0.', 'Should not be lower than the previous reading shown below the field.'],
    example: '84250',
  },
  price_per_litre: {
    text: 'Pump price per litre in Naira, as shown on the receipt.',
    rules: ['Amount is calculated automatically as Price × Quantity.'],
    example: '1050',
  },
  fuel_coupon: {
    text: 'The unique fuel coupon number issued by the vendor.',
    example: 'FC-2024-001',
  },

  // ----- Vehicle request -----
  request_type: {
    text: 'AHNi Asset = use one of AHNi’s own vehicles. Vendor = hire a vehicle from a vendor.',
    rules: ['AHNi Asset → you must pick the asset vehicle.', 'Vendor → you must pick the vendor.'],
  },
  asset_vehicle: {
    text: 'The AHNi vehicle you want to use for this trip.',
  },
  activity: {
    text: 'The project activity this trip supports. Select the project first.',
  },
  travel_destination: {
    text: 'Where you are travelling to.',
    example: 'Lafia, Nasarawa State',
  },
  departure_point: {
    text: 'Where the trip starts.',
    example: 'AHNi Abuja office, Wuse II',
  },
  return_point: {
    text: 'Where the vehicle should drop you on return.',
  },
  departure_datetime: {
    text: 'The day the trip starts.',
  },
  return_datetime: {
    text: 'The day you expect to return. Should be on or after the departure date.',
  },
  supervisor: {
    text: 'Your supervisor for this trip. Search by name.',
  },
  recommendations: {
    text: 'Any notes for the fleet team, such as special needs for the trip.',
    example: '4x4 needed — road to the facility is untarred.',
  },
  purpose_of_travel: {
    text: 'Why the trip is needed.',
    example: 'Supportive supervision visit to 3 health facilities in Keffi LGA.',
  },

  // ----- Good Receive Note (GRN) -----
  'items.*.quantity_ordered': {
    text: 'Quantity on the purchase order. Filled in automatically — you cannot change it.',
  },
  'items.*.quantity_received': {
    text: 'The quantity physically delivered and counted today — not what was ordered.',
    rules: ['Required; 0 or more (decimals allowed).', 'If it differs from Quantity Ordered, explain why in the comment.'],
    example: 'Ordered 50, received 45 → enter 45',
  },
  'items.*.comment': {
    text: 'Condition of the delivered item and any shortfall or damage.',
    example: '45 of 50 received; 5 cartons to follow next week.',
  },
  invoice_number: {
    text: 'The invoice number on the vendor’s invoice for this delivery.',
  },
  waybill_number: {
    text: 'The number on the waybill/delivery note that came with the goods.',
  },
  received_by: {
    text: 'The store keeper or admin officer who physically received the goods. Optional.',
  },

  // ----- Store transfer -----
  source_store: {
    text: 'The store the consumables are leaving from. Only items with stock in this store can be picked.',
  },
  transfer_reason: {
    text: 'Why the items are being moved.',
    example: 'Replenish Lafia location store for Q3 outreach.',
  },
  expected_delivery_date: {
    text: 'When the items should arrive at the destination store. Optional.',
  },
  'items.*.item': {
    text: 'The consumable to transfer. Available stock in the source store is shown under the row.',
  },
  'items.*.quantity': {
    text: 'How many units to transfer, in the item’s unit of measurement.',
    rules: ['Must be greater than 0.', 'Should not exceed the stock available in the source store.'],
  },
  'items.*.remark': {
    text: 'Optional note about this item, e.g. batch or expiry details.',
  },

  // ----- Stores -----
  store_type: {
    text: 'Central Store = main warehouse (usually HQ) that receives goods and supplies other stores. Location Store = an office store that serves local staff.',
  },
  parent_store: {
    text: 'The central store that supplies this location store.',
  },
  store_keeper: {
    text: 'The staff member responsible for this store’s stock.',
    rules: ['Required.'],
  },

  // ----- Item requisition -----
  store: {
    text: 'The store you want to collect items from. Only stores at your location are listed.',
    rules: ['Select the store first — the item list depends on it.'],
  },
  'consummables.*.consummable': {
    text: 'The consumable you need. Only items with stock in the selected store are listed.',
  },
  'consummables.*.quantity': {
    text: 'How many units you need, in the item’s unit of measurement.',
    example: '5 (reams of A4 paper)',
  },

  // ----- Travel Expense Report (TER) -----
  expense_authorization: {
    text: 'The approved Expense Authorization (EA) this report retires. Selecting it fills in the purpose of travel.',
  },
  staff_id: {
    text: 'Your staff ID. Filled in automatically from your profile.',
  },
  travel_purpose: {
    text: 'Why you travelled. Filled in from the Expense Authorization if you selected one.',
  },
  'activities.*.date': { text: 'The date of this day’s activity.' },
  'activities.*.departure_point': { text: 'Where you set off from on this day.' },
  'activities.*.assignment_location': {
    text: 'Where the work took place.',
    example: 'General Hospital, Keffi',
  },
  'activities.*.visa_free': {
    text: 'Choose No if you had to pay for a visa; a Visa Fee field will then appear.',
  },
  'activities.*.per_diem': {
    text: 'Daily subsistence allowance (DSA) claimed for this day, in Naira.',
  },
  // TODO(policy): confirm the mileage rate; the label in code shows ₦30/km.
  'activities.*.mileage_cost': {
    text: 'Cost of using a personal vehicle: kilometres driven × the mileage rate shown in the label.',
    example: '120 km × ₦30 = ₦3,600',
  },
  'activities.*.others': {
    text: 'Any other cost not covered by the fields above. Optional.',
  },
  'activities.*.total_amount': {
    text: 'Calculated automatically as the sum of all the costs entered for this day.',
  },

  // ----- Expense Authorization (EA) -----
  traveler_type: {
    text: 'Single Traveler = this EA is for one person. Multiple Travelers is not available yet.',
  },
  ta_number: {
    text: 'Travel Authorization number. Generated automatically by the system.',
  },
  currency: {
    text: 'Currency of the travel fees on this EA.',
    rules: ['Naira (NGN) or US Dollars (USD)'],
  },
  address: {
    text: 'The traveller’s contact address.',
    example: '12 Aminu Kano Crescent, Wuse II, Abuja',
  },
  is_managing_director_notified: {
    text: 'Tick if the Managing Director has been told about this trip.',
  },
  is_travel_advances_dependent: {
    text: 'Answer Yes if the advance is based on the per diem / approved local rates mentioned. Add a comment below if not.',
  },
  is_document_needed: {
    text: 'Answer Yes if documents must be ready more than 3 days before departure.',
  },
  is_car_rental_allowed: {
    text: 'Answer Yes if you need a rental car. You must then attach the approved per diem variance memo for the Travel Manager.',
  },
  is_hotel_reservation_required: {
    text: 'Answer Yes if a hotel must be booked. Give check-in/out dates and hotel names in the comment.',
  },
  is_hotel_transport_required: {
    text: 'Hotel transfer/taxi needs — international travel only.',
  },
  justification: {
    text: 'Optional extra explanation for the trip or its cost.',
  },
  'destinations.*.project': {
    text: 'The project paying for travel to this destination. Changing it clears the activity selection.',
  },
  'destinations.*.city': { text: 'Town or city you are travelling to.', example: 'Makurdi' },
  'destinations.*.state': { text: 'State of the destination.', example: 'Benue' },
  'destinations.*.purpose': {
    text: 'What you will do at this destination.',
    example: 'Data quality assessment at 4 ART sites.',
  },
  'destinations.*.arrival_date': { text: 'Date you arrive at this destination.' },
  'destinations.*.departure_date': { text: 'Date you leave this destination.' },
  'destinations.*.workplan_activity': {
    text: 'The planned workplan activity (and budget line) this trip is charged to.',
    rules: ['Pick a WorkPlan Activity OR an Unplanned Activity — one, not both.', 'Select the project first.'],
  },
  'destinations.*.unplanned_activity': {
    text: 'Use only if the trip is for an approved unplanned activity that is not in the workplan.',
    rules: ['Pick a WorkPlan Activity OR an Unplanned Activity — one, not both.'],
  },
  // Verified in backend: lodging = TravelRate.lodging_rate (per night), meals = mie_rate (per day);
  // EA totals multiply both by Number of Nights.
  'destinations.*.travel_fee.lodging': {
    text: 'Lodging rate per night for this destination, in the currency selected above. The total is this rate × Number of Nights.',
    example: '₦20,000 per night × 3 nights = ₦60,000',
    rules: ['0 or more.', 'Enter the nightly rate, not the total.'],
  },
  'destinations.*.travel_fee.meals': {
    text: 'Meals & incidentals (M&IE) rate per day for this destination. The total is this rate × Number of Nights.',
    example: '₦5,000 per day × 3 = ₦15,000',
    rules: ['0 or more.', 'Enter the daily rate, not the total.'],
  },
  'destinations.*.travel_fee.number_of_nights': {
    text: 'Nights you will spend at this destination. Lodging and Meals rates are multiplied by this number.',
    rules: ['At least 1.'],
  },
  'destinations.*.travel_fee.interstate': {
    text: 'Transport cost between states (e.g. bus or flight fare).',
    rules: ['0 or more.'],
  },

  // ----- Payment request -----
  payment_type: {
    text: 'Who or what you are paying. This decides which fields appear below.',
    rules: [
      'Consultant / Facilitator / Adhoc Staff → pick the hired person to auto-fill bank details.',
      'Purchase Order → pick the PO; vendor and bank details are filled in.',
      'Consultant and Adhoc Staff can also be paid in bulk via Excel.',
    ],
  },
  payment_date: {
    text: 'The date the payment is due to be made.',
  },
  payment_reason: {
    text: 'What the payment is for.',
    example: 'Facilitation fee for 3-day HTS training, Lafia, 12–14 Aug.',
  },
  'payment_items.*.consultant': {
    text: 'A hired consultant. Selecting one fills in their bank and contact details and default deductions.',
  },
  'payment_items.*.facilitator': {
    text: 'A hired facilitator. Selecting one fills in their bank and contact details and default deductions.',
  },
  'payment_items.*.adhoc_staff': {
    text: 'A hired adhoc staff member. Selecting one fills in their bank and contact details and default deductions.',
  },
  'payment_items.*.payment_to': {
    text: 'Name of the person or company receiving the money, as it appears on the bank account.',
  },
  'payment_items.*.amount_in_figures': {
    text: 'Gross amount in Naira before deductions. Numbers only — the amount in words and deductions update automatically.',
    example: '150000',
  },
  'payment_items.*.amount_in_words': {
    text: 'Generated automatically from the amount in figures.',
  },
  'payment_items.*.wht_deduction': {
    text: 'Withholding Tax. Calculated as a percentage of the gross amount when you pick the payee.',
    rules: ['Uses the payee’s deduction profile rate, or 5% if none is set.', 'You can overwrite it.'],
  },
  'payment_items.*.pension_deduction': {
    text: 'Pension contribution. Calculated as a percentage of the gross amount when you pick the payee.',
    rules: ['Uses the payee’s deduction profile rate, or 8% if none is set.', 'You can overwrite it.'],
  },
  'payment_items.*.nhis_deduction': {
    text: 'National Health Insurance contribution. Calculated as a percentage of the gross amount when you pick the payee.',
    rules: ['Uses the payee’s deduction profile rate, or 1.75% if none is set.', 'You can overwrite it.'],
  },
  'payment_items.*.loan_deduction': {
    text: 'Loan repayment to deduct, in Naira. Filled from the payee’s deduction profile if one exists.',
  },
  'payment_items.*.other_deductions': {
    text: 'All other deductions combined, in Naira. Filled from the payee’s deduction profile if one exists.',
  },
  'payment_items.*.deduction_amount': {
    text: 'Total of WHT + Pension + NHIS + Loan + Other. Calculated automatically.',
  },
  'payment_items.*.account_number': {
    text: 'The payee’s bank account number (NUBAN — 10 digits for Nigerian banks).',
    example: '0123456789',
  },
  'payment_items.*.phone_number': {
    text: 'Payee’s phone number. Optional.',
    example: '+234 803 123 4567',
  },
  'payment_items.*.tax_identification_number': {
    text: 'Payee’s Tax Identification Number (TIN). Optional.',
  },

  // ----- Asset request (movement / disposal) -----
  from_location: {
    text: 'The office the asset is moving from.',
  },
  to_location: {
    text: 'The office the asset is moving to.',
  },
  disposal_justification: {
    text: 'Why this movement or disposal is needed.',
    example: 'Laptop beyond economic repair; recommend donation to a CBO.',
  },
};

/**
 * Explicit help for fields whose `name` is reused with different meanings in this module,
 * and for admin forms rendered outside /dashboard/admin (e.g. configuration dialogs on
 * /dashboard/modules/*), where the route-based lookup above does not apply.
 * Pass these with `info={adminFormHelp.x}`.
 */
export const adminFormHelp = {
  // ----- Names reused across admin forms -----
  assetName: {
    text: 'A short, recognisable name for the asset.',
    example: 'Toyota Hilux – Abuja Office',
  },
  assetProject: {
    text: 'The project the asset was bought for / is charged to.',
  },
  assetLocation: {
    text: 'The AHNi office where the asset is kept.',
  },
  assetCategory: {
    text: 'Step 3 of the category picker. Vehicle and IT/Lab equipment categories show extra fields.',
    example: 'Goods → Assets → Vehicles',
  },
  consumableCategory: {
    text: 'Step 3 of the category picker — the final category the consumable belongs to.',
    example: 'Goods → Consumables → Medical Consumables',
  },
  consumableType: {
    text: 'The consumable sub-type for this item.',
  },
  fuelVehicle: {
    text: 'The vehicle that was fuelled. The previous odometer reading and last fuel date are shown once you pick it.',
  },
  fuelLocation: {
    text: 'The AHNi location this fuel record belongs to.',
  },
  fuelVendor: {
    text: 'The filling station / fuel vendor that supplied the fuel.',
  },
  fuelDate: {
    text: 'Date the vehicle was fuelled.',
  },
  fuelQuantity: {
    text: 'Litres of fuel bought.',
    rules: ['Required; must be greater than 0.', 'Amount is calculated automatically as Price × Quantity.'],
    example: '40',
  },
  fuelAmount: {
    text: 'Total cost in Naira. Filled in automatically as Price per Litre × Quantity.',
    example: '₦1,050 × 40 L = ₦42,000',
  },
  hireVendor: {
    text: 'The vendor who will provide the hired vehicle.',
  },
  maintenanceAsset: {
    text: 'The asset that needs maintenance. Only assets at your location are listed.',
  },
  vehicleMaintenanceAsset: {
    text: 'The vehicle that needs maintenance.',
  },
  problemDescription: {
    text: 'Describe the fault: what is wrong, where it is and since when.',
    example: 'Brakes squeaking and pulling to the left since last field trip.',
  },
  facilityDescription: {
    text: 'Complaints = what the user has noticed (symptoms). Diagnosis = the confirmed cause after inspection.',
  },
  assetRequestAsset: {
    text: 'The asset you want to move or dispose of.',
  },
  assetRequestType: {
    text: 'Movement = transfer the asset to another office. Disposal = remove it from the register (e.g. sale, donation, write-off).',
    rules: ['Movement shows From/To location fields.'],
  },
  assetRecommendation: {
    text: 'What you recommend should happen to the asset.',
    example: 'Transfer to Lafia office for the new field team.',
  },
  assetRequestDescription: {
    text: 'Describe the asset’s current state and the reason for the request.',
  },
  grnPurchaseOrder: {
    text: 'The approved purchase order these goods were delivered against. Its items load below.',
    rules: ['Only approved POs are listed.'],
  },
  grnDestinationStore: {
    text: 'The store where these goods will be received and stocked.',
  },
  paymentPurchaseOrder: {
    text: 'The purchase order being paid. Vendor, bank details, contact details and payment reason are filled in from it.',
    rules: ['Required when Payment Type is Purchase Order.'],
  },
  transferDestinationStore: {
    text: 'The store receiving the consumables. It should be different from the source store.',
  },
  storeName: {
    text: 'A clear name for the store.',
    example: 'AHNi HQ Central Store',
  },
  storeCode: {
    text: 'A short unique code for the store, used on stock records and transfers.',
    example: 'HQ-MAIN',
  },
  storeLocation: {
    text: 'The AHNi office where the store is.',
  },
  paymentRequestMode: {
    text: 'Single Payment = pay one person at a time. Bulk Payment = upload an Excel template with many payees.',
  },
  travelFees: {
    text: 'Estimated travel costs for this destination, in the currency selected above. Enter 0 for anything you do not need.',
  },

  // ----- Bulk payment (raw inputs) -----
  bulkCluster: {
    text: 'Filter the template to staff in one cluster. Use either Cluster or Location, not both — filling one clears the other.',
  },
  bulkLocation: {
    text: 'Filter the template to staff at one location. Use either Cluster or Location, not both — filling one clears the other.',
  },
  bulkReviewerId: {
    text: 'The user ID of the reviewer for all payment requests created from this file.',
    rules: ['Reviewer, Authorizer and Approver are all required to upload.'],
  },
  bulkAuthorizerId: {
    text: 'The user ID of the authorizer for all payment requests created from this file.',
    rules: ['Reviewer, Authorizer and Approver are all required to upload.'],
  },
  bulkApproverId: {
    text: 'The user ID of the approver for all payment requests created from this file.',
    rules: ['Reviewer, Authorizer and Approver are all required to upload.'],
  },
  bulkExcelFile: {
    text: 'The template you downloaded above, filled in with the payment details.',
    rules: ['Excel only (.xlsx or .xls)'],
  },

  // ----- Deduction settings / rate defaults -----
  deductionPaymentType: {
    text: 'The payment type this deduction applies to. It cannot be changed after saving.',
    rules: ['Consultant, Adhoc Staff, Vendor, Purchase Order or Facilitator'],
  },
  deductionAmount: {
    text: 'Fixed amount in Naira deducted for this setting.',
    rules: ['Required.'],
  },
  whtRate: {
    text: 'System-wide default Withholding Tax percentage used to auto-calculate WHT on payment requests.',
    rules: ['Between 0 and 100', 'Required.'],
  },
  pensionRate: {
    text: 'System-wide default pension percentage used to auto-calculate pension deductions.',
    rules: ['Between 0 and 100', 'Required.'],
  },
  nhisRate: {
    text: 'System-wide default NHIS percentage used to auto-calculate NHIS deductions.',
    rules: ['Between 0 and 100', 'Required.'],
  },
  rateEffectiveDate: {
    text: 'Date these rates start to apply.',
    rules: ['Only one configuration can be active at a time.'],
  },

  // ----- Consumable store stock -----
  stockTotalQuantity: {
    text: 'All units of this item held in this store.',
    rules: ['Must equal Available + Reserved.', 'Cannot be negative.'],
  },
  stockAvailableQuantity: {
    text: 'Units free to be issued now.',
    rules: ['Cannot be negative.'],
  },
  stockReservedQuantity: {
    text: 'Units set aside for approved requisitions or transfers that have not been issued yet.',
    rules: ['Cannot be negative.'],
  },
  stockReorderLevel: {
    text: 'When available stock falls to this level, the item shows as Low Stock so you know to reorder.',
    example: 'Reorder level 20 → alert at 20 units or fewer',
  },
  stockBufferStock: {
    text: 'Safety level. When available stock falls to this level or below, the item shows as Critical.',
    rules: ['Usually lower than the reorder level.'],
  },
  stockMaxStock: {
    text: 'The most units this store should hold of this item.',
  },

  // ----- Configuration dialogs (opened on /dashboard/modules/*) -----
  thresholdTransactionType: {
    text: 'The kind of transaction this approval limit applies to.',
    rules: ['Purchase Request, Payment Request, Purchase Order, Expense Authorization, Travel Expense Report, Payment Voucher, Agreement, Fund Request or Petty Cash'],
  },
  thresholdApprovalLevel: {
    text: 'The Delegation of Authority level this position holds.',
    rules: ['State Team Lead / SPM / Operations Director, Chief of Party / Project Director, Managing Director, or Board'],
  },
  thresholdPosition: {
    text: 'The job position that approves at this level.',
  },
  thresholdMinAmount: {
    text: 'Where this limit starts (₦). Normally 0: a position approves every amount up to its ceiling.',
    rules: ['Required.'],
  },
  thresholdMaxAmount: {
    text: 'The most (₦) this position can approve. Leave empty for no ceiling (Board concurrence).',
    rules: ['Can\'t be below the starting amount.'],
  },
  thresholdLocation: {
    text: 'Limit this rule to one location, or leave as System-wide to apply everywhere.',
  },
  thresholdPriority: {
    text: 'Order used when more than one rule matches. Defaults to 1.',
  },
  baseCurrency: {
    text: 'The currency you are converting from.',
    example: 'USD',
  },
  targetCurrency: {
    text: 'The currency you are converting to.',
    example: 'NGN',
  },
  exchangeRate: {
    text: 'How many units of the target currency equal 1 unit of the base currency.',
    rules: ['Must be greater than 0 (up to 4 decimal places).'],
    example: '1 USD = 1550.5000 NGN → enter 1550.5',
  },
  exchangeRateSource: {
    text: 'Where the rate came from.',
    rules: ['CBN, Commercial Bank, Manual Entry or External API'],
  },
  exchangeRateEffectiveDate: {
    text: 'Date this rate starts to apply.',
  },
  exchangeRateExpiryDate: {
    text: 'Date this rate stops applying. Optional — leave empty if open-ended.',
  },
  travelRateState: {
    text: 'The Nigerian state these travel rates apply to.',
  },
  travelRateEffectiveDate: {
    text: 'Date these rates start to apply.',
  },
  accommodationRate: {
    text: 'Daily lodging rate in Naira for this state.',
    rules: ['0 or more.'],
  },
  mealAllowance: {
    text: 'Daily meal and incidental expenses (M&IE) allowance in Naira for this state.',
    rules: ['0 or more.'],
  },
  financialYear: {
    text: "AHNi's financial year runs 1 October to 30 September and is named after the year it ends in. The short label (FY26) and the period are set from it.",
    example: '2025/2026 (FY26 = Oct 2025 - Sep 2026)',
  },
  marketPrice: {
    text: 'The current market unit price for the item, in Naira.',
    example: '4500',
  },
  marketPriceEffectiveDate: {
    text: 'Date this price was observed or starts to apply.',
  },
  stateCode: {
    text: 'Short code for the state.',
    rules: ['2–10 characters.'],
    example: 'NS',
  },
  geopoliticalZone: {
    text: 'The geopolitical zone the state belongs to.',
    example: 'North Central',
  },
  stateLgas: {
    text: 'Number of Local Government Areas (LGAs) in the state.',
    rules: ['At least 1.'],
    example: '13 (Nasarawa)',
  },
  clusterCode: {
    text: 'Short unique code for the cluster.',
    example: 'AN-C1',
  },
  clusterLocation: {
    text: 'The state office this cluster falls under.',
  },
  locationCode: {
    text: 'Short unique code for the office location.',
    rules: ['Up to 10 characters.'],
    example: 'HQ, ASO, PHO-1',
  },
  categoryCode: {
    text: 'Short code for the category. Optional — generated automatically for subcategories.',
  },
  categorySerialNumber: {
    text: 'Serial number for the category. Optional — generated automatically for subcategories.',
  },
  jobCategory: {
    text: 'Whether this category is for Goods, Service, Work or Others. Subcategories inherit it from the parent.',
  },
  subcategoryParent: {
    text: 'The top-level category this subcategory sits under.',
    example: 'Assets → IT Equipment',
  },
  itemUom: {
    text: 'Unit of measurement — how the item is counted or issued.',
    example: 'pcs, kg, litres',
  },
  itemType: {
    text: 'Step 1 of the category picker: Goods, Service or Work. It filters the Parent Category list.',
  },
  itemParentCategory: {
    text: 'Step 2 of the category picker (e.g. Assets, Consumables). Choose Item Type first.',
  },
  itemSubcategory: {
    text: 'Step 3 — the final category the item belongs to.',
    example: 'Goods → Assets → IT Equipment',
  },
} satisfies Record<string, FieldHelp>;

/*
 * More route-map keys for /dashboard/admin. Added here (not inside `adminHelp` above) so they can
 * reuse `adminFormHelp` entries; forms that pass an explicit `info` still show their own help.
 * Skipped as ambiguous or not rendered: `_` (placeholder name), amount, asset, asset_type (field
 * commented out), category, code, current / dyanmic_order (commented out), date, description,
 * name, parent, particular / stock / status (stub AddStockForm), price, priority, purchase_order,
 * quantity, remark, source, state, type, user, vendor, year.
 */
Object.assign(adminHelp, {
  // ----- Approval actions on request detail pages -----
  comment: {
    text: 'Your comment on the approval action you are taking, e.g. why you are approving, rejecting or returning the request.',
    example: 'Approved — within budget for Q2 field visits.',
  },
  comments: {
    text: 'Your comment on the approval action you are taking on this travel expense report.',
    rules: ['Required'],
  },

  // ----- Shared -----
  project: {
    text: 'The project this asset or request is for and charged to.',
    rules: ['Required'],
  },
  notes: {
    text: 'Optional extra information about this record for other administrators.',
  },
  is_active: {
    text: 'Switch off to stop this record being used, without deleting it.',
  },
  effective_date: {
    text: 'The date this rate or price starts to apply.',
    rules: ['Required'],
  },
  expiry_date: adminFormHelp.exchangeRateExpiryDate,

  // ----- Expense authorization: optional comments under the Yes/No questions -----
  travel_advances_dependent_comment: {
    text: 'Optional detail on the travel advances answer above, e.g. who the dependants are or why an advance is needed.',
  },
  document_needed_comment: {
    text: 'Optional detail on the documents answer above, e.g. which documents are needed and by when.',
  },
  car_rental_comment: {
    text: 'Optional detail on the car rental answer above, e.g. dates and where the car is needed.',
  },
  hotel_reservation_comment: {
    text: 'Optional detail on the hotel reservation answer above: dates in/out and preferred hotel(s), if known.',
    example: 'In 12 May, out 15 May — Transcorp Hilton, Abuja',
  },
  hotel_transport_comment: {
    text: 'Optional detail on the hotel transport answer above, e.g. airport pick-up times.',
  },

  // ----- Assets / asset types -----
  make: {
    text: 'The brand or manufacturer of the asset.',
    example: 'Toyota, HP, Dell',
  },
  model: {
    text: 'The model name or number of the asset.',
    example: 'Hilux, EliteBook 840',
  },
  manufacturer: {
    text: 'The company that makes this asset type.',
    rules: ['Required'],
    example: 'Toyota, HP',
  },
  vehicle_color: {
    text: 'The vehicle’s body colour, to help identify it.',
    example: 'White',
  },
  seating_capacity: {
    text: 'Number of seats in the vehicle, including the driver.',
    example: '5',
  },
  insurance_provider: {
    text: 'The insurance company that covers this asset.',
  },

  // ----- Asset action (movement / disposal) -----
  asset_condition_id: {
    text: 'The physical condition of the asset now. The list comes from Asset Conditions configuration.',
    rules: ['Required'],
  },
  justification_for_disposal: {
    text: 'Why the asset should be disposed of.',
    rules: ['Required'],
    example: 'Laptop beyond economic repair; recommend donation to a CBO.',
  },
  // TODO(policy): confirm whether "Life Span at Report" is the asset's age or its remaining useful life, and the unit (years?).
  life_span_at_report: {
    text: 'The asset’s life span at the time of this report, as a whole number.',
    rules: ['Required'],
  },
  recommendation: adminFormHelp.assetRecommendation,

  // ----- Stores -----
  destination_store: {
    text: 'The store that receives the goods.',
    rules: ['Required'],
  },

  // ----- Configuration -----
  approval_level: adminFormHelp.thresholdApprovalLevel,
  transaction_type: adminFormHelp.thresholdTransactionType,
  min_amount: adminFormHelp.thresholdMinAmount,
  max_amount: adminFormHelp.thresholdMaxAmount,
  base_currency: adminFormHelp.baseCurrency,
  target_currency: adminFormHelp.targetCurrency,
  exchange_rate: adminFormHelp.exchangeRate,
  accommodation_rate: adminFormHelp.accommodationRate,
  meal_allowance: adminFormHelp.mealAllowance,
  lgas: adminFormHelp.stateLgas,
  zone: adminFormHelp.geopoliticalZone,
  job_category: adminFormHelp.jobCategory,
  capital: {
    text: 'The capital city of the state.',
    rules: ['Required'],
    example: 'Ikeja (Lagos), Lafia (Nasarawa)',
  },
  city: {
    text: 'The town or city where this office location is.',
    rules: ['Required'],
    example: 'Makurdi',
  },
  phone: {
    text: 'Contact phone number for this office location.',
    rules: ['Required'],
    example: '+234 803 123 4567',
  },
  email: {
    text: 'Contact email address for this office location.',
    rules: ['Required'],
  },
  item_id: {
    text: 'The item this market price is for, from the item list in configuration.',
    rules: ['Required'],
  },
  cost_grouping: {
    text: 'The cost grouping this cost input sits under.',
    example: 'Structure: FCO Number → Cost Category → Cost Grouping → Cost Input → Budget Line',
  },
  role_name: {
    text: 'A clear name for the new system role, describing who it is for.',
    rules: ['Required'],
    example: 'Fleet Officer',
  },
} satisfies Record<string, FieldHelp>);
