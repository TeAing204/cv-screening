import React from 'react'
import { MdChevronLeft, MdChevronRight } from 'react-icons/md'

export default function Pagination({ page, totalPages, totalElements, onPageChange }) {
  // page từ backend thường là 0-indexed, nhưng UI hiển thị 1-indexed.
  // Ở component này giả sử `page` truyền vào là 0-indexed.
  
  const currentPage = page + 1
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)

  return (
    <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
      <span className="text-sm text-slate-500 dark:text-slate-400">
        Total <span className="font-bold text-slate-900 dark:text-white">{totalElements}</span> items
      </span>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 0}
          className="p-1 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-900 text-slate-400 hover:text-slate-600 disabled:opacity-50"
        >
          <MdChevronLeft size={20} />
        </button>

        {pages.map((p) => (
          <button
            key={p}
            onClick={() => onPageChange(p - 1)}
            className={`px-3 py-1 text-sm font-medium border rounded ${
              currentPage === p
                ? 'border-[#137fec] bg-[#137fec]/10 text-[#137fec]'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {p}
          </button>
        ))}

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages - 1 || totalPages === 0}
          className="p-1 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-900 text-slate-400 hover:text-slate-600 disabled:opacity-50"
        >
          <MdChevronRight size={20} />
        </button>
      </div>
    </div>
  )
}
