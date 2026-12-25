"use client";

import { useMemo, useState } from "react";

export interface SlidePaginationState<T> {
  readonly currentPage: number;
  readonly totalPages: number;
  readonly totalItems: number;
  readonly startNumber: number;
  readonly endNumber: number;
  readonly pageItems: readonly T[];
  readonly setPage: (page: number) => void;
  readonly goPrev: () => void;
  readonly goNext: () => void;
}

export function useSlidePagination<T>(
  items: readonly T[],
  pageSize: number
): SlidePaginationState<T> {
  const safeSize = Math.max(1, pageSize);
  const [rawPage, setRawPage] = useState(1);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const currentPage = Math.min(Math.max(1, rawPage), totalPages);

  const pageItems = useMemo(() => {
    const startIdx = (currentPage - 1) * safeSize;
    return items.slice(startIdx, startIdx + safeSize);
  }, [items, currentPage, safeSize]);

  const startNumber = totalItems === 0 ? 0 : (currentPage - 1) * safeSize + 1;
  const endNumber = Math.min(totalItems, currentPage * safeSize);

  const setPage = (page: number) => {
    setRawPage(Math.min(Math.max(1, page), totalPages));
  };

  return {
    currentPage,
    totalPages,
    totalItems,
    startNumber,
    endNumber,
    pageItems,
    setPage,
    goPrev: () => setPage(currentPage - 1),
    goNext: () => setPage(currentPage + 1)
  };
}

interface AdminSlidePagerProps {
  readonly currentPage: number;
  readonly totalPages: number;
  readonly totalItems: number;
  readonly startNumber: number;
  readonly endNumber: number;
  readonly itemLabel?: string;
  readonly compact?: boolean;
  readonly onPageChange: (page: number) => void;
}

function buildPageNumbers(current: number, total: number): readonly (number | "ellipsis")[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push("ellipsis");
  for (let p = left; p <= right; p++) {
    pages.push(p);
  }
  if (right < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function AdminSlidePager({
  currentPage,
  totalPages,
  totalItems,
  startNumber,
  endNumber,
  itemLabel = "data",
  compact = false,
  onPageChange
}: AdminSlidePagerProps) {
  if (totalItems === 0) return null;

  const pageButtons = buildPageNumbers(currentPage, totalPages);

  return (
    <div
      className={`${
        compact ? "px-4 py-2" : "px-4 sm:px-5 py-2.5"
      } border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 print:hidden`}
    >
      <span className="tabular-nums">
        {totalPages > 1 ? (
          <>
            Slide <strong className="text-[#2D1216]">{currentPage}</strong>/{totalPages} •{" "}
          </>
        ) : null}
        {startNumber}–{endNumber} dari{" "}
        <strong className="text-[#2D1216]">{totalItems}</strong> {itemLabel}
      </span>

      {totalPages > 1 && (
        <div className="inline-flex items-center gap-1" role="navigation" aria-label={`Navigasi slide ${itemLabel}`}>
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            aria-label="Slide sebelumnya"
            className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:border-[#7F101D] hover:text-[#7F101D] disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:text-slate-700 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.1} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            {!compact && <span>Prev</span>}
          </button>

          {pageButtons.map((entry, idx) =>
            entry === "ellipsis" ? (
              <span key={`e-${idx}`} className="px-1 text-slate-400 select-none">
                …
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                aria-current={entry === currentPage ? "page" : undefined}
                onClick={() => onPageChange(entry)}
                className={`min-w-[26px] h-[26px] px-1.5 rounded-lg text-[11px] font-bold tabular-nums transition-colors ${
                  entry === currentPage
                    ? "bg-[#7F101D] text-white shadow-sm"
                    : "bg-white border border-slate-200 text-slate-600 hover:border-rose-200 hover:text-[#7F101D]"
                }`}
              >
                {entry}
              </button>
            )
          )}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            aria-label="Slide berikutnya"
            className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:border-[#7F101D] hover:text-[#7F101D] disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:text-slate-700 transition-colors"
          >
            {!compact && <span>Next</span>}
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.1} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
