import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { MdAdd, MdMoreVert, MdPeople, MdTrendingUp, MdSchedule, MdCheckCircle, MdContentCopy } from 'react-icons/md'
import toast from 'react-hot-toast'
import jobApi from '../api/jobApi'
import StatusBadge from '../components/ui/StatusBadge'
import Pagination from '../components/ui/Pagination'
import ConfirmDialog from '../components/ui/ConfirmDialog'

export default function HomePage() {
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const isAdmin = user?.roles?.includes('ROLE_ADMIN') || user?.roles?.includes('ROLE_SUPER_ADMIN')
  const [jobs, setJobs] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [openDropdownId, setOpenDropdownId] = useState(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [jobToDelete, setJobToDelete] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const size = 6

  useEffect(() => {
    fetchJobs(page)
  }, [page])

  useEffect(() => {
    const handleClickOutside = () => setOpenDropdownId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const fetchJobs = async (p) => {
    try {
      const res = await jobApi.getJobs({ page: p, size, sortBy: 'createdAt', sortDir: 'desc' })
      setJobs(res.data.content)
      setTotalPages(res.data.totalPages)
      setTotalElements(res.data.totalElements)
    } catch (err) {
      console.error(err)
    }
  }

  const handlePageChange = (newPage) => {
    setPage(newPage)
  }

  const handleCloneJob = async (e, jobId) => {
    e.stopPropagation()
    e.preventDefault()
    try {
      await jobApi.cloneJob(jobId)
      toast.success('Nhân bản biểu mẫu thành công!')
      fetchJobs(page)
    } catch (error) {
      toast.error('Lỗi khi nhân bản công việc')
      console.error(error)
    }
  }

  const toggleDropdown = (e, id) => {
    e.stopPropagation()
    if (openDropdownId === id) setOpenDropdownId(null)
    else setOpenDropdownId(id)
  }

  const handleSoftDeleteClick = (e, jobId) => {
    e.stopPropagation()
    setOpenDropdownId(null)
    if (!isAdmin) {
      toast.error('Chỉ tài khoản Quản trị viên mới có quyền xóa!')
      return
    }
    setJobToDelete(jobId)
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!jobToDelete) return
    setIsDeleting(true)
    try {
      await jobApi.deleteJob(jobToDelete)
      toast.success('Đã chuyển công việc vào thùng rác')
      if (jobs.length === 1 && page > 0) {
        setPage(page - 1)
      } else {
        fetchJobs(page)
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
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black tracking-tight mb-1 text-slate-900 dark:text-white">Ví trí công việc</h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Quản lý và đánh giá ứng viên cho các vị trí đang tuyển.</p>
        </div>

        <div className="flex gap-3">
          <Link
            to="/jobs/create"
            className="flex items-center gap-2 px-5 py-2.5 bg-[#137fec] text-white rounded-xl text-sm font-bold shadow-md shadow-blue-500/20 hover:bg-blue-600 hover:shadow-lg hover:shadow-blue-500/30 hover:-translate-y-0.5 transition-all"
          >
            <MdAdd size={20} />
            Thêm công việc
          </Link>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {jobs.map((job) => (
          <div
            key={job.jobId}
            onClick={() => navigate(`/jobs/${job.jobId}`)}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 hover:shadow-xl hover:border-[#137fec]/30 transition-all cursor-pointer group flex flex-col h-full relative"
          >
            <div className="flex justify-between items-start mb-4">
              <StatusBadge status={job.status} />
              <div className="flex gap-1 relative" onClick={(e) => e.stopPropagation()}>
                <button 
                  title="Nhân bản công việc"
                  onClick={(e) => handleCloneJob(e, job.jobId)}
                  className="text-slate-400 hover:text-[#137fec] p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <MdContentCopy size={20} />
                </button>
                <div className="relative">
                  <button 
                    onClick={(e) => toggleDropdown(e, job.jobId)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                    <MdMoreVert size={20} />
                  </button>
                  {openDropdownId === job.jobId && (
                    <div className="absolute right-0 top-full mt-1 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 py-1 z-10">
                      <button
                        onClick={(e) => handleSoftDeleteClick(e, job.jobId)}
                        className="w-full px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 font-medium transition-colors"
                      >
                        Xóa
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1 group-hover:text-[#137fec] transition-colors line-clamp-2">
              {job.title}
            </h3>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-6">
              {job.department}
            </p>

            <div className="mt-auto grid grid-cols-2 gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                  <MdPeople size={16} /> Tổng số CV
                </p>
                <p className="text-xl font-black text-slate-900 dark:text-white">{job.candidatesCount || 0}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                  <MdCheckCircle size={16} /> Chỉ tiêu
                </p>
                <p className="text-xl font-black text-[#137fec]">
                  {job.shortlistedCount || 0} / <span className="text-slate-500">{job.targetQuota || 1}</span>
                </p>
              </div>
            </div>
            
            <div className="pt-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <MdSchedule size={16} />
                Tạo ngày: {new Date(job.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 0 && (
        <div className="mt-8 bg-white dark:bg-slate-900 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm">
          <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
        </div>
      )}

      {/* Dialog Dropdown Xác nhận */}
      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => !isDeleting && setDeleteDialogOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Xóa mềm Chuyên ngành"
        message="Chuyên ngành này sẽ được chuyển vào thùng rác. Ứng viên thuộc chuyên ngành cũng sẽ bị ẩn đi."
        confirmText="Xóa mềm ngay"
        cancelText="Hủy"
        type="warning"
        isLoading={isDeleting}
      />
    </div>
  )
}
