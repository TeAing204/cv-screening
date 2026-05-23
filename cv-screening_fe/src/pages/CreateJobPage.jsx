import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { MdArrowBack, MdWork, MdBusiness, MdDescription, MdPsychology, MdAdd, MdClose } from 'react-icons/md'
import toast from 'react-hot-toast'
import jobApi from '../api/jobApi'

// Removed TagInput Component

export default function CreateJobPage() {
  const navigate = useNavigate()
  const { register, handleSubmit, watch, formState: { errors } } = useForm()
  const [loading, setLoading] = useState(false)

  // Criteria state
  const [weights, setWeights] = useState({ skills: 50, experience: 30, education: 20 })

  // Skills parsing function
  const parseSkillsFromText = (text) => {
    if (!text) return [];
    return text
      .split('\n')
      .map(line => line.replace(/^[-*•]\s*/, '').trim())
      .filter(line => line.length > 0);
  };

  const rawRequiredSkills = watch('requiredSkillsText') || '';
  const rawNiceToHaveSkills = watch('niceToHaveSkillsText') || '';
  
  const requiredSkills = parseSkillsFromText(rawRequiredSkills);
  const niceToHaveSkills = parseSkillsFromText(rawNiceToHaveSkills);

  // Đảm bảo tổng = 100 khi thay đổi 1 weight
  const handleWeightChange = (field, value) => {
    const val = Math.max(0, Math.min(100, Number(value)))
    const others = ['skills', 'experience', 'education'].filter(k => k !== field)
    const remaining = 100 - val
    const otherTotal = others.reduce((s, k) => s + weights[k], 0)
    const newWeights = { ...weights, [field]: val }
    if (otherTotal > 0) {
      others.forEach(k => {
        newWeights[k] = Math.round((weights[k] / otherTotal) * remaining)
      })
    } else {
      others.forEach((k, i) => {
        newWeights[k] = i === 0 ? remaining : 0
      })
    }
    // Correct rounding error
    const total = Object.values(newWeights).reduce((a, b) => a + b, 0)
    if (total !== 100) newWeights[others[0]] += (100 - total)
    setWeights(newWeights)
  }

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const criteriaJson = JSON.stringify({
        requiredSkills,
        niceToHaveSkills,
        minYearsExperience: parseFloat(data.minYearsExperience) || 0,
        preferredEducation: data.preferredEducation || 'None',
        jobField: data.jobField || data.title,
        weights: {
          skills: weights.skills / 100,
          experience: weights.experience / 100,
          education: weights.education / 100,
        }
      })

      const payload = {
        title: data.title,
        department: data.department,
        jobDescription: data.jobDescription,
        topN: parseInt(data.topN) || 10,
        targetQuota: parseInt(data.targetQuota) || 1,
        criteriaJson,
      }

      const res = await jobApi.createJob(payload)
      toast.success('Tạo vị trí tuyển dụng thành công!')
      navigate(`/jobs/${res.data.jobId}`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Tạo vị trí tuyển dụng thất bại')
    } finally {
      setLoading(false)
    }
  }

  const weightTotal = Object.values(weights).reduce((a, b) => a + b, 0)

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="mb-8">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-[#137fec] mb-4 hover:underline font-semibold text-sm">
          <MdArrowBack /> Quay lại danh sách
        </button>
        <h1 className="text-3xl font-black tracking-tight mb-2 text-slate-900 dark:text-white">Tạo vị trí tuyển dụng mới</h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium">Thiết lập pipeline mới và cấu hình tiêu chí sàng lọc ứng viên.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Left: Main Form */}
        <div className="flex-1 min-w-0">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

            {/* Core Info */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-8 shadow-sm">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="bg-[#137fec]/10 p-2 rounded-lg text-[#137fec]"><MdWork size={22} /></div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Thông tin cơ bản</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Tên vị trí <span className="text-red-500">*</span></label>
                  <input {...register('title', { required: 'Vui lòng nhập tên vị trí' })}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#137fec] outline-none transition-all dark:text-white"
                    placeholder="VD: Backend Developer" />
                  {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Phòng ban</label>
                  <div className="relative">
                    <MdBusiness className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <select {...register('department')} className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#137fec] outline-none appearance-none font-medium dark:text-white">
                      <option>Engineering</option>
                      <option>Design</option>
                      <option>Marketing</option>
                      <option>Sales</option>
                      <option>HR</option>
                      <option>Finance</option>
                      <option>Operations</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Chỉ tiêu tuyển dụng</label>
                  <input type="number" min="1" defaultValue={1} {...register('targetQuota')}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#137fec] outline-none dark:text-white" />
                </div>
              </div>
            </div>

            {/* Job Description */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-8 shadow-sm">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="bg-[#137fec]/10 p-2 rounded-lg text-[#137fec]"><MdDescription size={22} /></div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Mô tả công việc</h2>
              </div>
              <textarea {...register('jobDescription', { required: 'Vui lòng nhập mô tả công việc' })}
                rows={7}
                className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#137fec] outline-none resize-none dark:text-white"
                placeholder="Dán toàn bộ mô tả công việc vào đây..." />
              {errors.jobDescription && <p className="text-red-500 text-xs mt-1">{errors.jobDescription.message}</p>}
            </div>

            {/* AI Criteria Builder */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-8 shadow-sm">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="bg-purple-500/10 p-2 rounded-lg text-purple-500"><MdPsychology size={22} /></div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Tiêu chí sàng lọc</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Các tiêu chí này quyết định cách hệ thống đánh giá và phân loại CV</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Lĩnh vực / Chuyên ngành</label>
                    <input {...register('jobField')}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#137fec] outline-none dark:text-white"
                      placeholder="VD: Backend Developer, UX Designer" />
                    <p className="text-xs text-slate-400 mt-1">Lĩnh vực, ngành nghề chính</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Số năm kinh nghiệm tối thiểu</label>
                    <input type="number" min="0" step="0.5" defaultValue={0} {...register('minYearsExperience')}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#137fec] outline-none dark:text-white" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                    Kỹ năng bắt buộc <span className="text-red-500">*</span>
                    <span className="ml-2 text-slate-400 normal-case font-normal">Mỗi dòng 1 yêu cầu. Có thể copy-paste trực tiếp từ JD.</span>
                  </label>
                  <textarea {...register('requiredSkillsText', { required: 'Vui lòng nhập ít nhất một kỹ năng bắt buộc' })}
                    rows={5}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#137fec] outline-none resize-y dark:text-white"
                    placeholder="VD:&#10;- Có kinh nghiệm 2 năm Java&#10;- Sử dụng thành thạo Spring Boot&#10;- Biết làm việc với MySQL..." />
                    {errors.requiredSkillsText && <p className="text-red-500 text-xs mt-1">{errors.requiredSkillsText.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                    Kỹ năng cộng thêm
                    <span className="ml-2 text-slate-400 normal-case font-normal">Bonus điểm, không bắt buộc (mỗi dòng 1 yêu cầu)</span>
                  </label>
                  <textarea {...register('niceToHaveSkillsText')}
                    rows={4}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#137fec] outline-none resize-y dark:text-white"
                    placeholder="VD:&#10;- Có kiến thức về Docker&#10;- Đã từng làm việc với Redis, Kafka..." />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Trình độ học vấn tối thiểu</label>
                  <select {...register('preferredEducation')} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#137fec] outline-none dark:text-white appearance-none">
                    <option value="None">Không yêu cầu</option>
                    <option value="Diploma">Cao đẳng</option>
                    <option value="Bachelor">Đại học</option>
                    <option value="Master">Thạc sĩ</option>
                    <option value="PhD">Tiến sĩ</option>
                  </select>
                </div>

                {/* Scoring Weights */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-3">
                    Trọng số chấm điểm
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
                              value={weights[key]}
                              onChange={e => handleWeightChange(key, e.target.value)}
                              className="w-16 text-center px-2 py-1 text-sm font-bold border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 dark:text-white"
                            />
                            <span className="text-sm text-slate-500">%</span>
                          </div>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                          <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${weights[key]}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-4 pb-8">
              <button type="button" onClick={() => navigate(-1)} className="px-6 py-3 font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
                Hủy
              </button>
              <button type="submit" disabled={loading || weightTotal !== 100}
                className="px-8 py-3 bg-[#137fec] text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 hover:bg-blue-600 hover:-translate-y-0.5 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                {loading ? 'Đang tạo...' : <><MdAdd size={20} /> Khởi tạo Pipeline</>}
              </button>
            </div>
          </form>
        </div>

        {/* Right Sidebar - Preview */}
        <div className="lg:w-[320px] shrink-0">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-2xl p-6 shadow-sm sticky top-24">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-purple-50 dark:bg-purple-500/20 p-2 rounded-lg"><MdPsychology size={22} className="text-purple-500 dark:text-purple-400" /></div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Xem trước tiêu chí</h2>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <p className="text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider mb-2">Kỹ năng bắt buộc ({requiredSkills.length})</p>
                {requiredSkills.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    {requiredSkills.map((s, i) => (
                      <div key={i} className="px-2.5 py-1.5 bg-primary/10 border border-primary/20 text-primary dark:text-blue-300 text-xs rounded-lg flex items-start gap-2">
                        <span className="text-primary font-bold mt-0.5">•</span>
                        <span className="flex-1 leading-relaxed">{s}</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-slate-400 dark:text-slate-600 italic">Chưa có kỹ năng nào</p>}
              </div>

              {niceToHaveSkills.length > 0 && (
                <div>
                  <p className="text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider mb-2">Kỹ năng cộng thêm ({niceToHaveSkills.length})</p>
                  <div className="flex flex-col gap-1.5">
                    {niceToHaveSkills.map((s, i) => (
                      <div key={i} className="px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs rounded-lg flex items-start gap-2">
                        <span className="text-emerald-500 font-bold mt-0.5">+</span>
                        <span className="flex-1 leading-relaxed">{s}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                <p className="text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider mb-3">Trọng số điểm</p>
                {[
                  { label: 'Kỹ năng', val: weights.skills, color: 'bg-primary' },
                  { label: 'Kinh nghiệm', val: weights.experience, color: 'bg-purple-500' },
                  { label: 'Học vấn', val: weights.education, color: 'bg-emerald-500' },
                ].map(({ label, val, color }) => (
                  <div key={label} className="flex items-center gap-2 mb-2">
                    <div className={`w-2 h-2 rounded-full ${color}`} />
                    <span className="text-slate-600 dark:text-slate-300 flex-1">{label}</span>
                    <span className="font-bold text-slate-900 dark:text-white">{val}%</span>
                  </div>
                ))}
              </div>

              <div className="bg-slate-50 dark:bg-white/5 rounded-xl p-3 border border-slate-200 dark:border-white/10">
                <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
                  Hệ thống sẽ dựa vào những cấu hình này để tính điểm đánh giá mức độ phù hợp của CV.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}