import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ReactPaginate from "react-paginate";

type TProps = {
    onChange: (page: number) => void;
    total: number;
    itemsPerPage: number;
    /** Current page (1-based). When the caller does not pass it, the component keeps track itself. */
    page?: number;
    nextLabel?: string;
    previousLabel?: string;
    className?: string;
    placement?: "left" | "right";
};

export default function Pagination({
    onChange,
    total,
    itemsPerPage,
    page,
    nextLabel,
    previousLabel,
    className,
    placement = "right",
}: TProps) {
    const pageCount = itemsPerPage > 0 ? Math.ceil(total / itemsPerPage) : 0;

    // Most screens never passed `page`, so the control was pinned to page 1: the highlight never
    // moved and "next" could only ever reach page 2. Without `page`, remember the page here.
    const [ownPage, setOwnPage] = useState(1);
    const current = page ?? ownPage;

    // A new search or filter changes the result count and starts again at page 1. The count drops to
    // 0 while a page is loading; that is not a new search, so only a change between two real counts counts.
    const lastTotal = useRef(total);
    useEffect(() => {
        if (!total) return;
        if (page === undefined && lastTotal.current && lastTotal.current !== total) setOwnPage(1);
        lastTotal.current = total;
    }, [page, total]);

    if (total > 0 && itemsPerPage > 0) {
        return (
            <div className={`flex ${placement === "right" && "justify-end"}`}>
                <ReactPaginate
                    className={cn(
                        `flex items-center gap-4 mt-10 px-5 py-3`,
                        className
                    )}
                    breakLabel="..."
                    nextLabel={
                        nextLabel ?? <ChevronRight className="text-gray-500" />
                    }
                    previousLabel={
                        previousLabel ?? (
                            <ChevronLeft className="text-gray-500" />
                        )
                    }
                    onPageChange={({ selected }) => {
                        setOwnPage(selected + 1);
                        onChange(selected + 1);
                    }}
                    pageRangeDisplayed={5}
                    pageCount={pageCount}
                    forcePage={Math.min(Math.max(current, 1), Math.max(pageCount, 1)) - 1}
                    renderOnZeroPageCount={null}
                    pageClassName="font-bold text-center bg-gray-100 rounded-md text-gray-500 cursor-pointer transition-all duration-150 hover:bg-primary hover:text-white"
                    activeClassName="border-gray-500 rounded-md bg-primary text-white"
                    pageLinkClassName="inline-block px-2.5 py-1 w-full h-full"
                />
            </div>
        );
    }
    return null;
}
