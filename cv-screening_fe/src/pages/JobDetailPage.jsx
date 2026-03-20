import React, { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { MdArrowBack, MdCloudUpload, MdGroup, MdPsychology, MdEdit, MdMoreVert, MdLocationOn, MdCheckCircle, MdAutorenew, MdBolt, MdCheck, MdContentCopy } from 'react-icons/md'
import jobApi from '../api/jobApi'
import StatusBadge from '../components/ui/StatusBadge'
import toast from 'react-hot-toast'

export default function JobDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [isEditingQuota, setIsEditingQuota] = useState(false)
  const [newQuota, setNewQuota] = useState('')
  const [isEditingDescription, setIsEditingDescription] = useState(false)
  const [editDescription, setEditDescription] = useState('')

  const fetchJob = async () => {
    try {
      const res = await jobApi.getJobById(id)
      setJob(res.data)
      setEditDescription(res.data.jobDescription || '')
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchJob()
  }, [id])

  const handleToggleStatus = async () => {
    try {
      setIsUpdatingStatus(true)
      const newStatus = job.status === 'OPEN' ? 'CLOSED' : 'OPEN'
      await jobApi.updateJobStatus(id, newStatus)
      toast.success(`Trạng thái công việc đổi thành ${newStatus}`)
      fetchJob()
    } catch (error) {
      console.error(error)
      if (error.response?.status === 403) {
        toast.error('Bạn không đủ quyền để thay đổi trạng thái công việc')
      } else {
        toast.error('Lỗi khi đổi trạng thái')
      }
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const handleUpdateQuota = async () => {
    if (!newQuota || isNaN(newQuota) || Number(newQuota) <= 0) {
      toast.error('Vui lòng nhập số chỉ tiêu hợp lệ lớn hơn 0');
      return;
    }
    try {
      setIsEditingQuota(false)
      await jobApi.updateJobQuota(id, Number(newQuota))
      toast.success('Cập nhật chỉ tiêu thành công')
      setNewQuota('')
      fetchJob()
    } catch (error) {
      console.error(error)
      toast.error('Lỗi cập nhật chỉ tiêu')
    }
  }

  const handleUpdateDescription = async () => {
    try {
      await jobApi.updateJob(id, {
        ...job,
        jobDescription: editDescription
      })
      toast.success('Đã cập nhật mô tả công việc')
      setIsEditingDescription(false)
      fetchJob()
    } catch (error) {
      console.error(error)
      toast.error('Lỗi cập nhật mô tả')
    }
  }

  const handleCloneJob = async () => {
    try {
      const res = await jobApi.cloneJob(id)
      toast.success('Sao chép vị trí công việc thành công!')
      // Navigate to the newly cloned job
      navigate(`/jobs/${res.data.jobId}`)
    } catch (error) {
      console.error(error)
      toast.error('Lỗi sao chép vị trí công việc')
    }
  }

  if (loading) return <div className="p-8 text-center text-slate-500">Đang tải...</div>
  if (!job) return <div className="p-8 text-center text-red-500">Không tìm thấy vị trí công việc</div>

  // Calculate progress
  const shortlistedCount = job.shortlistedCount || 0;
  const targetQuota = job.targetQuota || 1;
  // ProgressBar visually capped at 100, but text shows actual ratio
  const progressPercent = Math.min(Math.round((shortlistedCount / targetQuota) * 100), 100);

  return (
    <div className="p-8 max-w-7xl mx-auto w-full">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-base gap-4 mb-8">
        <div>
          <button onClick={() => navigate('/')} className="flex items-center gap-2 text-[#137fec] mb-2 hover:underline text-sm font-semibold">
            <MdArrowBack /> Quay lại Danh sách
          </button>
          <div className="flex items-center gap-4 mb-2">
            <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">{job.title}</h1>
            <StatusBadge status={job.status} />
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5"><MdLocationOn size={16} /> {job.department}</span>
            <span className="flex items-center gap-1.5"><MdGroup size={16} /> {job.candidatesCount || 0} Tổng Ứng viên</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 md:gap-3 mt-4 md:mt-0">
          <Link
            to={`/jobs/${id}/upload`}
            className="flex items-center gap-2 px-6 py-2.5 bg-[#137fec] text-white rounded-xl text-sm font-bold shadow-md shadow-blue-500/20 hover:bg-blue-600 hover:-translate-y-0.5 transition-all"
          >
            <MdCloudUpload size={20} /> Tải lên CV
          </Link>
          <Link
            to={`/jobs/${id}/results`}
            className="flex items-center gap-2 px-6 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
          >
            <MdGroup size={20} /> Kết quả Gợi ý
          </Link>
          <button 
            onClick={handleCloneJob}
            className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
          >
            <MdContentCopy size={20} /> Nhân bản Công việc
          </button>
          <button className="p-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
            <MdMoreVert size={20} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {/* Top Candidates (mẫu 1 placeholder) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <MdGroup className="text-[#137fec]" size={24} /> Danh sách Ứng viên
              </h2>
              <Link to={`/jobs/${id}/results`} className="text-sm font-bold text-[#137fec] hover:underline">Xem tất cả</Link>
            </div>
            {job.candidatesCount === 0 ? (
              <div className="p-12 text-center flex flex-col items-center">
                <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 text-[#137fec] rounded-full flex items-center justify-center mb-4">
                  <MdGroup size={32} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Chưa có ứng viên</h3>
                <p className="text-slate-500 max-w-sm mx-auto mb-6">Tải lên CV để bắt đầu quá trình phân tích.</p>
                <Link to={`/jobs/${id}/upload`} className="px-6 py-2 border-2 border-[#137fec] text-[#137fec] font-bold rounded-lg hover:bg-[#137fec]/5 transition-colors">
                  Tải lên đợt đầu
                </Link>
              </div>
            ) : (
              <div className="p-6 text-center text-slate-500">
                {/* Bạn có thể fetch top 5 candidates và render bảng vào đây tương tự ResultsPage */}
                Đã có ứng viên. Đi tới <Link to={`/jobs/${id}/results`} className="text-[#137fec] hover:underline">Kết quả Gợi ý</Link> để xem.
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Mô tả Công việc</h2>
              {!isEditingDescription ? (
                <button 
                  onClick={() => setIsEditingDescription(true)} 
                  className="text-slate-400 hover:text-[#137fec] p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <MdEdit size={20} />
                </button>
              ) : (
                <div className="flex gap-2">
                  <button 
                    onClick={() => setIsEditingDescription(false)} 
                    className="px-3 py-1.5 text-sm font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                  >
                    Hủy
                  </button>
                  <button 
                    onClick={handleUpdateDescription} 
                    className="px-3 py-1.5 text-sm font-bold bg-[#137fec] text-white rounded-lg hover:bg-blue-600"
                  >
                    Lưu thay đổi
                  </button>
                </div>
              )}
            </div>
            {isEditingDescription ? (
              <textarea
                className="w-full h-64 p-4 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#137fec] outline-none text-slate-900 dark:text-white"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Nhập mô tả công việc và yêu cầu..."
              />
            ) : (
              <div className="prose dark:prose-invert max-w-none text-slate-600 dark:text-slate-400 text-sm whitespace-pre-wrap">
                {job.jobDescription || 'Không có mô tả.'}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Stats Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-2xl p-6 shadow-sm sticky top-24">
            <h3 className="uppercase text-xs font-bold tracking-widest text-slate-400 mb-6 flex items-center justify-between">
              Tiến độ Tuyển dụng
              {job.status === 'OPEN' ? (
                <button 
                  onClick={handleToggleStatus} disabled={isUpdatingStatus}
                  className="flexitems-center gap-1 text-[10px] bg-red-50 dark:bg-red-900/20 text-red-600 px-4 py-2 rounded-md hover:bg-red-100 transition-colors"
                >ĐÓNG</button>
              ) : (
                <button 
                  onClick={handleToggleStatus} disabled={isUpdatingStatus}
                  className="flexitems-center gap-1 text-[10px] bg-green-50 dark:bg-green-900/20 text-green-600 px-4 py-2 rounded-md hover:bg-green-100 transition-colors"
                >MỞ</button>
              )}
            </h3>
            
            <div className="space-y-6">
              <div className="border p-4 rounded-xl border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                <div className="flex justify-between items-center mb-2">
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Chỉ tiêu</p>
                  {!isEditingQuota ? (
                    <button onClick={() => { setIsEditingQuota(true); setNewQuota(targetQuota.toString()); }} className="text-[#137fec] text-xs font-bold hover:underline">Cập nhật</button>
                  ) : (
                    <button onClick={() => setIsEditingQuota(false)} className="text-slate-400 text-xs hover:underline">Hủy</button>
                  )}
                </div>

                {isEditingQuota ? (
                  <div className="flex items-center gap-2 mt-2">
                    <input 
                      autoFocus
                      type="number" min="1" 
                      className="w-full flex-1 px-3 py-1.5 text-sm rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 outline-none focus:border-[#137fec]"
                      value={newQuota} onChange={e => setNewQuota(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleUpdateQuota()}
                    />
                    <button onClick={handleUpdateQuota} className="bg-[#137fec] text-white p-1.5 rounded hover:bg-blue-600">
                      <MdCheck size={18} />
                    </button>
                  </div>
                ) : (
                  <div className="text-3xl font-black mb-4">
                    <span className="text-[#137fec]">{shortlistedCount}</span>
                    <span className="text-slate-400 text-lg font-medium mx-1">/</span>
                    <span className="text-slate-700 dark:text-slate-200">{targetQuota}</span>
                    <span className="text-xs text-slate-500 font-medium ml-2 uppercase leading-tight line-clamp-2">
                      Đã chọn<br/>(Chỉ tiêu)
                    </span>
                  </div>
                )}
                
                {!isEditingQuota && (
                  <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5 mb-1">
                    <div className="bg-[#137fec] h-2.5 rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
                  </div>
                )}
                <p className="text-xs text-slate-500 mt-2 font-medium">
                  {shortlistedCount >= targetQuota 
                    ? `Tốt! Đã chọn đủ số lượng ứng viên theo chỉ tiêu.` 
                    : `${Math.round((shortlistedCount / targetQuota) * 100)}% chỉ tiêu đã được chọn.`}
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 mb-1">Tổng CV Tải lên</p>
                <div className="text-xl font-black text-slate-900 dark:text-white">{job.candidatesCount || 0}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
