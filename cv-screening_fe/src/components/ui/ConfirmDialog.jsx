import React from 'react'
import { createPortal } from 'react-dom'
import { MdWarning, MdClose } from 'react-icons/md'

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Xác nhận',
  message = 'Bạn có chắc chắn muốn thực hiện hành động này?',
  confirmText = 'Đồng ý',
  cancelText = 'Hủy',
  type = 'danger', // 'danger' | 'warning' | 'info'
  isLoading = false
}) {
  if (!isOpen) return null

  const getIcon = () => {
    switch (type) {
      case 'danger':
        return <div className="p-3 bg-red-100 dark:bg-red-500/20 text-red-600 rounded-full"><MdWarning size={24} /></div>
      case 'warning':
        return <div className="p-3 bg-amber-100 dark:bg-amber-500/20 text-amber-600 rounded-full"><MdWarning size={24} /></div>
      default:
        return <div className="p-3 bg-blue-100 dark:bg-blue-500/20 text-[#137fec] rounded-full"><MdWarning size={24} /></div>
    }
  }

  const getConfirmButtonStyles = () => {
    switch (type) {
      case 'danger':
        return 'bg-red-600 hover:bg-red-700 text-white shadow-red-500/20'
      case 'warning':
        return 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/20'
      default:
        return 'bg-[#137fec] hover:bg-blue-600 text-white shadow-blue-500/20'
    }
  }

  const dialogContent = (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={!isLoading ? onClose : undefined}
      />
      
      {/* Dialog Content */}
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <button 
          onClick={onClose}
          disabled={isLoading}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
        >
          <MdClose size={24} />
        </button>

        <div className="p-6">
          <div className="flex flex-col items-center text-center">
            {getIcon()}
            <h3 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">{title}</h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {message}
            </p>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 flex gap-3 justify-end items-center border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 text-sm font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 min-w-[100px] disabled:opacity-70 disabled:cursor-not-allowed ${getConfirmButtonStyles()}`}
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>
  )

  return createPortal(dialogContent, document.body)
}
