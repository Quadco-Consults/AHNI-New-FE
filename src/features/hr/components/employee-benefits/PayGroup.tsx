/* eslint-disable no-unused-vars */
import { ColumnDef } from "@tanstack/react-table";
import FormButton from "@/components/FormButton";
import AddSquareIcon from "@/components/icons/AddSquareIcon";
import DataTable from "@/components/Table/DataTable";
import React, { useState } from "react";

import FilterIcon2 from "assets/svgs/FilterIcon2";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

import SearchBar from "@/components/SearchBar";
import { Checkbox } from "@/components/ui/checkbox";

import PayGroupModal from "./components/PayGroupModal";
import BulkUploadPayGroupModal from "./components/BulkUploadPayGroupModal";
import { useGetPayGroups } from "@/features/hr/controllers/payGroupController";
import useDebounce from "@/utils/useDebounce";
import { Icon } from "@iconify/react";

const PAGE_SIZE = 20;

const PayGroup: React.FC = () => {
  const [page, setPage] = useState(1);
  const { data: payGroupsData, isLoading: isLoadingPayGroups, refetch } =
    useGetPayGroups(true, { page, size: PAGE_SIZE });
  const [isModalOpen, setModalOpen] = useState(false);
  const [isBulkUploadModalOpen, setBulkUploadModalOpen] = useState(false);

  const columns: ColumnDef<any>[] = [
    {
      id: "select",
      size: 50,
      // header: ({ table }) => {
      //   return (
      //     <Checkbox
      //       checked={table?.getIsAllPageRowsSelected()}
      //       onCheckedChange={(value) => {
      //         table?.toggleAllPageRowsSelected(!!value);
      //       }}
      //     />
      //   );
      // },
      cell: ({ row }) => {
        return (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => {
              row.toggleSelected(!!value);
            }}
          />
        );
      },
    },
    {
      header: "Position",
      accessorKey: "position?.name",
      cell: ({ row }) => <p>{row?.original?.position?.name}</p>,

      size: 200,
    },
    {
      header: "Grade",
      accessorKey: "grade.name",
      size: 200,
    },

    {
      header: "Level",
      accessorKey: "level.name",
      size: 200,
    },
    {
      header: "Status",
      accessorKey: "Status",
      size: 200,
      cell: ({ row }) => (
        <p>{row?.original?.is_active ? "Active" : "In Active"}</p>
      ),
    },
  ];

  return (
    <div className='flex flex-col justify-center items-center gap-y-[1rem]'>
      <div className='w-full flex justify-between items-center'>
        <div className='flex items-center justify-center'>
          <SearchBar onchange={() => ""} />

          <Button variant='ghost' className=''>
            <FilterIcon2 />
          </Button>
        </div>
        <div className='flex items-center gap-2'>
          <Button
            onClick={() => setBulkUploadModalOpen(true)}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Icon icon='ph:upload-duotone' fontSize={20} />
            <p>Bulk Upload</p>
          </Button>
          <FormButton onClick={() => setModalOpen(true)}>
            <AddSquareIcon />
            <p>Add New</p>
          </FormButton>
        </div>
      </div>
      <div className='w-full'>
        <DataTable
          columns={columns}
          data={(payGroupsData as any)?.data?.results || []} // ✅ Ensure data is always an array
          isLoading={isLoadingPayGroups}
          pagination={{
            total: (payGroupsData as any)?.data?.pagination?.count ?? (payGroupsData as any)?.data?.results?.length ?? 0,
            pageSize: PAGE_SIZE,
            page,
            onChange: (p: number) => setPage(p),
          }}
        />
        <PayGroupModal
          isOpen={isModalOpen}
          onCancel={() => setModalOpen(false)}
          onOk={() => {
            refetch();
            setModalOpen(false);
          }}
        />
        <BulkUploadPayGroupModal
          isOpen={isBulkUploadModalOpen}
          onCancel={() => setBulkUploadModalOpen(false)}
          onSuccess={() => {
            refetch();
          }}
        />
      </div>
    </div>
  );
};

export default PayGroup;
