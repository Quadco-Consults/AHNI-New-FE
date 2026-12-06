import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  ColumnDef,
  flexRender,
  OnChangeFn,
  RowSelectionState,
} from "@tanstack/react-table";
import { LoadingSpinner } from "@/components/Loading";
import Pagination from "@/components/Pagination";

import {
  Table as ShadTable,
  TableBody,
  TableCell,
  TableFooter,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type TPagination = {
  total: number;
  pageSize: number;
  page: number;
  onChange: (page: number) => void;
};
interface TableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, any>[];
  onRowClick?: (row: any) => void;
  isLoading?: boolean;
  footer?: boolean;
  pagination?: TPagination;
  headClass?: string;
  /** Optional row selection (callers already pass these; they used to be ignored). */
  state?: { rowSelection?: RowSelectionState };
  onRowSelectionChange?: OnChangeFn<RowSelectionState>;
  enableRowSelection?: boolean;
}

export default function DataTable<TData>({
  data,
  columns,
  onRowClick,
  isLoading,
  footer = false,
  pagination,
  headClass,
  state,
  onRowSelectionChange,
  enableRowSelection,
}: TableProps<TData>) {
  const table = useReactTable<TData>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: pagination ? undefined : getPaginationRowModel(), // Only use internal pagination if no custom pagination
    // debugTable: true,
    defaultColumn: {
      // size: 150,
      // minSize: 100,
      // maxSize: 600,
      // cell: (info) => createElement(Typography, {}, info.getValue()),
    },
    ...(onRowSelectionChange ? {
      state: { rowSelection: state?.rowSelection ?? {} },
      onRowSelectionChange,
      enableRowSelection: enableRowSelection ?? true,
    } : {}),
    ...(pagination ? {
      manualPagination: true, // Tell table we're handling pagination externally
      pageCount: Math.ceil(pagination.total / pagination.pageSize),
    } : {}),
  });

  return (
    <div>
      <ShadTable>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableCell
                  key={header.id}
                  colSpan={header.colSpan}
                  className={`font-semibold text-black cursor-pointer dark:text-gray-300 text-center ${headClass}`}
                  style={{
                    minWidth: header.column.columnDef.size,
                    maxWidth: header.column.columnDef.size,
                  }}
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={columns.length} className='h-24'>
                <LoadingSpinner />
              </TableCell>
            </TableRow>
          ) : (
            <>
              {(() => {
                try {
                  if (!table || typeof table.getRowModel !== 'function') {
                    return (
                      <TableRow>
                        <TableCell colSpan={columns.length} className='h-24'>
                          <p className='text-center'>No Data</p>
                        </TableCell>
                      </TableRow>
                    );
                  }
                  const rowModel = table.getRowModel();
                  if (!rowModel || !rowModel.rows) {
                    return (
                      <TableRow>
                        <TableCell colSpan={columns.length} className='h-24'>
                          <p className='text-center'>No Data</p>
                        </TableCell>
                      </TableRow>
                    );
                  }
                  const rows = rowModel.rows;
                  return rows.length > 0 ? (
                    rows.map((row) => (
                  <TableRow
                    className={`text-gray-text text-sm dark:text-white ${onRowClick ? 'cursor-pointer' : ''}`}
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className='h-24'>
                    <p className='text-center'>No Data</p>
                  </TableCell>
                </TableRow>
              );
                } catch (error) {
                  console.error('DataTable render error:', error);
                  return (
                    <TableRow>
                      <TableCell colSpan={columns.length} className='h-24'>
                        <p className='text-center'>Error loading data</p>
                      </TableCell>
                    </TableRow>
                  );
                }
              })()}
            </>
          )}
        </TableBody>
        {footer && (
          <TableFooter>
            {table.getFooterGroups().map((footerGroup) => (
              <TableRow key={footerGroup.id}>
                {footerGroup.headers.map((footer) => (
                  <TableCell
                    key={footer.id}
                    colSpan={footer.colSpan}
                    className='font-semibold text-black cursor-pointer dark:text-gray-300'
                    style={{
                      minWidth: footer.column.columnDef.size,
                      maxWidth: footer.column.columnDef.size,
                    }}
                  >
                    {footer.isPlaceholder
                      ? null
                      : flexRender(
                          footer.column.columnDef.footer,
                          footer.getContext()
                        )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableFooter>
        )}
      </ShadTable>

      {!pagination && data.length > table.getState().pagination.pageSize && (
        <Pagination
          total={data.length}
          itemsPerPage={table.getState().pagination.pageSize}
          page={table.getState().pagination.pageIndex + 1}
          onChange={(p) => table.setPageIndex(p - 1)}
        />
      )}
      {pagination && (
        <Pagination
          total={pagination.total}
          itemsPerPage={pagination.pageSize}
          page={pagination.page}
          onChange={pagination.onChange}
        />
      )}
    </div>
  );
}

/*  <div className="flex items-center justify-end my-4 gap-x-4 ">
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => table.previousPage()}
                        disabled={!table.getCanPreviousPage()}
                    >
                        <ChevronLeft size={16} />
                    </Button>
                    <span>
                        Page {table.getState().pagination.pageIndex + 1} of{" "}
                        {table.getPageCount()}
                    </span>{" "}
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => table.nextPage()}
                        disabled={!table.getCanNextPage()}
                    >
                        <ChevronRight size={16} />
                    </Button>
                </div> */
