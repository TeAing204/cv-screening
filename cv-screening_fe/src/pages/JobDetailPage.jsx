import React, { useEffect, useState, useMemo } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { MdArrowBack, MdCloudUpload, MdGroup, MdPsychology, MdEdit, MdMoreVert, MdLocationOn, MdCheckCircle, MdAutorenew, MdBolt, MdCheck, MdContentCopy, MdClose, MdSchool, MdWork, MdStar, MdTune, MdFileDownload } from 'react-icons/md'
import jobApi from '../api/jobApi'
import StatusBadge from '../components/ui/StatusBadge'
import ExportDialog from '../components/ui/ExportDialog'
import toast from 'react-hot-toast'

const EDUCATION_LABELS = {
  'None': 'Không yêu cầu',
  'Diploma': 'Cao đẳng',
  'Bachelor': 'Đại học',
  'Master': 'Thạc sĩ',
  'PhD': 'Tiến sĩ',
}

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
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false)

  // Criteria editing state
  const [isEditingCriteria, setIsEditingCriteria] = useState(false)
  const [editCriteria, setEditCriteria] = useState({
    requiredSkills: [],
    niceToHaveSkills: [],
    minYearsExperience: 0,
    preferredEducation: 'None',
    jobField: '',
    weights: { skills: 50, experience: 30, education: 20 },
  })
  const [editRequiredSkillsText, setEditRequiredSkillsText] = useState('')
  const [editNiceToHaveSkillsText, setEditNiceToHaveSkillsText] = useState('')

  // Parse criteriaJson from job
  const criteria = useMemo(() => {
    if (!job?.criteriaJson) return null
    try {
      const parsed = JSON.parse(job.criteriaJson)
      return {
        requiredSkills: parsed.requiredSkills || [],
        niceToHaveSkills: parsed.niceToHaveSkills || [],
        minYearsExperience: parsed.minYearsExperience || 0,
        preferredEducation: parsed.preferredEducation || 'None',
        jobField: parsed.jobField || '',
        weights: {
          skills: Math.round((parsed.weights?.skills || 0) * 100),
          experience: Math.round((parsed.weights?.experience || 0) * 100),
          education: Math.round((parsed.weights?.education || 0) * 100),
        },
      }
    } catch {
      return null
    }
  }, [job?.criteriaJson])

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

  // Start editing criteria
  const startEditingCriteria = () => {
    if (criteria) {
      setEditCriteria({ ...criteria })
      setEditRequiredSkillsText((criteria.requiredSkills || []).join('\n'))
      setEditNiceToHaveSkillsText((criteria.niceToHaveSkills || []).join('\n'))
    } else {
      setEditCriteria({
        requiredSkills: [],
        niceToHaveSkills: [],
        minYearsExperience: 0,
        preferredEducation: 'None',
        jobField: '',
        weights: { skills: 50, experience: 30, education: 20 },
      })
      setEditRequiredSkillsText('')
      setEditNiceToHaveSkillsText('')
    }
    setIsEditingCriteria(true)
  }

  // Weight change handler - ensure total = 100
  const handleWeightChange = (field, value) => {
    const val = Math.max(0, Math.min(100, Number(value)))
    const others = ['skills', 'experience', 'education'].filter(k => k !== field)
    const remaining = 100 - val
    const otherTotal = others.reduce((s, k) => s + editCriteria.weights[k], 0)
    const newWeights = { ...editCriteria.weights, [field]: val }
    if (otherTotal > 0) {
      others.forEach(k => {
        newWeights[k] = Math.round((editCriteria.weights[k] / otherTotal) * remaining)
      })
    } else {
      others.forEach((k, i) => {
        newWeights[k] = i === 0 ? remaining : 0
      })
    }
    const total = Object.values(newWeights).reduce((a, b) => a + b, 0)
    if (total !== 100) newWeights[others[0]] += (100 - total)
    setEditCriteria(prev => ({ ...prev, weights: newWeights }))
  }

  // Parse skills from text
  const parseSkillsFromText = (text) => {
    if (!text) return []
    return text.split('\n').map(line => line.replace(/^[-*•]\s*/, '').trim()).filter(line => line.length > 0)
  }

  // Save criteria
  const handleUpdateCriteria = async () => {
    const requiredSkills = parseSkillsFromText(editRequiredSkillsText)
    const niceToHaveSkills = parseSkillsFromText(editNiceToHaveSkillsText)

    const criteriaJson = JSON.stringify({
      requiredSkills,
      niceToHaveSkills,
      minYearsExperience: parseFloat(editCriteria.minYearsExperience) || 0,
      preferredEducation: editCriteria.preferredEducation || 'None',
      jobField: editCriteria.jobField || job.title,
      weights: {
        skills: editCriteria.weights.skills / 100,
        experience: editCriteria.weights.experience / 100,
        education: editCriteria.weights.education / 100,
      }
    })

    try {
      await jobApi.updateJob(id, { ...job, criteriaJson })
      toast.success('Đã cập nhật yêu cầu tuyển dụng')
      setIsEditingCriteria(false)
      fetchJob()
    } catch (error) {
      console.error(error)
      toast.error('Lỗi cập nhật yêu cầu')
    }
  }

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
  const progressPercent = Math.min(Math.round((shortlistedCount / targetQuota) * 100), 100);
  const weightTotal = editCriteria.weights.skills + editCriteria.weights.experience + editCriteria.weights.education;

  return (
    <div className="p-8 max-w-7xl mx-auto w-full">
      {/* Page Header */}
      <div className="flex flex-col gap-6 mb-8">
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

        <div className="flex flex-wrap items-center gap-2 md:gap-3 w-full">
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
            onClick={() => setIsExportDialogOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
          >
            <MdFileDownload size={20} /> Xuất báo cáo
          </button>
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
          {/* Top Candidates */}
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
                Đã có ứng viên. Đi tới <Link to={`/jobs/${id}/results`} className="text-[#137fec] hover:underline">Kết quả Gợi ý</Link> để xem.
              </div>
            )}
          </div>

          {/* Mô tả Công việc */}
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

          {/* === YÊU CẦU TUYỂN DỤNG & TRỌNG SỐ AI === */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <MdPsychology className="text-purple-500" size={24} /> Yêu cầu Tuyển dụng & Trọng số AI
              </h2>
              {!isEditingCriteria ? (
                <button 
                  onClick={startEditingCriteria}
                  className="text-slate-400 hover:text-purple-500 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <MdEdit size={20} />
                </button>
              ) : (
                <div className="flex gap-2">
                  <button 
                    onClick={() => setIsEditingCriteria(false)} 
                    className="px-3 py-1.5 text-sm font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                  >
                    Hủy
                  </button>
                  <button 
                    onClick={handleUpdateCriteria} 
                    className="px-3 py-1.5 text-sm font-bold bg-purple-500 text-white rounded-lg hover:bg-purple-600"
                  >
                    Lưu thay đổi
                  </button>
                </div>
              )}
            </div>

            {/* Content */}
            <div className="p-6 md:p-8">
              {isEditingCriteria ? (
                /* ========= EDIT MODE ========= */
                <div className="space-y-6">
                  {/* Row: Job Field + Min Experience */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Lĩnh vực / Chuyên ngành</label>
                      <input
                        type="text"
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none dark:text-white text-sm"
                        value={editCriteria.jobField}
                        onChange={e => setEditCriteria(prev => ({ ...prev, jobField: e.target.value }))}
                        placeholder="VD: Backend Developer, UX Designer"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Số năm kinh nghiệm tối thiểu</label>
                      <input
                        type="number" min="0" step="0.5"
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none dark:text-white text-sm"
                        value={editCriteria.minYearsExperience}
                        onChange={e => setEditCriteria(prev => ({ ...prev, minYearsExperience: e.target.value }))}
                      />
                    </div>
                  </div>

                  {/* Education */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Trình độ học vấn tối thiểu</label>
                    <select
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none dark:text-white text-sm appearance-none"
                      value={editCriteria.preferredEducation}
                      onChange={e => setEditCriteria(prev => ({ ...prev, preferredEducation: e.target.value }))}
                    >
                      <option value="None">Không yêu cầu</option>
                      <option value="Diploma">Cao đẳng</option>
                      <option value="Bachelor">Đại học</option>
                      <option value="Master">Thạc sĩ</option>
                      <option value="PhD">Tiến sĩ</option>
                    </select>
                  </div>

                  {/* Required Skills */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                      Kỹ năng bắt buộc <span className="text-red-500">*</span>
                      <span className="ml-2 text-slate-400 normal-case font-normal">Mỗi dòng 1 yêu cầu</span>
                    </label>
                    <textarea
                      rows={5}
                      className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none resize-y dark:text-white text-sm"
                      value={editRequiredSkillsText}
                      onChange={e => setEditRequiredSkillsText(e.target.value)}
                      placeholder="VD:&#10;- Có kinh nghiệm 2 năm Java&#10;- Sử dụng thành thạo Spring Boot&#10;- Biết làm việc với MySQL..."
                    />
                  </div>

                  {/* Nice-to-Have Skills */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                      Kỹ năng ưu tiên
                      <span className="ml-2 text-slate-400 normal-case font-normal">Bonus điểm, không bắt buộc (mỗi dòng 1 yêu cầu)</span>
                    </label>
                    <textarea
                      rows={4}
                      className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none resize-y dark:text-white text-sm"
                      value={editNiceToHaveSkillsText}
                      onChange={e => setEditNiceToHaveSkillsText(e.target.value)}
                      placeholder="VD:&#10;- Có kiến thức về Docker&#10;- Đã từng làm việc với Redis, Kafka..."
                    />
                  </div>

                  {/* Scoring Weights */}
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-6">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4">
                      Trọng số Đánh giá
                      <span className={`ml-2 text-xs font-bold ${weightTotal === 100 ? 'text-emerald-500' : 'text-red-500'}`}>
                        (Tổng: {weightTotal}% {weightTotal !== 100 && '≠ 100!'})
                      </span>
                    </label>
                    <div className="space-y-4">
                      {[
                        { key: 'skills', label: 'Kỹ năng', color: 'bg-[#137fec]' },
                        { key: 'experience', label: 'Kinh nghiệm', color: 'bg-purple-500' },
                        { key: 'education', label: 'Học vấn', color: 'bg-emerald-500' },
                      ].map(({ key, label, color }) => (
                        <div key={key}>
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{label}</span>
                            <div className="flex items-center gap-2">
                              <input
                                type="number" min="0" max="100"
                                value={editCriteria.weights[key]}
                                onChange={e => handleWeightChange(key, e.target.value)}
                                className="w-16 text-center px-2 py-1 text-sm font-bold border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 dark:text-white"
                              />
                              <span className="text-sm text-slate-500">%</span>
                            </div>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                            <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${editCriteria.weights[key]}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : criteria ? (
                /* ========= VIEW MODE ========= */
                <div className="space-y-6">
                  {/* Info Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2 mb-2">
                        <MdWork className="text-[#137fec]" size={16} />
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Lĩnh vực</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{criteria.jobField || 'Chưa xác định'}</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2 mb-2">
                        <MdStar className="text-amber-500" size={16} />
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Kinh nghiệm</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{criteria.minYearsExperience > 0 ? `≥ ${criteria.minYearsExperience} năm` : 'Không yêu cầu'}</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2 mb-2">
                        <MdSchool className="text-emerald-500" size={16} />
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Học vấn</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{EDUCATION_LABELS[criteria.preferredEducation] || criteria.preferredEducation}</p>
                    </div>
                  </div>

                  {/* Required Skills */}
                  {criteria.requiredSkills.length > 0 && (
                    <div>
                      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#137fec]"></span>
                        Kỹ năng bắt buộc ({criteria.requiredSkills.length})
                      </h3>
                      <div className="flex flex-col gap-2">
                        {criteria.requiredSkills.map((skill, i) => (
                          <div key={i} className="flex items-start gap-2.5 px-3 py-2 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/20 rounded-lg">
                            <MdCheckCircle className="text-[#137fec] mt-0.5 shrink-0" size={16} />
                            <span className="text-sm text-slate-700 dark:text-slate-300">{skill}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Nice-to-Have Skills */}
                  {criteria.niceToHaveSkills.length > 0 && (
                    <div>
                      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        Kỹ năng ưu tiên ({criteria.niceToHaveSkills.length})
                      </h3>
                      <div className="flex flex-col gap-2">
                        {criteria.niceToHaveSkills.map((skill, i) => (
                          <div key={i} className="flex items-start gap-2.5 px-3 py-2 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/20 rounded-lg">
                            <MdStar className="text-emerald-500 mt-0.5 shrink-0" size={16} />
                            <span className="text-sm text-slate-700 dark:text-slate-300">{skill}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* AI Scoring Weights */}
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-6">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <MdTune className="text-purple-500" size={16} />
                      Trọng số Đánh giá AI
                    </h3>
                    <div className="space-y-3">
                      {[
                        { label: 'Kỹ năng', value: criteria.weights.skills, color: 'bg-[#137fec]', textColor: 'text-[#137fec]' },
                        { label: 'Kinh nghiệm', value: criteria.weights.experience, color: 'bg-purple-500', textColor: 'text-purple-500' },
                        { label: 'Học vấn', value: criteria.weights.education, color: 'bg-emerald-500', textColor: 'text-emerald-500' },
                      ].map(({ label, value, color, textColor }) => (
                        <div key={label}>
                          <div className="flex justify-between items-center mb-1.5">
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{label}</span>
                            <span className={`text-sm font-bold ${textColor}`}>{value}%</span>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5">
                            <div className={`${color} h-2.5 rounded-full transition-all duration-500`} style={{ width: `${value}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* ========= NO CRITERIA ========= */
                <div className="py-8 text-center flex flex-col items-center">
                  <div className="w-14 h-14 bg-purple-50 dark:bg-purple-900/20 text-purple-500 rounded-full flex items-center justify-center mb-4">
                    <MdPsychology size={28} />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">Chưa có tiêu chí đánh giá</h3>
                  <p className="text-slate-500 text-sm max-w-sm mx-auto mb-5">Thiết lập yêu cầu tuyển dụng và trọng số để hệ thống AI đánh giá CV chính xác hơn.</p>
                  <button
                    onClick={startEditingCriteria}
                    className="px-5 py-2 border-2 border-purple-500 text-purple-500 font-bold rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors text-sm"
                  >
                    Thiết lập ngay
                  </button>
                </div>
              )}
            </div>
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

      {/* Export Dialog */}
      <ExportDialog
        isOpen={isExportDialogOpen}
        onClose={() => setIsExportDialogOpen(false)}
        jobId={id}
        jobTitle={job?.title}
      />
    </div>
  )
}
