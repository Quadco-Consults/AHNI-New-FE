"use client";

import { ColumnDef } from "@tanstack/react-table";
import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import Card from "@/components/Card";
import DataTable from "@/components/Table/DataTable";
import AddSquareIcon from "@/components/icons/AddSquareIcon";
import EyeIcon from "@/components/icons/EyeIcon";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import SearchIcon from "@/components/icons/SearchIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { HrRoutes } from "@/constants/RouterConstants";
import { useGetPerformanceAssesments } from "@/features/hr/controllers/hrPerformanceAssessmentController";
import useDebounce from "@/utils/useDebounce";
import { cn } from "@/lib/utils";
import { getEvaluationProgress, getRatingLabel } from "@/features/hr/utils/performanceCalculations";
import { formatLabel } from "@/utils/formatLabel";

const PAGE_SIZE = 20;

const STATUS_STYLES: Record<string, string> = {
  completed: "bg-green-50 text-green-500",
  approved: "bg-green-50 text-green-500",
  in_progress: "bg-blue-50 text-blue-500",
  submitted: "bg-purple-50 text-purple-500",
  pending: "bg-yellow-50 text-yellow-500",
  rejected: "bg-red-50 text-red-500",
  draft: "bg-gray-50 text-gray-500",
};

const employeeName = (assessment: any) => {
  if (assessment?.employee_name) return assessment.employee_name;
  const employee = assessment?.employee;
  if (typeof employee === "object" && employee) {
    const firstName = employee.legal_firstname || employee.first_name || "";
    const lastName = employee.legal_lastname || employee.last_name || "";
    return `${firstName} ${lastName}`.trim() || "N/A";
  }
  return "N/A";
};

const PerformanceManagement: React.FC = () => {
  const router = useRouter();

  const [searchTerm, setSearchTerm] = React.useState<string>("");
  const [page, setPage] = React.useState(1);
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  React.useEffect(() => setPage(1), [debouncedSearchTerm]);

  // Fetch performance assessments
  const { data: performanceAssesmentData, isLoading: isLoading, refetch } =
    useGetPerformanceAssesments({
      search: debouncedSearchTerm || "",
      page,
      size: PAGE_SIZE,
    });

  // Refetch when window gains focus
  React.useEffect(() => {
    const handleFocus = () => {
      refetch();
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [refetch]);

  const viewAssessment = (id: string) => router.push(`/dashboard/hr/performance-management/${id}`);

  const columns: ColumnDef<any>[] = [
    {
      header: "Employee",
      id: "employee",
      size: 220,
      cell: ({ row }) => (
        <div className='max-w-[220px]'>
          <p className='font-medium text-black dark:text-white truncate'>{employeeName(row.original)}</p>
          <p className='text-xs text-gray-500 truncate' title={row.original?.description || ""}>
            {row.original?.description || "No description"}
          </p>
        </div>
      ),
    },
    {
      header: "Cycle",
      id: "cycle",
      size: 200,
      cell: ({ row }) => (
        <div className='max-w-[200px]'>
          <p className='truncate'>{row.original?.cycle_name || "N/A"}</p>
          <p className='text-xs text-gray-500 whitespace-nowrap'>
            {row.original?.start_date || "N/A"} - {row.original?.end_date || "N/A"}
          </p>
        </div>
      ),
    },
    {
      header: "Final Rating",
      id: "final_rating",
      size: 130,
      cell: ({ row }) => {
        const rating = row?.original?.final_rating;
        const numericRating = rating ? parseFloat(rating.toString()) : null;

        if (numericRating && numericRating > 0) {
          return (
            <div className='flex flex-col'>
              <p className='font-semibold'>{numericRating.toFixed(2)}/5</p>
              <p className='text-xs text-gray-600'>{getRatingLabel(numericRating)}</p>
            </div>
          );
        }
        return <Badge className='p-1 rounded-lg bg-yellow-50 text-yellow-500'>Pending</Badge>;
      },
    },
    {
      header: "Progress",
      id: "progress",
      size: 140,
      cell: ({ row }) => {
        const evaluators = row?.original?.evaluators || [];
        const progress = getEvaluationProgress(evaluators);
        return (
          <div className='flex items-center gap-2 min-w-[110px]'>
            <div className='flex-1 bg-gray-200 rounded-full h-2'>
              <div className='bg-primary h-2 rounded-full transition-all' style={{ width: `${progress}%` }} />
            </div>
            <span className='text-xs'>{progress}%</span>
          </div>
        );
      },
    },
    {
      header: "Status",
      id: "status",
      size: 120,
      cell: ({ row }) => {
        const status = String(row?.original?.status || "draft").toLowerCase();
        return (
          <Badge
            className={cn(
              "p-1 rounded-lg capitalize whitespace-nowrap",
              STATUS_STYLES[status] || "bg-gray-50 text-gray-500"
            )}
          >
            {formatLabel(status)}
          </Badge>
        );
      },
    },
    {
      header: "",
      id: "actions",
      size: 70,
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant='ghost' className='flex gap-2 py-6' aria-label='Appraisal actions'>
                <MoreOptionsHorizontalIcon />
              </Button>
            </PopoverTrigger>
            <PopoverContent className='w-fit'>
              <Button
                className='w-full flex items-center justify-start gap-2'
                variant='ghost'
                onClick={() => viewAssessment(row.original?.id)}
              >
                <EyeIcon />
                View
              </Button>
            </PopoverContent>
          </Popover>
        </div>
      ),
    },
  ];

  const results = performanceAssesmentData?.data?.results || [];

  return (
    <div className='space-y-5'>
      <div className='flex justify-between items-center'>
        <p className='text-sm text-gray-600'>
          Total Appraisals: {performanceAssesmentData?.data?.pagination?.count ?? results.length}
        </p>
        <Link href={HrRoutes.PERFORMANCE_MANAGEMENT_CREATE}>
          <Button>
            <AddSquareIcon />
            Create New
          </Button>
        </Link>
      </div>

      <Card className='space-y-4'>
        <div className='flex flex-wrap items-center justify-start gap-2'>
          <span className='flex items-center w-full sm:w-1/3 px-2 py-2 border rounded-lg'>
            <SearchIcon />
            <input
              className='ml-2 h-6 border-none bg-none focus:outline-none outline-none w-[100%]'
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              type='text'
              placeholder='Search appraisals...'
              aria-label='Search appraisals'
            />
          </span>
        </div>

        <div className='w-full overflow-x-auto'>
          <DataTable
            columns={columns}
            data={results}
            isLoading={isLoading}
            onRowClick={(row) => viewAssessment(row.original?.id)}
            pagination={{
              total: performanceAssesmentData?.data?.pagination?.count || results.length,
              pageSize: PAGE_SIZE,
              page,
              onChange: (p: number) => setPage(p),
            }}
          />
        </div>
      </Card>
    </div>
  );
};

export default PerformanceManagement;
