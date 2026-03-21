import React from 'react'

const STATUS_LABELS = {
  OPEN: 'Đang mở',
  ACTIVE: 'Hoạt động',
  PASSED: 'Đạt',
  CLOSED: 'Đã đóng',
  FAILED: 'Loại',
  REJECTED: 'Từ chối',
  PENDING: 'Chờ xử lý',
  TO_REVIEW: 'Chờ xem xét',
}

export default function StatusBadge({ status }) {
  let colorClass = ''
  const label = STATUS_LABELS[status] || status

  switch (status) {
    case 'OPEN':
    case 'ACTIVE':
    case 'PASSED':
      colorClass = 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
      break
    case 'CLOSED':
    case 'FAILED':
    case 'REJECTED':
      colorClass = 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 border-red-200 dark:border-red-800'
      break
    case 'PENDING':
    case 'TO_REVIEW':
      colorClass = 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
      break
    default:
      colorClass = 'bg-gray-100 text-gray-800 border-gray-200'
  }

  return (
    <div className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold w-max border ${colorClass}`}>
      <span className={`h-2 w-2 rounded-full ${status === 'PASSED' || status === 'OPEN' ? 'bg-emerald-500' : status === 'FAILED' || status === 'REJECTED' || status === 'CLOSED' ? 'bg-red-500' : 'bg-[#137fec]'}`}></span>
      {label}
    </div>
  )
}
