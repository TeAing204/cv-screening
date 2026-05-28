import React, { useState, useEffect } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import {
  MdPerson, MdDescription, MdPlaylistAdd, MdCloudUpload,
  MdCheckCircle, MdChevronRight, MdArrowBack
} from 'react-icons/md'
import publicJobApi from '../api/publicJobApi'

export default function PublicApplyJobPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)

  // Form states
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    linkedin: '',
    salary: '',
    startDate: '',
    coverLetter: '',
  })
  const [resumeFile, setResumeFile] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  useEffect(() => {
    publicJobApi.getPublicJobDetail(id)
      .then(res => setJob(res.data))
      .catch(() => setJob(null))
      .finally(() => setLoading(false))
  }, [id])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setResumeFile(e.target.files[0])
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!resumeFile) {
      alert('Vui lòng đính kèm CV/Resume')
      return
    }

    setIsSubmitting(true)
    try {
      const data = new FormData()
      data.append('file', resumeFile)
      // Thêm các thông tin phụ nếu cần thiết API có hỗ trợ
      data.append('fullName', formData.fullName)
      data.append('email', formData.email)
      data.append('phone', formData.phone)
      if (formData.linkedin) data.append('linkedin', formData.linkedin)
      if (formData.coverLetter) data.append('coverLetter', formData.coverLetter)

      await publicJobApi.applyJob(id, data)
      setIsSuccess(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      console.error('Error applying:', error)
      alert('Có lỗi xảy ra khi ứng tuyển. Vui lòng thử lại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf8ff] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-700" />
      </div>
    )
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-[#faf8ff] flex flex-col items-center justify-center gap-4">
        <div className="text-6xl">🔍</div>
        <h2 className="text-2xl font-bold text-slate-900">Không tìm thấy vị trí này</h2>
        <Link to="/careers" className="text-indigo-700 font-semibold hover:underline">← Quay lại danh sách</Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#faf8ff] text-slate-900 font-['Inter',sans-serif]">
      {/* ── Navbar ── */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-xl shadow-sm">
        <div className="flex justify-between items-center w-full px-6 py-4 max-w-screen-2xl mx-auto">
          <Link to="/careers" className="text-2xl font-black tracking-tighter text-indigo-900 font-['Manrope',sans-serif]">
            RecruitAI Careers
          </Link>
          <div className="hidden md:flex items-center gap-8">
            <Link to="/careers" className="text-sm font-semibold text-slate-500 hover:text-indigo-600 transition-colors">Khám phá</Link>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-slate-500 font-semibold text-sm px-4 py-2 hover:bg-slate-100 rounded-lg transition-all">
              Đăng nhập
            </Link>
          </div>
        </div>
      </nav>

      <main className="pt-24 pb-20 px-6 max-w-4xl mx-auto">
        {/* Success State */}
        {isSuccess && (
          <div className="mb-12 p-8 rounded-xl bg-indigo-50 border border-indigo-100 flex flex-col items-center text-center animate-fade-in-up">
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mb-6">
              <MdCheckCircle className="text-indigo-700" size={36} />
            </div>
            <h2 className="font-['Manrope',sans-serif] text-2xl font-bold text-slate-900 mb-2">Thành công! Cảm ơn bạn.</h2>
            <p className="text-slate-500 max-w-md mb-6">
              Hồ sơ của bạn cho vị trí <strong>{job.title}</strong> đã được gửi thành công. Chúng tôi sẽ xem xét và phản hồi qua email.
            </p>
            <Link
              to="/careers"
              className="bg-white text-indigo-700 border border-indigo-200 px-6 py-2.5 rounded-lg font-bold hover:bg-indigo-50 transition-colors"
            >
              Về trang danh sách
            </Link>
          </div>
        )}

        {!isSuccess && (
          <>
            {/* Header */}
            <div className="mb-12">
              <nav className="flex items-center gap-2 text-slate-400 text-sm font-bold uppercase tracking-widest mb-6">
                <Link to="/careers" className="hover:text-indigo-600 flex items-center gap-1 transition-colors">
                  <MdArrowBack size={14} /> Việc làm
                </Link>
                <MdChevronRight size={14} />
                <Link to={`/careers/${job.jobId}`} className="hover:text-indigo-600 transition-colors truncate max-w-[150px]">
                  {job.title}
                </Link>
                <MdChevronRight size={14} />
                <span className="text-slate-900">Ứng tuyển</span>
              </nav>

              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 mb-4 font-['Manrope',sans-serif]">
                {job.title}
              </h1>
              <div className="flex flex-wrap gap-3">
                <span className="bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase">
                  {job.employmentType || 'Full-Time'}
                </span>
                <span className="bg-slate-200 text-slate-700 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase">
                  {job.location || 'Remote'}
                </span>
              </div>
            </div>

            {/* Application Form */}
            <section className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-slate-100">
              <form onSubmit={handleSubmit} className="space-y-10">
                {/* Personal Information */}
                <div>
                  <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2 font-['Manrope',sans-serif]">
                    <MdPerson className="text-indigo-700" size={24} />
                    Thông tin cá nhân
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="flex flex-col gap-2">
                      <label htmlFor="fullName" className="text-xs font-bold uppercase tracking-widest text-slate-500 px-1">
                        Họ và tên <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="fullName"
                        name="fullName"
                        required
                        value={formData.fullName}
                        onChange={handleInputChange}
                        placeholder="Nguyễn Văn A"
                        className="bg-slate-50 border-none rounded-lg py-3 px-4 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-200 transition-all outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label htmlFor="email" className="text-xs font-bold uppercase tracking-widest text-slate-500 px-1">
                        Email <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="nguyenvana@example.com"
                        className="bg-slate-50 border-none rounded-lg py-3 px-4 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-200 transition-all outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label htmlFor="phone" className="text-xs font-bold uppercase tracking-widest text-slate-500 px-1">
                        Số điện thoại <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        required
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="0901234567"
                        className="bg-slate-50 border-none rounded-lg py-3 px-4 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-200 transition-all outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label htmlFor="linkedin" className="text-xs font-bold uppercase tracking-widest text-slate-500 px-1">
                        LinkedIn URL <span className="text-[10px] normal-case tracking-normal opacity-60">(Tuỳ chọn)</span>
                      </label>
                      <input
                        type="url"
                        id="linkedin"
                        name="linkedin"
                        value={formData.linkedin}
                        onChange={handleInputChange}
                        placeholder="linkedin.com/in/nguyenvana"
                        className="bg-slate-50 border-none rounded-lg py-3 px-4 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-200 transition-all outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* CV Upload */}
                <div>
                  <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2 font-['Manrope',sans-serif]">
                    <MdDescription className="text-indigo-700" size={24} />
                    CV / Resume <span className="text-red-500 text-sm">*</span>
                  </h3>
                  <label className={`group relative flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-12 transition-all cursor-pointer ${
                    resumeFile ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'
                  }`}>
                    <input
                      type="file"
                      id="resume"
                      name="resume"
                      required
                      accept=".pdf,.doc,.docx"
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <div className="flex flex-col items-center pointer-events-none">
                      <MdCloudUpload className={`text-4xl mb-4 ${resumeFile ? 'text-indigo-600' : 'text-slate-400'}`} />
                      <p className="font-bold text-slate-900 text-lg font-['Manrope',sans-serif]">
                        {resumeFile ? 'Đã chọn file' : 'Tải lên hồ sơ của bạn'}
                      </p>
                      <p className={`text-sm mt-1 font-medium ${resumeFile ? 'text-indigo-700' : 'text-slate-500'}`}>
                        {resumeFile ? resumeFile.name : 'Nhấp hoặc kéo thả file vào đây'}
                      </p>
                      {!resumeFile && (
                        <p className="text-slate-400 text-xs mt-4">Hỗ trợ PDF, DOCX (Tối đa 10MB)</p>
                      )}
                    </div>
                  </label>
                </div>

                {/* Additional Details */}
                <div>
                  <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2 font-['Manrope',sans-serif]">
                    <MdPlaylistAdd className="text-indigo-700" size={24} />
                    Thông tin bổ sung
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                    <div className="flex flex-col gap-2">
                      <label htmlFor="salary" className="text-xs font-bold uppercase tracking-widest text-slate-500 px-1">
                        Mức lương mong muốn <span className="text-[10px] normal-case tracking-normal opacity-60">(Tuỳ chọn)</span>
                      </label>
                      <input
                        type="text"
                        id="salary"
                        name="salary"
                        value={formData.salary}
                        onChange={handleInputChange}
                        placeholder="VD: 20,000,000 VNĐ"
                        className="bg-slate-50 border-none rounded-lg py-3 px-4 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-200 transition-all outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label htmlFor="startDate" className="text-xs font-bold uppercase tracking-widest text-slate-500 px-1">
                        Ngày có thể bắt đầu <span className="text-[10px] normal-case tracking-normal opacity-60">(Tuỳ chọn)</span>
                      </label>
                      <input
                        type="date"
                        id="startDate"
                        name="startDate"
                        value={formData.startDate}
                        onChange={handleInputChange}
                        className="bg-slate-50 border-none rounded-lg py-3 px-4 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-200 transition-all outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label htmlFor="coverLetter" className="text-xs font-bold uppercase tracking-widest text-slate-500 px-1">
                      Thư xin việc <span className="text-[10px] normal-case tracking-normal opacity-60">(Tuỳ chọn)</span>
                    </label>
                    <textarea
                      id="coverLetter"
                      name="coverLetter"
                      value={formData.coverLetter}
                      onChange={handleInputChange}
                      placeholder="Chia sẻ lý do bạn phù hợp với vị trí này..."
                      rows="5"
                      className="bg-slate-50 border-none rounded-lg py-3 px-4 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-200 transition-all outline-none resize-none"
                    />
                  </div>
                </div>

                {/* Submit */}
                <div className="pt-6 border-t border-slate-100 flex flex-col items-center md:items-start">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full md:w-auto bg-gradient-to-br from-indigo-700 to-indigo-600 text-white px-12 py-4 rounded-xl font-bold text-lg shadow-lg hover:opacity-95 hover:scale-[1.01] active:scale-95 transition-all font-['Manrope',sans-serif] disabled:opacity-70 disabled:pointer-events-none"
                  >
                    {isSubmitting ? 'Đang gửi...' : 'Gửi Hồ Sơ Ứng Tuyển'}
                  </button>
                  <p className="text-center md:text-left text-xs text-slate-500 mt-4 px-1 max-w-md">
                    Bằng việc bấm "Gửi Hồ Sơ Ứng Tuyển", bạn đồng ý với Điều khoản Dịch vụ và Chính sách Quyền riêng tư của chúng tôi.
                  </p>
                </div>
              </form>
            </section>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full bg-slate-100 mt-auto">
        <div className="flex flex-col md:flex-row justify-between items-center w-full px-8 py-12 max-w-screen-2xl mx-auto gap-8">
          <div className="flex flex-col gap-2 items-center md:items-start">
            <span className="text-lg font-bold text-slate-900 font-['Manrope',sans-serif]">RecruitAI Careers</span>
            <p className="text-xs tracking-wide uppercase font-medium text-slate-500">© {new Date().getFullYear()} RecruitAI. Nền tảng tuyển dụng thông minh.</p>
          </div>
          <nav className="flex flex-wrap justify-center gap-6 text-xs tracking-wide uppercase font-medium">
            {['Điều khoản', 'Quyền riêng tư', 'Hỗ trợ'].map(item => (
              <a key={item} href="#" className="text-slate-500 hover:text-indigo-700 transition-colors">{item}</a>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  )
}
