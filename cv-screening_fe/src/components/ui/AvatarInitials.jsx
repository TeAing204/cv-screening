import React from 'react'

const colors = [
  'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-200',
  'bg-purple-100 text-purple-600 dark:bg-purple-900 dark:text-purple-200',
  'bg-amber-100 text-amber-600 dark:bg-amber-900 dark:text-amber-200',
  'bg-teal-100 text-teal-600 dark:bg-teal-900 dark:text-teal-200',
  'bg-rose-100 text-rose-600 dark:bg-rose-900 dark:text-rose-200',
]

export default function AvatarInitials({ name = 'Unknown' }) {
  // Lấy 2 chữ cái đầu
  const init = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()

  // Random màu dựa trên độ dài tên để giữ màu cố định cho cùng 1 tên
  const colorIndex = name.length % colors.length
  const colorClass = colors[colorIndex]

  return (
    <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ${colorClass}`}>
      {init}
    </div>
  )
}
