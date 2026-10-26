import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { MdArrowBack, MdRestore, MdDeleteForever, MdAutoAwesome } from 'react-icons/md'
import toast from 'react-hot-toast'
import jobApi from '../api/jobApi'
import Pagination from '../components/ui/Pagination'
import ConfirmDialog from '../components/ui/ConfirmDialog'

export default function TrashPage() {
  const { user } = useSelector((state) => state.auth)
  const isAdmin = user?.roles?.includes('ROLE_ADMIN') || user?.roles?.includes('ROLE_SUPER_ADMIN')
  const [jobs, setJobs] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [jobToDelete, setJobToDelete] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const size = 10

  useEffect(() => {
    fetchTrashJobs(page)
  }, [page])

  const fetchTrashJobs = async (p) => {
    try {
      const res = await jobApi.getTrashJobs({ page: p, size, sortBy: 'deletedAt', sortDir: 'desc' })
      setJobs(res.data.content)
      setTotalPages(res.data.totalPages)
      setTotalElements(res.data.totalElements)
    } catch (err) {
      console.error(err)
    }
  }

  const handleRestore = async (id) => {
    if (!isAdmin) {
      toast.error('Chỉ tài khoản Quản trị viên mới có quyền khôi phục!')
      return
    }
    try {
      await jobApi.restoreJob(id)
      toast.success('Khôi phục công việc thành công!')
      fetchTrashJobs(page) // reload current page
    } catch (err) {
      if (err.response?.status === 403) {
        toast.error('Bạn không có quyền khôi phục. Chỉ Admin mới có quyền thực hiện!')
      } else {
        toast.error(err.response?.data?.message || 'Lỗi khi khôi phục')
      }
    }
  }

  const handleHardDeleteClick = (id) => {
    if (!isAdmin) {
      toast.error('Chỉ tài khoản Quản trị viên (Admin) mới có quyền xóa vĩnh viễn công việc!')
      return
    }
    setJobToDelete(id)
    setDeleteDialogOpen(true)
  }

  const handleConfirmHardDelete = async () => {
    if (!jobToDelete) return
    setIsDeleting(true)
    try {
      await jobApi.hardDeleteJob(jobToDelete)
      toast.success('Đã xóa vĩnh viễn công việc')
      if (jobs.length === 1 && page > 0) {
        setPage(page - 1)
      } else {
        fetchTrashJobs(page)
      }
    } catch (err) {
      if (err.response?.status === 403) {
        toast.error('Bạn không có quyền xóa công việc. Chỉ Admin mới có quyền thực hiện!')
      } else {
        toast.error(err.response?.data?.message || 'Lỗi khi xóa công việc')
      }
    } finally {
      setIsDeleting(false)
      setDeleteDialogOpen(false)
      setJobToDelete(null)
    }
  }

  return (
    <div className="p-8 max-w-7xl mx-auto w-full">

      <div className="mb-6">
        <Link to="/" className="inline-flex items-center text-sm font-medium text-[#137fec] hover:underline gap-1">
          <MdArrowBack size={18} /> Quay lại Danh sách Đang mở
        </Link>
      </div>

      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">Thùng rác Công việc</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">Quản lý và khôi phục các công việc đã xóa mềm.</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Tiêu đề Công việc</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Phòng ban</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-center">Trạng thái</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center text-slate-500">Thùng rác trống.</td>
                </tr>
              ) : (
                jobs.map(job => (
                  <tr key={job.jobId} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{job.title}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {job.department}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-xs font-bold text-red-500 bg-red-50 dark:bg-red-900/20 px-2.5 py-1 rounded-lg">Đã xóa</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => handleRestore(job.jobId)}
                          className="flex items-center gap-1.5 bg-[#137fec] hover:bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm font-bold transition-all shadow-md shadow-blue-500/20 hover:shadow-lg hover:-translate-y-0.5"
                        >
                          <MdRestore size={18} /> Khôi phục
                        </button>
                        <button 
                          onClick={() => handleHardDeleteClick(job.jobId)}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors" title="Xóa vĩnh viễn">
                          <MdDeleteForever size={22} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 0 && <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />}
      </div>

      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => !isDeleting && setDeleteDialogOpen(false)}
        onConfirm={handleConfirmHardDelete}
        title="Xóa vĩnh viễn Công việc"
        message="Hành động này không thể hoàn tác. Bạn có chắc chắn muốn xóa công việc này và toàn bộ dữ liệu ứng viên liên quan?"
        confirmText="Xoá vĩnh viễn"
        cancelText="Hủy"
        type="danger"
        isLoading={isDeleting}
      />
    </div>
  )
}
