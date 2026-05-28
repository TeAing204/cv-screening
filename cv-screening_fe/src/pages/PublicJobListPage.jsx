import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  MdSearch, MdCategory, MdSchedule, MdLocationOn, MdExpandMore,
  MdPayments, MdCode, MdCampaign, MdPalette, MdStorage,
  MdSupportAgent, MdSecurity, MdChevronLeft, MdChevronRight
} from 'react-icons/md'
import publicJobApi from '../api/publicJobApi'

// Design token colors matching the HTML
const DEPT_ICONS = {
  Engineering: <MdCode size={20} className="text-indigo-700" />,
  Marketing: <MdCampaign size={20} className="text-orange-600" />,
  Design: <MdPalette size={20} className="text-slate-600" />,
  Analytics: <MdStorage size={20} className="text-indigo-700" />,
  Operations: <MdSupportAgent size={20} className="text-slate-600" />,
  Infrastructure: <MdSecurity size={20} className="text-orange-600" />,
}

const TYPE_BADGE = {
  'Full-time': 'bg-indigo-100 text-indigo-700',
  'Part-time': 'bg-slate-100 text-slate-600',
  Contract: 'bg-orange-50 text-orange-700',
  Featured: 'bg-orange-100 text-orange-700',
}

function JobCard({ job, onView, onApply }) {
  const icon = DEPT_ICONS[job.department] || <MdCode size={20} className="text-indigo-700" />
  const badgeClass = TYPE_BADGE[job.employmentType] || 'bg-indigo-100 text-indigo-700'

  return (
    <div className="group bg-white p-8 rounded-[2rem] shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-300 hover:bg-gradient-to-br hover:from-white hover:to-indigo-50/60 flex flex-col h-full border border-slate-100">
      <div className="flex justify-between items-start mb-6">
        <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center">
          {icon}
        </div>
        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${badgeClass}`}>
          {job.employmentType || 'Full-time'}
        </span>
      </div>

      <h3 className="font-bold text-2xl text-slate-900 mb-2 leading-tight font-['Manrope',sans-serif]">
        {job.title}
      </h3>
      <p className="text-slate-500 font-medium text-sm mb-6 flex items-center gap-2">
        <span className="text-slate-400">🏢</span>
        {job.department || 'N/A'} • {job.location || 'Remote'}
      </p>

      <div className="mt-auto space-y-6">
        <div className="flex justify-between items-center text-sm">
          <span className="text-slate-500 flex items-center gap-1">
            <MdPayments size={14} />
            {job.salaryRange || 'Thoả thuận'}
          </span>
          <span className="text-slate-400 text-xs">
            {job.createdAt ? new Date(job.createdAt).toLocaleDateString('vi-VN') : ''}
          </span>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => onView(job.jobId)}
            className="flex-1 bg-indigo-50 text-indigo-700 py-3 rounded-xl font-bold text-sm hover:bg-indigo-100 transition-colors"
          >
            Xem Chi tiết
          </button>
          <button
            onClick={() => onApply(job.jobId)}
            className="flex-1 bg-gradient-to-br from-indigo-700 to-indigo-600 text-white py-3 rounded-xl font-bold text-sm shadow-md hover:brightness-110 transition-all"
          >
            Ứng tuyển
          </button>
        </div>
      </div>
    </div>
  )
}

export default function PublicJobListPage() {
  const navigate = useNavigate()
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const size = 6

  // SEO title
  React.useEffect(() => {
    document.title = 'Việc làm | RecruitAI Careers'
  }, [])

  useEffect(() => {
    fetchJobs()
  }, [page, department])

  const fetchJobs = async () => {
    setLoading(true)
    try {
      const res = await publicJobApi.getPublicJobs({ page, size, department, search })
      const data = res.data
      setJobs(data.content || [])
      setTotalPages(data.totalPages || 1)
      setTotalElements(data.totalElements || 0)
    } catch {
      setJobs([])
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setPage(0)
    fetchJobs()
  }

  return (
    <div className="min-h-screen bg-[#faf8ff] text-slate-900 font-['Inter',sans-serif]">
      {/* ── Navbar ── */}
      <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-xl shadow-sm">
        <div className="flex justify-between items-center w-full px-6 py-4 max-w-screen-2xl mx-auto">
          <div className="flex items-center gap-8">
            <Link to="/careers" className="text-2xl font-black tracking-tighter text-indigo-900 font-['Manrope',sans-serif]">
              RecruitAI Careers
            </Link>
            <nav className="hidden md:flex gap-6 items-center text-sm font-semibold">
              <span className="text-indigo-700 border-b-2 border-indigo-700 pb-1">Khám phá</span>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            {/* Search bar */}
            <form onSubmit={handleSearch} className="relative hidden lg:block">
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-10 pr-4 py-2 bg-slate-100 rounded-xl text-sm focus:ring-2 focus:ring-indigo-300 w-64 outline-none transition-all"
                placeholder="Tìm kiếm vị trí..."
              />
            </form>
            <Link
              to="/login"
              className="text-slate-500 hover:text-indigo-600 font-semibold text-sm px-4 py-2 rounded-lg hover:bg-slate-100 transition-all"
            >
              Đăng nhập
            </Link>
          </div>
        </div>
      </header>

      <main className="pt-28 pb-20 px-6 max-w-screen-2xl mx-auto">
        {/* ── Hero ── */}
        <section className="mb-12">
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900 mb-4 font-['Manrope',sans-serif]">
            Tìm cơ hội <span className="text-indigo-700 italic">tiếp theo.</span>
          </h1>
          <p className="text-slate-500 text-lg max-w-2xl leading-relaxed">
            Nền tảng tuyển dụng thông minh kết nối ứng viên tài năng với các doanh nghiệp hàng đầu. Nộp CV và để AI đánh giá giúp bạn nổi bật.
          </p>
        </section>

        {/* ── Filter Bar ── */}
        <section className="mb-12 sticky top-24 z-40">
          <div className="bg-indigo-50/80 backdrop-blur-sm p-2 rounded-2xl flex flex-wrap items-center gap-2 shadow-sm">
            {['Engineering', 'Design', 'Marketing', 'Analytics', 'Operations'].map(dept => (
              <button
                key={dept}
                onClick={() => { setDepartment(department === dept ? '' : dept); setPage(0) }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  department === dept
                    ? 'bg-indigo-700 text-white shadow-md'
                    : 'bg-white text-slate-600 hover:bg-indigo-100 border border-slate-200/60'
                }`}
              >
                {dept}
              </button>
            ))}
            {department && (
              <button
                onClick={() => { setDepartment(''); setPage(0) }}
                className="ml-auto text-indigo-700 font-semibold text-sm px-4 py-2 hover:bg-indigo-100 rounded-lg transition-colors"
              >
                Xoá bộ lọc
              </button>
            )}
          </div>
        </section>

        {/* ── Job Grid ── */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-700" />
          </div>
        ) : jobs.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Không tìm thấy vị trí nào</h3>
            <p className="text-slate-500">Hãy thử tìm kiếm với từ khóa khác hoặc xoá bộ lọc.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {jobs.map(job => (
              <JobCard
                key={job.jobId}
                job={job}
                onView={id => navigate(`/careers/${id}`)}
                onApply={id => navigate(`/careers/${id}/apply`)}
              />
            ))}
          </div>
        )}

        {/* ── Pagination ── */}
        {totalPages > 1 && (
          <div className="mt-20 flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-slate-500 text-sm font-medium">
              Hiển thị <span className="text-slate-900 font-bold">{jobs.length}</span> trên tổng{' '}
              <span className="text-slate-900 font-bold">{totalElements}</span> vị trí
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-indigo-50 transition-colors text-slate-500 disabled:opacity-40"
              >
                <MdChevronLeft size={22} />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const p = page < 3 ? i : page - 2 + i
                if (p >= totalPages) return null
                return (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold transition-colors ${
                      p === page ? 'bg-indigo-700 text-white shadow-md' : 'hover:bg-indigo-50 font-medium text-slate-600'
                    }`}
                  >
                    {p + 1}
                  </button>
                )
              })}
              <button
                onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                disabled={page >= totalPages - 1}
                className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-indigo-50 transition-colors text-slate-500 disabled:opacity-40"
              >
                <MdChevronRight size={22} />
              </button>
            </div>
          </div>
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="w-full bg-slate-100">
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
