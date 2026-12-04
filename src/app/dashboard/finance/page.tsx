import Link from "next/link";
import Card from "@/components/Card";
import { Button } from "@/components/ui/button";
import {
  BarChart,
  Database,
  FileText,
  Settings,
  TrendingUp,
  Book,
  CreditCard,
  Link2,
  Users,
  Receipt,
  ShoppingCart,
  Calculator,
  DollarSign,
  FileCheck,
  Building2,
  Wallet
} from "lucide-react";
import { FinanceDashboardStats } from "@/features/finance/components/dashboard/FinanceDashboardStats";

export default function FinancePage() {
  // Shortcuts to the main finance work, grouped as in the side menu
  const financeModules = [
    {
      title: "Payment Requests",
      description: "Approved requests waiting for a payment voucher",
      href: "/dashboard/finance/approved-payment-requests",
      icon: FileCheck,
      color: "bg-yellow-600",
    },
    {
      title: "Payment Vouchers",
      description: "Prepare, approve and pay vouchers",
      href: "/dashboard/finance/payment-vouchers",
      icon: Receipt,
      color: "bg-green-600",
    },
    {
      title: "Fund Requests",
      description: "Approved office fund requests to disburse",
      href: "/dashboard/finance/approved-fund-requests",
      icon: Wallet,
      color: "bg-amber-600",
    },
    {
      title: "Commitments",
      description: "Grant obligations and disbursements received",
      href: "/dashboard/finance/obligations",
      icon: DollarSign,
      color: "bg-emerald-600",
    },
    {
      title: "Project Budget Lines",
      description: "Each project's donor budget by cost category",
      href: "/dashboard/finance/project-budget-lines",
      icon: Calculator,
      color: "bg-red-600",
    },
    {
      title: "Bank Accounts",
      description: "Project bank accounts and voucher numbering",
      href: "/dashboard/finance/bank-accounts",
      icon: CreditCard,
      color: "bg-teal-500",
    },
    {
      title: "Bank Reconciliation",
      description: "Match bank statements to the books",
      href: "/dashboard/finance/bank-reconciliation",
      icon: CreditCard,
      color: "bg-cyan-600",
    },
    {
      title: "Taxes",
      description: "Withholdings and remittances per project",
      href: "/dashboard/finance/tax-withholdings",
      icon: Calculator,
      color: "bg-rose-600",
    },
    {
      title: "Chart of Accounts",
      description: "The accounts structure",
      href: "/dashboard/finance/chart-of-accounts",
      icon: Book,
      color: "bg-green-500",
    },
    {
      title: "Journal Entries",
      description: "Manual entries and postings",
      href: "/dashboard/finance/journal-entries",
      icon: FileText,
      color: "bg-purple-500",
    },
    {
      title: "Classifications",
      description: "FCO numbers, cost categories and budget lines",
      href: "/dashboard/finance/classifications",
      icon: Database,
      color: "bg-blue-500",
    },
    {
      title: "Donor Financial Report",
      description: "Budget vs spending by cost category (SFR)",
      href: "/dashboard/finance/reports/sfr",
      icon: BarChart,
      color: "bg-orange-500",
    },
    {
      title: "Payroll Payments",
      description: "Prepare the payroll voucher and pay approved payrolls",
      href: "/dashboard/finance/pending-payments",
      icon: Users,
      color: "bg-green-600",
    },
    {
      title: "Petty Cash",
      description: "Requests, the float and cash counts",
      href: "/dashboard/finance/petty-cash",
      icon: Wallet,
      color: "bg-amber-500",
    },
    {
      title: "Cost Rules",
      description: "Allowable, prior-approval and unallowable costs",
      href: "/dashboard/finance/cost-rules",
      icon: FileCheck,
      color: "bg-slate-500",
    },
    {
      title: "Prior Approvals",
      description: "Request and decide prior approval for restricted costs",
      href: "/dashboard/finance/prior-approvals",
      icon: FileCheck,
      color: "bg-teal-600",
    },
    {
      title: "Advance Aging",
      description: "Unretired advances and delinquent ones",
      href: "/dashboard/finance/reports/advance-aging",
      icon: TrendingUp,
      color: "bg-red-500",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Finance Module</h1>
        <p className="text-gray-600">
          Accounting, payments, budgets and grant reporting
        </p>
      </div>

      {/* Module Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {financeModules.map((module) => {
          const IconComponent = module.icon;
          return (
            <Link key={module.href} href={module.href}>
              <Card className="p-6 hover:shadow-md transition-shadow cursor-pointer h-full">
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className={`${module.color} p-3 rounded-lg text-white`}>
                    <IconComponent size={24} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-2">{module.title}</h3>
                    <p className="text-gray-600 text-sm">{module.description}</p>
                  </div>
                  <Button variant="outline" size="sm" className="mt-auto">
                    Open Module
                  </Button>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Quick Stats */}
      <FinanceDashboardStats />
    </div>
  );
}