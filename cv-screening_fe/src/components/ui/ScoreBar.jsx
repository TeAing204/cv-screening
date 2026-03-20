import React from 'react'

export default function ScoreBar({ score }) {
  let colorClass = 'bg-emerald-500'
  let textClass = 'text-emerald-600 dark:text-emerald-400'
  let matchLevel = 'High Match'
  let labelClass = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'

  if (score < 45) {
    colorClass = 'bg-red-500'
    textClass = 'text-red-600 dark:text-red-400'
    matchLevel = 'Low Match'
    labelClass = 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
  } else if (score < 75) {
    colorClass = 'bg-amber-500'
    textClass = 'text-amber-600 dark:text-amber-400'
    matchLevel = 'Mid Match'
    labelClass = 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 w-16 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
          <div className={`h-full ${colorClass}`} style={{ width: `${score}%` }}></div>
        </div>
        <span className={`text-sm font-bold ${textClass}`}>{score}%</span>
      </div>
      <div>
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${labelClass}`}>
          {matchLevel}
        </span>
      </div>
    </div>
  )
}
