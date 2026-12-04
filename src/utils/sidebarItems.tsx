import {
  ChevronDown,
  Package,
  ScanEye,
  HeartHandshake,
  ShoppingCart,
  FileText,
  Car,
  Wrench,
  CreditCard,
  Hammer,
  DollarSign,
  Plane,
  FileBarChart,
  ScrollText,
  Users,
  UserPlus,
  Briefcase,
  Droplet,
  Clock,
  Calendar,
  MapPin,
  ClipboardList,
  MessageSquare,
  CheckSquare,
  BarChart3,
  Target,
  Award,
  User,
  Receipt,
  Wallet,
  CalendarPlus,
  ListChecks,
  Bell,
  Megaphone,
  Contact,
  Network,
  BookOpen,
  Building2
} from "lucide-react";
import ProgramsIcon from "@/components/icons/sidebar-icons/ProgramsIcon";
import ProcurementManagementIcon from "@/components/icons/sidebar-icons/ProcurementManagementIcon";
import AdminIcon from "@/components/icons/sidebar-icons/AdminIcon";
import CGIcon from "@/components/icons/sidebar-icons/CGIcon";
import HRIcon from "@/components/icons/sidebar-icons/HRIcon";

// Types
export interface PermissionRequirement {
  module: string;
  codenames: string[];
  requireAll?: boolean;
}

export interface SidebarItem {
  name: string;
  path?: string;
  icon?: React.ReactNode;
  permissions?: PermissionRequirement[];
  children?: SidebarItem[];
}

export type HubDepartment = "hr" | "finance" | "admin" | "procurement" | "programs" | "cg";

// Who may see a restricted Global Hub entry (any matching rule is enough)
export interface GlobalHubAccess {
  departments?: HubDepartment[];
  managers?: boolean; // supervisors / managers / directors
  consultants?: boolean; // CONSULTANT user accounts
}

export interface GlobalHubItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  category: string;
  description?: string;
  permissions?: PermissionRequirement[];
  access?: GlobalHubAccess;
}




// ==================== DEPARTMENTAL LINKS ====================
export const departmentalLinks: SidebarItem[] = [
  {
    name: "Programs",
    path: "/dashboard/programs",
    icon: <ProgramsIcon />,
    permissions: [
      {
        module: "programs",
        codenames: ["view_workplan", "view_fundrequest", "view_activityplan"]
      }
    ],
    children: [
      {
        name: "Plans",
        path: "/dashboard/programs/plan",
        permissions: [
          {
            module: "programs",
            codenames: ["view_workplan", "view_activityplan"]
          }
        ],
        children: [
          {
            name: "Work Plan",
            path: "/dashboard/programs/plan/work-plan",
            permissions: [
              {
                module: "programs",
                codenames: ["view_workplan"]
              }
            ]
          },
          {
            name: "Cost Sheets",
            path: "/dashboard/programs/plan/cost-sheets",
            permissions: [
              {
                module: "programs",
                codenames: ["view_workplan"]
              }
            ]
          },
          {
            name: "Work Plan Tracker",
            path: "/dashboard/programs/plan/activity-tracker",
            permissions: [
              {
                module: "programs",
                codenames: ["view_workplantracker"]
              }
            ]
          },
          {
            name: "Activity Plan",
            path: "/dashboard/programs/plan/activity",
            permissions: [
              {
                module: "programs",
                codenames: ["view_activityplan"]
              }
            ]
          },
          {
            name: "Risk Management Plan",
            path: "/dashboard/programs/plan/risk-management-plan",
            permissions: [
              {
                module: "programs",
                codenames: ["view_riskmanagementplan"]
              }
            ]
          },
          {
            name: "Annual Supervision Plan",
            path: "/dashboard/programs/plan/annual-supervision"
          },
          {
            name: "Travel Request",
            path: "/dashboard/programs/plan/site-visit"
          },
          {
            name: "Supervision Evaluation",
            path: "/dashboard/programs/plan/supervision-evaluation"
          }
        ]
      },
      {
        name: "Stakeholder Management",
        path: "/dashboard/programs/stakeholder-management",
        permissions: [
          {
            module: "programs",
            codenames: ["view_stakeholder", "view_stakeholderengagementplan"]
          }
        ],
        children: [
          {
            name: "Stakeholder Register",
            path: "/dashboard/programs/stakeholder-management/stakeholder-register",
            permissions: [
              {
                module: "programs",
                codenames: ["view_stakeholder"]
              }
            ]
          },
          {
            name: "Stakeholder Engagement Plan",
            path: "/dashboard/programs/stakeholder-management/engagement-plan",
            permissions: [
              {
                module: "programs",
                codenames: ["view_stakeholderengagementplan"]
              }
            ]
          },
          {
            name: "Stakeholder Analysis & Mapping",
            path: "/dashboard/programs/stakeholder-management/analysis&mapping",
            permissions: [
              {
                module: "programs",
                codenames: ["view_stakeholder"]
              }
            ]
          }
        ]
      },
      {
        name: "Fund Request",
        path: "/dashboard/programs/fund-request",
        permissions: [
          {
            module: "programs",
            codenames: ["view_fundrequest"]
          }
        ]
      },
      {
        name: "Adhoc Staff Database",
        path: "/dashboard/programs/adhoc-database",
        permissions: [
          {
            module: "adhoc_requisitions",
            codenames: ["view_adhocapplicant"]
          }
        ]
      },
      {
        name: "Reports",
        path: "/dashboard/programs/reports",
        permissions: [
          {
            module: "programs",
            codenames: ["view_workplan"]
          }
        ]
      }
    ]
  },
  {
    name: "Procurement Management",
    path: "/dashboard/procurement",
    icon: <ProcurementManagementIcon />,
    permissions: [
      {
        module: "procurements",
        codenames: ["view_purchaserequest", "view_vendor", "view_solicitation"]
      }
    ],
    children: [
      {
        name: "Overview",
        path: "/dashboard/procurement",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_purchaserequest"]
          }
        ]
      },
      {
        name: "Vendor Management",
        path: "/dashboard/procurement/vendor-management/prequalification",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_vendor", "view_vendorprequalification"]
          }
        ],
        children: [
          {
            name: "Vendor Prequalification",
            path: "/dashboard/procurement/vendor-management/prequalification",
            permissions: [
              {
                module: "procurements",
                codenames: ["view_vendorprequalification"]
              }
            ]
          },
          {
            name: "Vendor Evaluation",
            path: "/dashboard/procurement/vendor-performance",
            permissions: [
              {
                module: "procurements",
                codenames: ["view_vendor"]
              }
            ]
          },
          {
            name: "Evaluation Dashboard",
            path: "/dashboard/procurement/vendor-evaluation-dashboard",
            permissions: [
              {
                module: "procurements",
                codenames: ["view_vendor"]
              }
            ]
          },
          {
            name: "Performance Analytics",
            path: "/dashboard/procurement/vendor-performance-analytics",
            permissions: [
              {
                module: "procurements",
                codenames: ["view_vendor"]
              }
            ]
          }
        ]
      },
      {
        name: "Supplier Database",
        path: "/dashboard/procurement/supplier-database",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_vendor"]
          }
        ]
      },
      {
        name: "Framework Agreements",
        path: "/dashboard/procurement/framework-agreements",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_vendor"]
          }
        ]
      },
      {
        name: "Price Intelligence",
        path: "/dashboard/procurement/price-intelligence",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_marketitem"]
          }
        ]
      },
      {
        name: "Procurement Plan",
        path: "/dashboard/procurement/procurement-plan",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_sampleprocurementplan"]
          }
        ]
      },
      {
        name: "Procurement Tracker",
        path: "/dashboard/procurement/procurement-tracker",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_purchaserequest"]
          }
        ]
      },
      {
        name: "Approved Purchase Request",
        path: "/dashboard/procurement/approved-purchase-request",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_purchaserequest"]
          }
        ]
      },
      {
        name: "Solicitation Management",
        path: "/dashboard/procurement/solicitation-management",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_solicitation", "view_requestforproposal"]
          }
        ],
        children: [
          {
            name: "Advertisement",
            path: "/dashboard/procurement/vendor-management/eoi",
            permissions: [
              {
                module: "procurements",
                codenames: ["view_vendor"]
              }
            ]
          },
          {
            name: "RFQ",
            path: "/dashboard/procurement/solicitation-management/rfq",
            permissions: [
              {
                module: "procurements",
                codenames: ["view_solicitation"]
              }
            ]
          },
          {
            name: "RFP",
            path: "/dashboard/procurement/solicitation-management/rfp",
            permissions: [
              {
                module: "procurements",
                codenames: ["view_requestforproposal"]
              }
            ]
          }
        ]
      },
      {
        name: "Competitive Bid Analysis",
        path: "/dashboard/procurement/competitive-bid-analysis",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_cba"]
          }
        ]
      },
      {
        name: "Purchase Order",
        path: "/dashboard/procurement/purchase-order",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_purchaseorder"]
          }
        ]
      },
      {
        // Shared Services manual v1.8, chapter 4
        name: "Compliance",
        path: "/dashboard/procurement/compliance/justifications",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_purchaserequest", "view_vendor", "view_cba"]
          }
        ],
        children: [
          {
            name: "Justifications",
            path: "/dashboard/procurement/compliance/justifications",
            permissions: [{ module: "procurements", codenames: ["view_purchaserequest"] }]
          },
          {
            name: "Supplier Due Diligence",
            path: "/dashboard/procurement/compliance/due-diligence",
            permissions: [{ module: "procurements", codenames: ["view_vendor"] }]
          },
          {
            name: "Vendor Selection Committees",
            path: "/dashboard/procurement/compliance/vendor-selection-committees",
            permissions: [{ module: "procurements", codenames: ["view_vendor"] }]
          },
          {
            name: "Prequalified Vendor Lists",
            path: "/dashboard/procurement/compliance/prequalified-vendor-lists",
            permissions: [{ module: "procurements", codenames: ["view_vendor"] }]
          },
          {
            name: "Procurement Thresholds",
            path: "/dashboard/procurement/compliance/thresholds",
            permissions: [{ module: "procurements", codenames: ["view_purchaserequest"] }]
          }
        ]
      },
      {
        name: "Procurement Report",
        path: "/dashboard/procurement/procurement-report",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_purchaserequest"]
          }
        ]
      }
    ]
  },
  {
    name: "Admin",
    icon: <AdminIcon />,
    permissions: [
      {
        module: "adminapp",
        codenames: [
          "view_itemrequisition",
          "view_assetrequest",
          "view_vehiclerequest",
          "view_paymentrequest"
        ]
      }
    ],
    children: [
      {
        name: "Inventory Management",
        path: "/dashboard/admin/inventory-management",
        permissions: [
          {
            module: "adminapp",
            codenames: ["view_consumable", "view_asset", "view_itemrequisition"]
          }
        ],
        children: [
          {
            name: "Consumable",
            path: "/dashboard/admin/inventory-management/consumable",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_itemrequisition"]
              }
            ]
          },
          {
            name: "Bin Card",
            path: "/dashboard/admin/inventory-management/bin-card",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_itemrequisition"]
              }
            ]
          },
          {
            name: "Opening Stock Upload",
            path: "/dashboard/admin/inventory-management/opening-stock",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_itemrequisition"]
              }
            ]
          },
          {
            name: "Item Requisition",
            path: "/dashboard/admin/inventory-management/item-requisition",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_itemrequisition"]
              }
            ]
          },
          {
            name: "Assets",
            path: "/dashboard/admin/inventory-management/assets",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_asset"]
              }
            ]
          },
          {
            name: "Asset Requests",
            path: "/dashboard/admin/inventory-management/asset-request",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_assetrequest"]
              }
            ]
          },
          {
            name: "Good Receive Note",
            path: "/dashboard/admin/inventory-management/good-receive-note",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_goodreceivenote"]
              }
            ]
          },
          {
            name: "Stores",
            path: "/dashboard/admin/inventory-management/stores",
            permissions: [
              {
                module: "config",
                codenames: ["view_store"]
              }
            ]
          },
          {
            name: "Store Transfers",
            path: "/dashboard/admin/inventory-management/store-transfers",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_storetransfer"]
              }
            ]
          },
          {
            name: "Return to Vendor",
            path: "/dashboard/admin/inventory-management/goods-returns",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_storetransfer"]
              }
            ]
          },
          {
            name: "Store Inspections",
            path: "/dashboard/admin/inventory-management/store-inspections",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_storetransfer"]
              }
            ]
          },
          {
            name: "Stock Releases",
            path: "/dashboard/admin/inventory-management/stock-releases",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_storetransfer"]
              }
            ]
          },
          {
            name: "Admin Tracker",
            path: "/dashboard/admin/admin-tracker",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_itemrequisition"]
              }
            ]
          }
        ]
      },
      {
        name: "Solicitation Management",
        path: "/dashboard/admin/solicitation-management",
        permissions: [
          {
            module: "adminapp",
            codenames: ["view_itemrequisition"]
          }
        ],
        children: [
          {
            name: "Request For Quotation",
            path: "/dashboard/admin/solicitation-management/rfq",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_itemrequisition"]
              }
            ]
          },
          {
            name: "Competitive Bid Analysis",
            path: "/dashboard/admin/solicitation-management/cba",
            permissions: [
              {
                module: "procurements",
                codenames: ["view_cba"]
              }
            ]
          }
        ]
      },
      {
        name: "Fleet Management",
        path: "/dashboard/admin/fleet-management",
        permissions: [
          {
            module: "adminapp",
            codenames: ["view_vehiclerequest", "view_vehiclemaintenanceticket"],
            requireAll: false // Use OR logic - user needs ANY of these permissions
          }
        ],
        children: [
          {
            name: "Vehicle Request",
            path: "/dashboard/admin/fleet-management/vehicle-request",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_vehiclerequest"]
              }
            ]
          },
          {
            name: "Vehicle Maintenance Ticket",
            path: "/dashboard/admin/fleet-management/vehicle-maintenance",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_vehiclemaintenanceticket"]
              }
            ]
          },
          {
            name: "Fuel Requests",
            path: "/dashboard/admin/fleet-management/fuel-request",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_fuelconsumptionrecord"]
              }
            ]
          },
          {
            name: "Fuel Coupon Register",
            path: "/dashboard/admin/fleet-management/fuel-coupons",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_fuelconsumptionrecord"]
              }
            ]
          },
          {
            name: "Fuel Coupon Replenishments",
            path: "/dashboard/admin/fleet-management/fuel-coupons/replenishments",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_fuelconsumptionrecord"]
              }
            ]
          },
          {
            name: "Fuel Checks",
            path: "/dashboard/admin/fleet-management/fuel-checks",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_fuelconsumptionrecord"]
              }
            ]
          },
          {
            name: "Fuel Report",
            path: "/dashboard/admin/fleet-management/fuel-report",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_fuelconsumptionrecord"]
              }
            ]
          }
        ]
      },
      {
        name: "Facility Management",
        path: "/dashboard/admin/facility-management",
        permissions: [
          {
            module: "adminapp",
            codenames: ["view_facilitymaintenanceticket"]
          }
        ],
        children: [
          {
            name: "Facility Maintenance Ticket",
            path: "/dashboard/admin/facility-management/facility-maintenance",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_facilitymaintenanceticket"]
              }
            ]
          }
        ]
      },
      {
        name: "Payment Request",
        path: "/dashboard/admin/payment-request",
        permissions: [
          {
            module: "adminapp",
            codenames: ["view_paymentrequest"]
          }
        ]
      },
      {
        name: "Service Orders",
        path: "/dashboard/procurement/service-orders",
        permissions: [
          {
            module: "procurements",
            codenames: ["view_serviceorder"]
          }
        ]
      },
      {
        name: "Service Level Agreements",
        path: "/dashboard/admin/agreements",
        permissions: [
          {
            module: "adminapp",
            codenames: ["view_paymentrequest"]
          }
        ]
      },
      {
        name: "Asset Maintenance",
        path: "/dashboard/admin/asset-maintenance",
        permissions: [
          {
            module: "adminapp",
            codenames: ["view_assetmaintenance"]
          }
        ]
      },
      {
        name: "Expense Authorization",
        path: "/dashboard/admin/expense-authorization",
        permissions: [
          {
            module: "adminapp",
            codenames: ["view_expenseauthorization"]
          }
        ]
      },
      {
        name: "Travel Expenses Report",
        path: "/dashboard/admin/travel-expenses-report",
        permissions: [
          {
            module: "adminapp",
            codenames: ["view_travelexpensereport"]
          }
        ]
      }
    ]
  },
  {
    name: "HR",
    icon: <HRIcon />,
    permissions: [
      {
        module: "hr",
        codenames: [
          "view_employee",
          "view_leaverequest",
          "view_timesheet",
          "view_jobadvertisement"
        ]
      },
      {
        module: "adhoc_requisitions",
        codenames: [
          "view_adhocrequisition",
          "view_adhocadvertisement",
          "view_adhocapplicant"
        ]
      }
    ],
    children: [
      {
        name: "Overview",
        path: "/dashboard/hr",
        permissions: [
          {
            module: "hr",
            codenames: ["view_employee"]
          }
        ]
      },
      {
        name: "Employee Management",
        permissions: [
          {
            module: "hr",
            codenames: ["view_employee", "view_workforceneedanalysis"]
          }
        ],
        children: [
          {
            name: "Workforce Need Analysis",
            path: "/dashboard/hr/workforce-need-analysis",
            permissions: [
              {
                module: "hr",
                codenames: ["view_workforceneedanalysis"]
              }
            ]
          },
          {
            name: "Workforce Database",
            path: "/dashboard/hr/workforce-database",
            permissions: [
              {
                module: "hr",
                codenames: ["view_employee"]
              }
            ]
          }
        ]
      },
      {
        name: "Recruitment",
        permissions: [
          {
            module: "hr",
            codenames: ["view_jobadvertisement", "view_jobapplication", "view_recruitmentrequisition"]
          }
        ],
        children: [
          {
            name: "Staffing Requisitions",
            path: "/dashboard/hr/staffing-requisitions",
            permissions: [
              {
                module: "hr",
                codenames: ["view_recruitmentrequisition"]
              }
            ]
          },
          {
            name: "Advertisement",
            path: "/dashboard/hr/advertisement",
            permissions: [
              {
                module: "hr",
                codenames: ["view_jobadvertisement"]
              }
            ]
          },
          {
            name: "Question Bank",
            path: "/dashboard/hr/question-bank",
            permissions: [
              {
                module: "hr",
                codenames: ["view_jobadvertisement"]
              }
            ]
          },
          {
            name: "Selection",
            path: "/dashboard/hr/selection",
            permissions: [
              {
                module: "hr",
                codenames: ["view_jobapplication"]
              }
            ]
          },
          {
            name: "Pre-boarding & Onboarding",
            path: "/dashboard/hr/onboarding",
            permissions: [
              {
                module: "hr",
                codenames: ["view_employee"]
              }
            ]
          },
          {
            // IT: recruited staff waiting for a work e-mail / ERP account
            name: "New Staff Accounts",
            path: "/dashboard/hr/new-staff-accounts",
            permissions: [
              {
                module: "hr",
                codenames: ["view_employee"]
              }
            ]
          },
          {
            name: "Terms & Conditions",
            path: "/dashboard/hr/employment-terms",
            permissions: [
              {
                module: "hr",
                codenames: ["view_jobapplication"]
              }
            ]
          }
        ]
      },
      {
        name: "Performance Management",
        children: [
          {
            name: "Dashboard",
            path: "/dashboard/performance",
          },
          {
            name: "My Appraisals",
            path: "/dashboard/performance/my-reviews",
          },
          {
            name: "Evaluations To Do",
            path: "/dashboard/performance/evaluations",
          },
          {
            name: "All Appraisals",
            path: "/dashboard/performance/reviews",
            permissions: [
              {
                module: "hr",
                codenames: ["view_assessment"]
              }
            ]
          },
          {
            name: "Appraisal Templates",
            path: "/dashboard/performance/templates",
            permissions: [
              {
                module: "hr",
                codenames: ["view_assessment"]
              }
            ]
          },
          {
            name: "KPIs",
            path: "/dashboard/performance/kpis",
          },
          {
            name: "Goal Setting",
            path: "/dashboard/hr/goals-management",
            permissions: [
              {
                module: "hr",
                codenames: ["view_goal"]
              }
            ]
          }
        ]
      },
      {
        name: "Employee compensation & benefits",
        permissions: [
          {
            module: "hr",
            codenames: ["view_compensation", "view_paygroup"] // Proper compensation permissions
          }
        ],
        children: [
          {
            name: "Compensation Category (Pay Group)",
            path: "/dashboard/hr/employee-benefit/pay-group",
            permissions: [
              {
                module: "hr",
                codenames: ["view_employee"] // Temporarily use basic HR permission
              }
            ]
          },
          {
            name: "Compensation",
            path: "/dashboard/hr/employee-benefit/compensation",
            permissions: [
              {
                module: "hr",
                codenames: ["view_employee"] // Temporarily use basic HR permission
              }
            ]
          },
          {
            name: "Compensation Spread",
            path: "/dashboard/hr/employee-benefit/compensation-spread",
            permissions: [
              {
                module: "hr",
                codenames: ["view_employee"] // Temporarily use basic HR permission
              }
            ]
          },
          {
            name: "Payroll",
            path: "/dashboard/hr/employee-benefit/pay-roll",
            permissions: [
              {
                module: "hr",
                codenames: ["view_employee"] // Temporarily use basic HR permission
              }
            ]
          }
        ]
      },
      {
        name: "Separation Management",
        path: "/dashboard/hr/separation-management",
        permissions: [
          {
            module: "hr",
            codenames: ["view_employeeseparation"]
          }
        ],
        children: [
          {
            name: "Separations",
            path: "/dashboard/hr/separation-management",
            permissions: [
              {
                module: "hr",
                codenames: ["view_employeeseparation"]
              }
            ]
          },
          {
            name: "Exit Tracker",
            path: "/dashboard/hr/separation-management/exit-tracker",
            permissions: [
              {
                module: "hr",
                codenames: ["view_employeeseparation"]
              }
            ]
          }
        ]
      },
      {
        // Shared Services Manual section 5: PARs, withholdings, probation, acting, transfers
        name: "Staff Records",
        path: "/dashboard/hr/personnel-actions",
        permissions: [
          {
            module: "hr",
            codenames: [
              "view_employee",
              "view_personnelactionreport",
              "view_salarywithholding",
              "view_probationassessment",
              "view_actingappointment",
              "view_stafftransfer"
            ]
          }
        ],
        children: [
          {
            name: "Personnel Action Reports",
            path: "/dashboard/hr/personnel-actions",
            permissions: [{ module: "hr", codenames: ["view_employee", "view_personnelactionreport"] }]
          },
          {
            name: "Salary Withholdings",
            path: "/dashboard/hr/salary-withholdings",
            permissions: [{ module: "hr", codenames: ["view_employee", "view_salarywithholding"] }]
          },
          {
            name: "Probation Assessments",
            path: "/dashboard/hr/probation-assessments",
            permissions: [{ module: "hr", codenames: ["view_employee", "view_probationassessment"] }]
          },
          {
            name: "Acting Appointments",
            path: "/dashboard/hr/acting-appointments",
            permissions: [{ module: "hr", codenames: ["view_employee", "view_actingappointment"] }]
          },
          {
            name: "Staff Transfers",
            path: "/dashboard/hr/staff-transfers",
            permissions: [{ module: "hr", codenames: ["view_employee", "view_stafftransfer"] }]
          }
        ]
      },
      {
        name: "Grievance Management",
        path: "/dashboard/hr/grievance-management",
        permissions: [
          {
            module: "hr",
            codenames: ["view_complaint"]
          }
        ]
      },
      {
        name: "Time Management",
        permissions: [
          {
            module: "hr",
            codenames: ["view_timesheet"]
          }
        ],
        children: [
          {
            name: "My Timesheets",
            path: "/dashboard/time-management",
            permissions: [
              {
                module: "hr",
                codenames: ["view_timesheet"]
              }
            ]
          },
          {
            name: "Approvals",
            path: "/dashboard/time-management/approvals",
            permissions: [
              {
                module: "hr",
                codenames: ["view_timesheet"]
              }
            ]
          },
          {
            name: "Project Activities",
            path: "/dashboard/time-management/projects",
            permissions: [
              {
                module: "hr",
                codenames: ["view_timesheet"]
              }
            ]
          },
          {
            name: "Analytics",
            path: "/dashboard/time-management/analytics",
            permissions: [
              {
                module: "hr",
                codenames: ["view_timesheet"]
              }
            ]
          },
          {
            name: "Reports",
            path: "/dashboard/time-management/reports",
            permissions: [
              {
                module: "hr",
                codenames: ["view_timesheet"]
              }
            ]
          }
        ]
      },
      {
        name: "Leave Management",
        permissions: [
          {
            module: "hr",
            codenames: ["view_leaverequest"]
          }
        ],
        children: [
          {
            name: "Dashboard",
            path: "/dashboard/leave",
            permissions: [
              {
                module: "hr",
                codenames: ["view_leaverequest"]
              }
            ]
          },
          {
            name: "Apply",
            path: "/dashboard/leave/apply",
            permissions: [
              {
                module: "hr",
                codenames: ["view_leaverequest"]
              }
            ]
          },
          {
            name: "My Leave",
            path: "/dashboard/leave/my-leave",
            permissions: [
              {
                module: "hr",
                codenames: ["view_leaverequest"]
              }
            ]
          },
          {
            name: "Leave List",
            path: "/dashboard/leave/list",
            permissions: [
              {
                module: "hr",
                codenames: ["view_leaverequest"]
              }
            ]
          },
          {
            name: "Assign Leave",
            path: "/dashboard/leave/assign",
            permissions: [
              {
                module: "hr",
                codenames: ["view_leaverequest"]
              }
            ]
          },
          {
            name: "Entitlements",
            path: "/dashboard/leave/entitlements",
            permissions: [
              {
                module: "hr",
                codenames: ["view_leaverequest"]
              }
            ]
          },
          {
            name: "My Entitlements",
            path: "/dashboard/leave/entitlements/mine",
            permissions: [
              {
                module: "hr",
                codenames: ["view_leaverequest"]
              }
            ]
          },
          {
            name: "Reports",
            path: "/dashboard/leave/reports",
            permissions: [
              {
                module: "hr",
                codenames: ["view_leaverequest"]
              }
            ]
          },
          {
            name: "Configure",
            path: "/dashboard/leave/configure",
            permissions: [
              {
                module: "hr",
                codenames: ["view_leaverequest"]
              }
            ]
          }
        ]
      },
      {
        name: "Adhoc Staff",
        permissions: [
          {
            module: "adhoc_requisitions",
            codenames: ["view_adhocrequisition", "view_adhocadvertisement", "view_adhocapplicant"]
          }
        ],
        children: [
          {
            name: "Adhoc Requisitions",
            path: "/dashboard/hr/adhoc/requisitions",
            permissions: [
              {
                module: "adhoc_requisitions",
                codenames: ["view_adhocrequisition"]
              }
            ]
          },
          {
            name: "Adverts & Applicants",
            path: "/dashboard/hr/adhoc/adverts",
            permissions: [
              {
                module: "adhoc_requisitions",
                codenames: ["view_adhocadvertisement"]
              }
            ]
          },
          {
            name: "Contract Recipients",
            path: "/dashboard/hr/adhoc/contract-recipients",
            permissions: [
              {
                module: "adhoc_requisitions",
                codenames: ["view_adhocapplicant"]
              }
            ]
          },
          {
            name: "Contract Acceptance",
            path: "/dashboard/hr/adhoc/acceptance",
            permissions: [
              {
                module: "adhoc_requisitions",
                codenames: ["view_adhocapplicant"]
              }
            ]
          },
          {
            name: "Accepted Contracts",
            path: "/dashboard/hr/adhoc/accepted-contracts",
            permissions: [
              {
                module: "adhoc_requisitions",
                codenames: ["view_adhocapplicant"]
              }
            ]
          },
          {
            name: "Adhoc Staff Database",
            path: "/dashboard/hr/adhoc/staff",
            permissions: [
              {
                module: "adhoc_requisitions",
                codenames: ["view_adhocapplicant"]
              }
            ]
          }
        ]
      },
      {
        name: "HR Reports",
        path: "/",
        permissions: [
          {
            module: "hr",
            codenames: ["view_employee"]
          }
        ]
      }
    ]
  },
  {
    name: "C&G",
    icon: <CGIcon />,
    permissions: [
      {
        module: "contract_grants",
        codenames: [
          "view_grant",
          "view_subgrant",
          "view_consultant",
          "view_contractrequest"
        ]
      }
    ],
    children: [
      {
        name: "Overview",
        path: "/dashboard/c-and-g/overview",
        permissions: [
          {
            module: "contract_grants",
            codenames: ["view_grant"]
          }
        ]
      },
      {
        name: "Donor Database",
        path: "/dashboard/c-and-g/donor-database",
        permissions: [
          {
            module: "projects",
            codenames: ["view_fundingsource"]
          }
        ]
      },
      {
        name: "Grants",
        path: "/dashboard/c-and-g/grant",
        permissions: [
          {
            module: "contract_grants",
            codenames: ["view_grant"]
          }
        ]
      },
      {
        name: "Sub Grants",
        permissions: [
          {
            module: "contract_grants",
            codenames: ["view_subgrant", "view_subgrantaward"]
          }
        ],
        children: [
          {
            name: "Sub Grant Adverts",
            path: "/dashboard/c-and-g/sub-grant",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_subgrant"]
              }
            ]
          },
          {
            name: "Awards",
            path: "/dashboard/c-and-g/sub-grant/awards",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_subgrantaward"]
              }
            ]
          },
          {
            name: "Pre-award Assessment",
            path: "/dashboard/c-and-g/sub-grant/preaward-assessment",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_subgrant"]
              }
            ]
          },
          {
            name: "Awarded Beneficiaries",
            path: "/dashboard/c-and-g/awarded-beneficiaries",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_subgrantaward"]
              }
            ]
          }
        ]
      },
      {
        name: "Closeout",
        permissions: [
          {
            module: "contract_grants",
            codenames: ["view_closeoutplan"]
          }
        ],
        children: [
          {
            name: "Closeout Plan",
            path: "/dashboard/c-and-g/close-out-plan",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_closeoutplan"]
              }
            ]
          },
          {
            name: "Activity Headings",
            path: "/dashboard/c-and-g/close-out-plan/activity-headings",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_closeoutplan"]
              }
            ]
          }
        ]
      },
      {
        name: "Contract Management",
        permissions: [
          {
            module: "contract_grants",
            codenames: ["view_contractrequest", "view_consultant", "view_agreement"]
          }
        ],
        children: [
          {
            name: "Contract Request",
            path: "/dashboard/c-and-g/contract-request",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_contractrequest"]
              }
            ]
          },
          {
            name: "Consultant Management",
            path: "/dashboard/c-and-g/consultancy",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_consultant"]
              }
            ]
          },
          {
            name: "Consultancy Database",
            path: "/dashboard/c-and-g/consultancy-database",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_consultant"]
              }
            ]
          },
          {
            name: "Consultant Contract Dashboard",
            path: "/dashboard/c-and-g/consultant/consultance-acceptance",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_consultant"]
              }
            ]
          },
          {
            name: "Consultancy Report",
            path: "/dashboard/c-and-g/consultancy-report",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_consultancyreport"]
              }
            ]
          },
          {
            name: "Sub-recipient Financial Reports",
            path: "/dashboard/c-and-g/sfrs",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_subgrant"]
              }
            ]
          },
          {
            name: "Overdue SFRs",
            path: "/dashboard/c-and-g/sfrs/overdue",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_subgrant"]
              }
            ]
          },
          {
            name: "Sub-award Tracker",
            path: "/dashboard/c-and-g/sub-award-tracker",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_subgrant"]
              }
            ]
          },
          {
            name: "Deliverables",
            path: "/dashboard/c-and-g/deliverables",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_deliverable"]
              }
            ]
          },
          {
            name: "Service Level Agreement",
            path: "/dashboard/c-and-g/agreements",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_agreement"]
              }
            ]
          },
          {
            name: "Facilitator Management",
            path: "/dashboard/c-and-g/facilitator-management",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_facilitator"]
              }
            ]
          },
          {
            name: "Facilitator Database",
            path: "/dashboard/c-and-g/facilitator-database",
            permissions: [
              {
                module: "contract_grants",
                codenames: ["view_facilitator"]
              }
            ]
          }
        ]
      },
      {
        name: "C&G Reports",
        path: "/",
        permissions: [
          {
            module: "contract_grants",
            codenames: ["view_grant"]
          }
        ]
      }
    ]
  },
  {
    name: "Finance",
    path: "/dashboard/finance",
    icon: <DollarSign />,
    permissions: [
      {
        module: "finance",
        codenames: ["view_budgetline", "view_chartofaccounts", "view_journalentry"]
      }
    ],
    children: [
      // Grouped like QuickBooks Online (nonprofit terms). Pages with sample data or duplicates were
      // taken off the menu (not deleted): dashboards, analysis, financial/budget report hubs, sales
      // orders, mock invoices, expenses/expense tracking, integration dashboard, old donor report.
      {
        name: "Home",
        path: "/dashboard/finance",
        permissions: [
          {
            module: "finance",
            codenames: ["view_budgetline"]
          }
        ]
      },
      {
        name: "Grants & Projects",
        permissions: [
          {
            module: "finance",
            codenames: ["view_financeobligation", "view_financeexpenditure", "view_financialreport"]
          },
          {
            module: "programs",
            codenames: ["view_fundrequest"]
          }
        ],
        children: [
          {
            name: "Commitments",
            path: "/dashboard/finance/obligations",
            permissions: [
              {
                module: "finance",
                codenames: ["view_financeobligation"]
              }
            ]
          },
          {
            name: "Approved Fund Requests",
            path: "/dashboard/finance/approved-fund-requests",
            permissions: [
              {
                module: "programs",
                codenames: ["view_fundrequest"]
              }
            ]
          },
          {
            name: "Recorded Expenditures",
            path: "/dashboard/finance/expenditures",
            permissions: [
              {
                module: "finance",
                codenames: ["view_financeexpenditure"]
              }
            ]
          },
          {
            name: "Project Budget Lines",
            path: "/dashboard/finance/project-budget-lines",
            permissions: [
              {
                module: "finance",
                codenames: ["view_financialreport"]
              }
            ]
          },
          {
            name: "Classes",
            path: "/dashboard/finance/classes",
            permissions: [
              {
                module: "finance",
                codenames: ["view_financialreport"]
              }
            ]
          }
        ]
      },
      {
        name: "Expenses & Bills",
        permissions: [
          {
            module: "adminapp",
            codenames: ["view_paymentrequest"]
          },
          {
            module: "finance",
            codenames: ["view_paymentvoucher", "view_chartofaccounts", "view_paymentdisbursement", "view_pettycash", "view_honourcertificate"]
          }
        ],
        children: [
          {
            name: "Approved Payment Requests",
            path: "/dashboard/finance/approved-payment-requests",
            permissions: [
              {
                module: "adminapp",
                codenames: ["view_paymentrequest"]
              }
            ]
          },
          {
            name: "Payment Vouchers",
            path: "/dashboard/finance/payment-vouchers",
            permissions: [
              {
                module: "finance",
                codenames: ["view_paymentvoucher"]
              }
            ]
          },
          {
            name: "Vendor Bills",
            path: "/dashboard/finance/accounts-payable",
            permissions: [
              {
                module: "finance",
                codenames: ["view_chartofaccounts"]
              }
            ]
          },
          {
            name: "Payroll Payments",
            path: "/dashboard/finance/pending-payments",
            permissions: [
              {
                module: "finance",
                codenames: ["view_paymentdisbursement"]
              }
            ]
          },
          {
            name: "Petty Cash",
            path: "/dashboard/finance/petty-cash",
            permissions: [
              {
                module: "finance",
                codenames: ["view_pettycash"]
              }
            ]
          },
          {
            name: "Honour Certificates",
            path: "/dashboard/finance/honour-certificates",
            permissions: [
              {
                module: "finance",
                codenames: ["view_honourcertificate"]
              }
            ]
          },
          {
            name: "Travel Reconciliation",
            path: "/dashboard/finance/travel-reconciliation",
            permissions: [
              {
                module: "finance",
                codenames: ["view_chartofaccounts"]
              }
            ]
          },
          {
            name: "Payment Disbursements",
            path: "/dashboard/finance/disbursements",
            permissions: [
              {
                module: "finance",
                codenames: ["view_paymentdisbursement"]
              }
            ]
          },
          {
            name: "Shared Facilities",
            path: "/dashboard/finance/shared-facilities",
            permissions: [
              {
                module: "finance",
                codenames: ["view_paymentvoucher"]
              }
            ]
          }
        ]
      },
      {
        name: "Donors & Income",
        permissions: [
          {
            module: "finance",
            codenames: ["view_chartofaccounts", "view_vendorbill"]
          }
        ],
        children: [
          {
            name: "Customers / Donors",
            path: "/dashboard/finance/customers",
            permissions: [
              {
                module: "finance",
                codenames: ["view_chartofaccounts"]
              }
            ]
          },
          {
            name: "Invoices",
            path: "/dashboard/finance/accounts-receivable",
            permissions: [
              {
                module: "finance",
                codenames: ["view_chartofaccounts"]
              }
            ]
          },
          {
            name: "Expense Recovery",
            path: "/dashboard/finance/expense-recovery",
            permissions: [
              {
                module: "finance",
                codenames: ["view_vendorbill"]
              }
            ]
          }
        ]
      },
      {
        name: "Banking",
        permissions: [
          {
            module: "finance",
            codenames: ["view_chartofaccounts", "view_bankreconcialiation"]
          }
        ],
        children: [
          {
            name: "Bank Accounts",
            path: "/dashboard/finance/bank-accounts",
            permissions: [
              {
                module: "finance",
                codenames: ["view_chartofaccounts"]
              }
            ]
          },
          {
            name: "Bank Reconciliation",
            path: "/dashboard/finance/bank-reconciliation",
            permissions: [
              {
                module: "finance",
                codenames: ["view_bankreconcialiation"]
              }
            ]
          }
        ]
      },
      {
        name: "Taxes",
        permissions: [
          {
            module: "finance",
            codenames: ["view_taxtype", "view_taxremittance", "view_taxauthority"]
          }
        ],
        children: [
          {
            name: "Tax Withholdings",
            path: "/dashboard/finance/tax-withholdings",
            permissions: [
              {
                module: "finance",
                codenames: ["view_taxtype"]
              }
            ]
          },
          {
            name: "Tax Remittances",
            path: "/dashboard/finance/tax-remittance",
            permissions: [
              {
                module: "finance",
                codenames: ["view_taxremittance"]
              }
            ]
          },
          {
            name: "Tax Types",
            path: "/dashboard/finance/tax-types",
            permissions: [
              {
                module: "finance",
                codenames: ["view_taxtype"]
              }
            ]
          },
          {
            name: "Tax Authorities",
            path: "/dashboard/finance/tax-authorities",
            permissions: [
              {
                module: "finance",
                codenames: ["view_taxauthority"]
              }
            ]
          }
        ]
      },
      {
        name: "Accounting",
        permissions: [
          {
            module: "finance",
            codenames: ["view_chartofaccounts", "view_journalentry"]
          }
        ],
        children: [
          {
            name: "Chart of Accounts",
            path: "/dashboard/finance/chart-of-accounts",
            permissions: [
              {
                module: "finance",
                codenames: ["view_chartofaccounts"]
              }
            ]
          },
          {
            name: "Journal Entries",
            path: "/dashboard/finance/journal-entries",
            permissions: [
              {
                module: "finance",
                codenames: ["view_journalentry"]
              }
            ]
          },
          {
            name: "Accounting Periods",
            path: "/dashboard/finance/accounting-periods",
            permissions: [
              {
                module: "finance",
                codenames: ["view_accountingperiod"]
              }
            ]
          },
          {
            name: "Classifications",
            path: "/dashboard/finance/classifications",
            permissions: [
              {
                module: "finance",
                codenames: ["view_chartofaccounts"]
              }
            ]
          },
          {
            name: "Cost Rules",
            path: "/dashboard/finance/cost-rules",
            permissions: [
              {
                module: "finance",
                codenames: ["view_chartofaccounts"]
              }
            ]
          },
          {
            name: "Prior Approvals",
            path: "/dashboard/finance/prior-approvals",
            permissions: [
              {
                module: "finance",
                codenames: ["view_chartofaccounts"]
              }
            ]
          },
          {
            name: "Fixed Assets & Depreciation",
            path: "/dashboard/finance/fixed-assets",
            permissions: [
              {
                module: "finance",
                codenames: ["view_chartofaccounts"]
              }
            ]
          }
        ]
      },
      {
        name: "Reports",
        permissions: [
          {
            module: "finance",
            codenames: ["view_financialreport"]
          }
        ],
        children: [
          {
            name: "Statement of Financial Position",
            path: "/dashboard/finance/reports/balance-sheet",
            permissions: [
              {
                module: "finance",
                codenames: ["view_financialreport"]
              }
            ]
          },
          {
            name: "Statement of Activity",
            path: "/dashboard/finance/reports/income-statement",
            permissions: [
              {
                module: "finance",
                codenames: ["view_financialreport"]
              }
            ]
          },
          {
            name: "Cash Flow Statement",
            path: "/dashboard/finance/reports/cash-flow",
            permissions: [
              {
                module: "finance",
                codenames: ["view_financialreport"]
              }
            ]
          },
          {
            name: "Trial Balance",
            path: "/dashboard/finance/reports/trial-balance",
            permissions: [
              {
                module: "finance",
                codenames: ["view_financialreport"]
              }
            ]
          },
          {
            name: "General Ledger",
            path: "/dashboard/finance/reports/general-ledger",
            permissions: [
              {
                module: "finance",
                codenames: ["view_financialreport"]
              }
            ]
          },
          {
            name: "Budget vs Actual",
            path: "/dashboard/finance/reports/budget-variance",
            permissions: [
              {
                module: "finance",
                codenames: ["view_financialreport"]
              }
            ]
          },
          {
            name: "Donor Financial Report (SFR)",
            path: "/dashboard/finance/reports/sfr",
            permissions: [
              {
                module: "finance",
                codenames: ["view_financialreport"]
              }
            ]
          },
          {
            name: "Advance Aging",
            path: "/dashboard/finance/reports/advance-aging",
            permissions: [
              {
                module: "finance",
                codenames: ["view_financialreport"]
              }
            ]
          }
        ]
      }
    ]
  }
];

// ==================== GLOBAL HUB LINKS ====================
// The staff self-service part of the sidebar, in four groups: Me, Requests, Approvals & Tasks,
// Organisation. An entry with no `permissions` and no `access` is for every signed-in staff member
// (ordinary staff hold almost no permission codenames, so self-service entries must not need any).
// An entry with rules is shown when any rule matches (see src/hooks/useGlobalHubItems.ts).
// Manager / officer screens live in their department menus, not here.
const MANAGER_ROLES: GlobalHubAccess = { managers: true, departments: ["hr"] };

export const globalHubLinks: GlobalHubItem[] = [
  // ==================== ME ====================
  { label: "My Profile", path: "/dashboard/account", icon: <User className="w-4 h-4" />, category: "me" },
  { label: "My Payslips", path: "/dashboard/global-hub/my-payslips", icon: <Receipt className="w-4 h-4" />, category: "me" },
  { label: "My Leave", path: "/dashboard/leave/my-leave", icon: <Calendar className="w-4 h-4" />, category: "me" },
  { label: "Apply for Leave", path: "/dashboard/leave/apply", icon: <CalendarPlus className="w-4 h-4" />, category: "me" },
  { label: "My Timesheet", path: "/dashboard/time-management", icon: <Clock className="w-4 h-4" />, category: "me" },
  { label: "My Appraisals", path: "/dashboard/performance/my-reviews", icon: <Award className="w-4 h-4" />, category: "me" },
  { label: "My Advances", path: "/dashboard/global-hub/my-advances", icon: <Wallet className="w-4 h-4" />, category: "me" },
  { label: "My Travel Expenses", path: "/dashboard/hr/travel-expenses", icon: <Plane className="w-4 h-4" />, category: "me" },
  {
    label: "My Deliverables",
    path: "/dashboard/my-deliverables",
    icon: <ClipboardList className="w-4 h-4" />,
    category: "me",
    access: { consultants: true }
  },

  // ==================== REQUESTS ====================
  { label: "Purchase Request", path: "/dashboard/procurement/purchase-request", icon: <ShoppingCart className="w-4 h-4" />, category: "requests" },
  { label: "Activity Memo", path: "/dashboard/procurement/activity-memo", icon: <FileText className="w-4 h-4" />, category: "requests" },
  { label: "Payment Request", path: "/dashboard/admin/payment-request", icon: <CreditCard className="w-4 h-4" />, category: "requests" },
  { label: "Fund Request", path: "/dashboard/programs/fund-request", icon: <DollarSign className="w-4 h-4" />, category: "requests" },
  { label: "Expense Authorization", path: "/dashboard/admin/expense-authorization", icon: <DollarSign className="w-4 h-4" />, category: "requests" },
  { label: "Travel Request", path: "/dashboard/programs/plan/site-visit", icon: <MapPin className="w-4 h-4" />, category: "requests" },
  { label: "Vehicle Request", path: "/dashboard/admin/fleet-management/vehicle-request", icon: <Car className="w-4 h-4" />, category: "requests" },
  { label: "Fuel Request", path: "/dashboard/admin/fleet-management/fuel-request", icon: <Car className="w-4 h-4" />, category: "requests" },
  { label: "Item Requisition", path: "/dashboard/admin/inventory-management/item-requisition", icon: <Package className="w-4 h-4" />, category: "requests" },
  { label: "Asset Request", path: "/dashboard/admin/asset-request", icon: <Package className="w-4 h-4" />, category: "requests" },
  { label: "Facility Maintenance", path: "/dashboard/admin/facility-management/facility-maintenance", icon: <Wrench className="w-4 h-4" />, category: "requests" },
  { label: "Contract Request", path: "/dashboard/c-and-g/contract-request", icon: <ScrollText className="w-4 h-4" />, category: "requests" },
  { label: "Support Tickets", path: "/dashboard/support", icon: <HeartHandshake className="w-4 h-4" />, category: "requests" },
  // Raised by managers; HR's own lists are in the HR menu
  {
    label: "Staff Requisition",
    path: "/dashboard/global-hub/staff-requisition",
    icon: <UserPlus className="w-4 h-4" />,
    category: "requests",
    access: MANAGER_ROLES
  },
  {
    label: "My Adhoc Requisitions",
    path: "/dashboard/adhoc-requisition/my-requisitions",
    icon: <Users className="w-4 h-4" />,
    category: "requests",
    permissions: [{ module: "adhoc_requisitions", codenames: ["add_adhocrequisition"] }],
    access: MANAGER_ROLES
  },

  // ==================== APPROVALS & TASKS ====================
  { label: "Approvals and Tasks", path: "/dashboard/global-hub/tasks", icon: <CheckSquare className="w-4 h-4" />, category: "approvals" },
  {
    label: "Pending Exit Clearances",
    path: "/dashboard/global-hub/pending-exit-clearances",
    icon: <ListChecks className="w-4 h-4" />,
    category: "approvals",
    // Leavers are cleared by their supervisor, HR, Finance and Admin/IT
    permissions: [{ module: "hr", codenames: ["change_employeeseparation", "change_separationchecklistitem"] }],
    access: { managers: true, departments: ["hr", "finance", "admin"] }
  },
  {
    label: "My Recruitments",
    path: "/dashboard/my-recruitments",
    icon: <Briefcase className="w-4 h-4" />,
    category: "approvals",
    access: MANAGER_ROLES
  },
  { label: "Notifications", path: "/dashboard/notifications", icon: <Bell className="w-4 h-4" />, category: "approvals" },

  // ==================== ORGANISATION ====================
  { label: "Announcements", path: "/dashboard/global-hub/announcements", icon: <Megaphone className="w-4 h-4" />, category: "organisation" },
  { label: "Directory", path: "/dashboard/global-hub/directory", icon: <Contact className="w-4 h-4" />, category: "organisation" },
  { label: "Organization Chart", path: "/dashboard/global-hub/org-chart", icon: <Network className="w-4 h-4" />, category: "organisation" },
  { label: "Calendar", path: "/dashboard/global-hub/calendar", icon: <Calendar className="w-4 h-4" />, category: "organisation" },
  { label: "Internal Vacancies", path: "/dashboard/global-hub/vacancies", icon: <Briefcase className="w-4 h-4" />, category: "organisation" },
  { label: "Policies & Handbook", path: "/dashboard/global-hub/policies", icon: <BookOpen className="w-4 h-4" />, category: "organisation" },
  { label: "Messages", path: "/dashboard/global-hub/messages", icon: <MessageSquare className="w-4 h-4" />, category: "organisation" }
];

// ==================== MODULE/SETTINGS LINKS ====================
export const moduleLinks: SidebarItem[] = [
  // Settings Menu - Available to admin-level users who manage users and permissions
  {
    name: "Settings",
    icon: <ScanEye />,
    permissions: [
      {
        module: "users",
        codenames: ["view_user"],
        requireAll: false // Any user management permission qualifies
      }
    ],
    children: [
      {
        name: "Access Management",
        permissions: [
          {
            module: "users",
            codenames: ["view_user", "change_user"],
            requireAll: false
          }
        ],
        children: [
          {
            name: "Users",
            path: "/dashboard/users",
            permissions: [
              {
                module: "users",
                codenames: ["view_user"]
              }
            ]
          },
          {
            name: "Authorization",
            path: "/dashboard/authorization",
            permissions: [
              {
                module: "authorization",
                codenames: ["view_role", "view_permission"]
              }
            ]
          }
        ]
      }
    ]
  },
  // Modules Menu - Super Admin Only (is_superuser = true)
  {
    name: "Modules",
    path: "/dashboard/modules",
    icon: <Package />,
    permissions: [
      {
        module: "superuser",
        codenames: ["is_superuser"], // This will be handled by our unified permission system
        requireAll: true
      }
    ],
    children: [
      {
        name: "Projects",
        path: "/dashboard/modules/project",
        permissions: [
          {
            module: "superuser",
            codenames: ["is_superuser"]
          }
        ]
      },
      {
        name: "Programs",
        path: "/dashboard/modules/programs",
        permissions: [
          {
            module: "superuser",
            codenames: ["is_superuser"]
          }
        ]
      },
      {
        name: "Admin Module",
        path: "/dashboard/modules/admin",
        permissions: [
          {
            module: "superuser",
            codenames: ["is_superuser"]
          }
        ]
      },
      {
        name: "Config",
        path: "/dashboard/modules/config",
        permissions: [
          {
            module: "superuser",
            codenames: ["is_superuser"]
          }
        ]
      },
      {
        name: "Procurement",
        path: "/dashboard/modules/procurement",
        permissions: [
          {
            module: "superuser",
            codenames: ["is_superuser"]
          }
        ]
      },
      {
        name: "HR",
        path: "/dashboard/modules/hr",
        permissions: [
          {
            module: "superuser",
            codenames: ["is_superuser"]
          }
        ]
      },
      {
        name: "C and G",
        path: "/dashboard/modules/c-and-g",
        permissions: [
          {
            module: "superuser",
            codenames: ["is_superuser"]
          }
        ]
      },
      {
        name: "Finance",
        path: "/dashboard/modules/finance",
        permissions: [
          {
            module: "superuser",
            codenames: ["is_superuser"]
          }
        ]
      },
      {
        name: "Audit Log",
        path: "/dashboard/audit-log",
        permissions: [
          {
            module: "superuser",
            codenames: ["is_superuser"]
          }
        ]
      }
    ]
  }
];

// Category definitions for Global Hub UI (in display order)
export const globalHubCategories = {
  me: { label: "Me", icon: <User className="w-4 h-4" /> },
  requests: { label: "Requests", icon: <FileText className="w-4 h-4" /> },
  approvals: { label: "Approvals & Tasks", icon: <CheckSquare className="w-4 h-4" /> },
  organisation: { label: "Organisation", icon: <Building2 className="w-4 h-4" /> }
};
