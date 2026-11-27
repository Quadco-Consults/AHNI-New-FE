"use client";

import DataTable from "@/components/Table/DataTable";
import { grantColumns } from "@/features/contracts-grants/components/table-columns/grant/grant";
import TableFilters from "@/components/Table/TableFilters";
import { useState } from "react";
import Card from "@/components/Card";
import { useDebounce } from "ahooks";
// import { useGetAllGrants } from "@/features/contracts-grants/controllers/grant/grant";
import { useGetAllProjects } from "@/features/projects/controllers/projectController";

export default function GrantHomePage() {
  const [page, setPage] = useState(1);

  const [searchQuery, setSearchQuery] = useState("");

  const debouncedSearchQuery = useDebounce(searchQuery, {
    wait: 500,
  });

  //   const { data, isFetching } = useGetAllGrants({
  //     page,
  //     size: 10,
  //     search: debouncedSearchQuery,
  //   });

  const { data: project, isFetching: fetchingProject } = useGetAllProjects(
    {
      page,
      size: 10,
      search: debouncedSearchQuery,
    }
  );

  // Show real data only (empty state when there are no results)
  const displayData = project?.data?.results ?? [];

  const displayPagination = {
    total: project?.data?.pagination?.count ?? 0,
    pageSize: project?.data?.pagination?.page_size ?? 10,
  };

  return (
    <section className='space-y-5'>
      <Card>
        <TableFilters onSearchChange={(e) => setSearchQuery(e.target.value)}>
          <DataTable
            //   @ts-ignore
            columns={grantColumns}
            data={displayData}
            isLoading={fetchingProject}
            pagination={{
              total: displayPagination.total,
              pageSize: displayPagination.pageSize,
              onChange: (page: number) => setPage(page),
            }}
          />
        </TableFilters>
      </Card>
    </section>
  );
}
