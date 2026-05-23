import React, { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { MdArrowBack, MdRestore, MdDeleteForever } from 'react-icons/md'
import candidateApi from '../api/candidateApi'
import jobApi from '../api/jobApi'
import AvatarInitials from '../components/ui/AvatarInitials'
import StatusBadge from '../components/ui/StatusBadge'
import Pagination from '../components/ui/Pagination'
import toast, { Toaster } from 'react-hot-toast'
import ConfirmDialog from '../components/ui/ConfirmDialog'

export default function CandidateTrashPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  
  const [job, setJob] = useState(null)
  const [candidates, setCandidates] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const size = 10
  
  const [selectedIds, setSelectedIds] = useState([])

  // State Dialog
  const [isRestoreDialogOpen, setIsRestoreDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    fetchJob()
  }, [id])

  useEffect(() => {
    fetchTrash()
  }, [id, page])

  const fetchJob = async () => {
    try {
      const res = await jobApi.getJobById(id)
      setJob(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  const fetchTrash = async () => {
    try {
      const res = await candidateApi.getTrashCandidates(id, { pageNumber: page, pageSize: size })
      setCandidates(res.data.content)
      setTotalPages(res.data.totalPages)
      setTotalElements(res.data.totalElements)
      setSelectedIds([]) // reset sau khi tải lại dữ liệu
    } catch (err) {
      console.error(err)
    }
  }

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(candidates.map(c => c.candidateId))
    } else {
      setSelectedIds([])
    }
  }

  const handleSelectOne = (candId) => {
    setSelectedIds(prev => 
      prev.includes(candId) ? prev.filter(item => item !== candId) : [...prev, candId]
    )
  }

  const handleRestoreClick = () => {
    if (selectedIds.length === 0) return
    setIsRestoreDialogOpen(true)
  }

  const handleDeleteClick = () => {
    if (selectedIds.length === 0) return
    setIsDeleteDialogOpen(true)
  }

  const handleConfirmRestore = async () => {
    setIsProcessing(true)
    try {
      await candidateApi.restoreBulk(selectedIds)
      toast.success(`${selectedIds.length} ứng viên đã được khôi phục`)
      fetchTrash()
    } catch (error) {
      console.error(error)
      toast.error('Có lỗi xảy ra khi khôi phục ứng viên')
    } finally {
      setIsProcessing(false)
      setIsRestoreDialogOpen(false)
    }
  }

  const handleConfirmHardDelete = async () => {
    setIsProcessing(true)
    try {
      await candidateApi.hardDeleteBulk(selectedIds)
      toast.success(`${selectedIds.length} ứng viên đã bị xóa vĩnh viễn`)
      fetchTrash()
    } catch (error) {
      console.error(error)
      toast.error('Có lỗi xảy ra khi xóa ứng viên')
    } finally {
      setIsProcessing(false)
      setIsDeleteDialogOpen(false)
    }
  }

  return (
    <div className="p-8 max-w-7xl mx-auto w-full">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
        <div>
          <Link 
            to={`/jobs/${id}/results`} 
            className="flex items-center gap-2 text-[#137fec] mb-1 hover:underline text-sm font-semibold"
          >
            <MdArrowBack /> Quay lại danh sách kết quả
          </Link>

          <h1 className="text-3xl font-black tracking-tight mb-2 text-slate-900 dark:text-white flex items-center gap-2">
            Thùng rác ứng viên
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
            <span className="font-medium text-[#137fec]">
              {job?.title}
            </span>

            <span>•</span>

            <span className="font-medium">
              {totalElements} ứng viên trong thùng rác
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 md:gap-3 mt-4 md:mt-0">
          <button 
            onClick={handleRestoreClick}
            disabled={selectedIds.length === 0}
            className={`flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-lg text-sm font-bold shadow-sm transition-all ${
              selectedIds.length === 0
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:bg-emerald-100'
            }`}
          >
            <MdRestore size={20} />
            Khôi phục ({selectedIds.length})
          </button>

          <button 
            onClick={handleDeleteClick}
            disabled={selectedIds.length === 0}
            className={`flex items-center gap-2 px-4 py-2 bg-rose-500 text-white rounded-lg text-sm font-bold shadow-md shadow-rose-500/20 transition-all ${
              selectedIds.length === 0
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:bg-rose-600'
            }`}
          >
            <MdDeleteForever size={20} />
            Xóa vĩnh viễn ({selectedIds.length})
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-10">
                  <input 
                    type="checkbox" 
                    onChange={handleSelectAll}
                    checked={
                      candidates.length > 0 &&
                      selectedIds.length === candidates.length
                    }
                    className="rounded border-slate-300 text-[#137fec] focus:ring-[#137fec]" 
                  />
                </th>

                <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Ứng viên
                </th>

                <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Trạng thái
                </th>

                <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">
                  Thời gian xóa
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {candidates.length === 0 ? (
                <tr>
                  <td 
                    colSpan="4" 
                    className="px-6 py-12 text-center text-slate-500 font-medium"
                  >
                    Thùng rác hiện đang trống.
                  </td>
                </tr>
              ) : (
                candidates.map((c) => (
                  <tr
                    key={c.candidateId}
                    className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group cursor-pointer ${
                      selectedIds.includes(c.candidateId)
                        ? 'bg-blue-50/50 dark:bg-blue-900/10'
                        : ''
                    }`}
                    onClick={() => handleSelectOne(c.candidateId)}
                  >
                    <td
                      className="px-6 py-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input 
                        type="checkbox" 
                        checked={selectedIds.includes(c.candidateId)}
                        onChange={() => handleSelectOne(c.candidateId)}
                        className="rounded border-slate-300 text-[#137fec] focus:ring-[#137fec]" 
                      />
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <AvatarInitials 
                          name={c.displayName || 'Chưa xác định'} 
                        />

                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#137fec] transition-colors">
                            {c.displayName}
                          </p>

                          <p className="text-[11px] text-slate-500">
                            {c.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <StatusBadge status={c.status} />
                    </td>

                    <td className="px-6 py-4 text-right text-sm text-slate-500 font-medium">
                      {c.deletedAt
                        ? new Date(c.deletedAt).toLocaleString()
                        : 'Không có dữ liệu'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={setPage}
      />

      {/* Dialog khôi phục */}
      <ConfirmDialog
        isOpen={isRestoreDialogOpen}
        onClose={() => !isProcessing && setIsRestoreDialogOpen(false)}
        onConfirm={handleConfirmRestore}
        title="Khôi phục ứng viên"
        message={`Bạn có chắc muốn khôi phục ${selectedIds.length} ứng viên đã chọn về danh sách kết quả không?`}
        confirmText="Xác nhận khôi phục"
        cancelText="Hủy"
        type="info"
        isLoading={isProcessing}
      />

      {/* Dialog xóa vĩnh viễn */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => !isProcessing && setIsDeleteDialogOpen(false)}
        onConfirm={handleConfirmHardDelete}
        title="Xóa vĩnh viễn ứng viên"
        message={`CẢNH BÁO: Bạn có chắc muốn xóa vĩnh viễn ${selectedIds.length} ứng viên này không? Hành động này sẽ không thể hoàn tác.`}
        confirmText="Xóa vĩnh viễn"
        cancelText="Hủy"
        type="danger"
        isLoading={isProcessing}
      />
    </div>
  )
}