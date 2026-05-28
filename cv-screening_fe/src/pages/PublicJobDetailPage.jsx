import React, { useState, useEffect } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import {
  MdCorporateFare, MdLocationOn, MdPersonSearch, MdBolt,
  MdArrowForward, MdBookmark, MdShare, MdLink, MdAlternateEmail,
  MdCheckCircle, MdHomeWork, MdMedicalServices, MdLaptopMac, MdAutoAwesome,
  MdPayments, MdChevronRight, MdArrowBack
} from 'react-icons/md'
import publicJobApi from '../api/publicJobApi'

const META_ICONS = {
  department: <MdCorporateFare size={28} className="text-indigo-700" />,
  location: <MdLocationOn size={28} className="text-indigo-700" />,
  vacancies: <MdPersonSearch size={28} className="text-indigo-700" />,
  level: <MdBolt size={28} className="text-indigo-700" />,
}

const BENEFIT_ICONS = [MdHomeWork, MdMedicalServices, MdLaptopMac, MdAutoAwesome]
const BENEFIT_COLORS = ['text-indigo-700', 'text-rose-600', 'text-sky-600', 'text-amber-600']

export default function PublicJobDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    publicJobApi.getPublicJobDetail(id)
      .then(res => setJob(res.data))
      .catch(() => setJob(null))
      .finally(() => setLoading(false))
  }, [id])

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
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

  const metaItems = [
    { label: 'Phòng ban', value: job.department || 'N/A', key: 'department' },
    { label: 'Địa điểm', value: job.location || 'Remote', key: 'location' },
    { label: 'Số lượng', value: `${job.targetQuota || 1} vị trí`, key: 'vacancies' },
    { label: 'Cấp độ', value: job.level || 'Chuyên viên', key: 'level' },
  ]

  // Parse requirements từ API hoặc dùng fallback
  const requirements = (job.requirements && job.requirements.length > 0)
    ? job.requirements
    : [
        'Kinh nghiệm và chuyên môn phù hợp với vị trí ứng tuyển.',
        'Kỹ năng mềm, khả năng giao tiếp và làm việc nhóm tốt.',
        'Tinh thần trách nhiệm cao, chủ động trong công việc.'
      ]
  
  const niceToHave = (job.niceToHave && job.niceToHave.length > 0) ? job.niceToHave : []

  const benefits = [
    { title: 'Môi trường làm việc linh hoạt', desc: 'Hỗ trợ làm việc từ xa hoặc hybrid, đảm bảo cân bằng cuộc sống.' },
    { title: 'Chế độ bảo hiểm toàn diện', desc: 'Bảo hiểm sức khoẻ, tai nạn đầy đủ cho bạn và gia đình.' },
    { title: 'Thiết bị làm việc hiện đại', desc: 'Hỗ trợ trang thiết bị làm việc để đảm bảo hiệu suất tốt nhất.' },
    { title: 'Phát triển nghề nghiệp', desc: 'Ngân sách học tập hàng năm cho khoá học, hội thảo và sách chuyên ngành.' },
  ]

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

      <main className="pt-24 pb-20 px-6 max-w-screen-2xl mx-auto">
        {/* ── Header ── */}
        <header className="mb-12">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400 mb-6">
            <Link to="/careers" className="flex items-center gap-1 hover:text-indigo-600 transition-colors">
              <MdArrowBack size={14} /> Việc làm
            </Link>
            <MdChevronRight size={14} />
            <span>{job.department || 'N/A'}</span>
            <MdChevronRight size={14} />
            <span className="text-indigo-700">{job.title}</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-indigo-100 text-indigo-800 text-xs font-bold uppercase tracking-wider">
                  {job.employmentType || 'Full-Time'}
                </span>
                <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-slate-100 text-slate-600 text-xs font-bold uppercase tracking-wider">
                  {job.location || 'Remote'}
                </span>
                {job.status === 'OPEN' && (
                  <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold uppercase tracking-wider">
                    Đang tuyển
                  </span>
                )}
              </div>
              <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-slate-900 leading-tight max-w-3xl font-['Manrope',sans-serif]">
                {job.title}
              </h1>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-1 gap-6 md:text-right md:border-l md:border-slate-200 md:pl-12">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400 mb-1">Mức lương</p>
                <p className="text-2xl font-black text-indigo-700 font-['Manrope',sans-serif]">
                  {job.salaryRange || 'Thoả thuận'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400 mb-1">Hạn nộp</p>
                <p className="text-lg font-bold font-['Manrope',sans-serif]">
                  {job.deadline ? new Date(job.deadline).toLocaleDateString('vi-VN') : 'Đang mở'}
                </p>
              </div>
            </div>
          </div>

          {/* Meta strip */}
          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-px bg-slate-100 rounded-xl overflow-hidden shadow-sm">
            {metaItems.map(item => (
              <div key={item.key} className="bg-white p-6 flex items-center gap-4">
                {META_ICONS[item.key]}
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">{item.label}</p>
                  <p className="font-semibold text-slate-900">{item.value}</p>
                </div>
              </div>
            ))}
          </div>
        </header>

        {/* ── Two-column Body ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Main Content */}
          <div className="lg:col-span-8 space-y-16">
            {/* Description */}
            <section>
              <h2 className="text-2xl font-bold tracking-tight mb-6 flex items-center gap-3 font-['Manrope',sans-serif]">
                <span className="w-8 h-1 bg-indigo-700 rounded-full" />
                Mô tả vị trí
              </h2>
              <div className="text-slate-500 leading-[1.8] space-y-6 text-lg whitespace-pre-wrap">
                {job.jobDescription
                  ? job.jobDescription
                  : (
                    <p>
                      Chúng tôi đang tìm kiếm một <strong className="text-slate-900">{job.title}</strong> tài năng để gia nhập đội ngũ. Bạn sẽ đóng vai trò quan trọng trong việc định hình sản phẩm và quy trình của chúng tôi, làm việc cùng với các đội nhóm đa chức năng trong môi trường năng động.
                    </p>
                  )
                }
              </div>
            </section>

            {/* Requirements */}
            <section className="bg-indigo-50/60 rounded-3xl p-8 md:p-12">
              <h2 className="text-2xl font-bold tracking-tight mb-8 font-['Manrope',sans-serif]">Yêu cầu công việc</h2>
              <ul className="space-y-4">
                {requirements.map((req, i) => (
                  <li key={i} className="flex items-start gap-4">
                    <MdCheckCircle className="text-indigo-700 mt-1 shrink-0" size={22} />
                    <p className="text-slate-700 pt-0.5">{req}</p>
                  </li>
                ))}
              </ul>

              {niceToHave.length > 0 && (
                <>
                  <h3 className="text-xl font-bold tracking-tight mt-8 mb-6 font-['Manrope',sans-serif]">Điểm cộng (Nice to have)</h3>
                  <ul className="space-y-4">
                    {niceToHave.map((nice, i) => (
                      <li key={i} className="flex items-start gap-4">
                        <MdAutoAwesome className="text-amber-500 mt-1 shrink-0" size={22} />
                        <p className="text-slate-700 pt-0.5">{nice}</p>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            {/* Benefits */}
            <section>
              <h2 className="text-2xl font-bold tracking-tight mb-8 font-['Manrope',sans-serif]">Quyền lợi</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {benefits.map((b, i) => {
                  const Icon = BENEFIT_ICONS[i]
                  return (
                    <div key={i} className="p-6 rounded-2xl bg-white shadow-sm border border-slate-100">
                      <Icon size={28} className={`${BENEFIT_COLORS[i]} mb-4`} />
                      <h3 className="font-bold mb-2 text-slate-900">{b.title}</h3>
                      <p className="text-sm text-slate-500">{b.desc}</p>
                    </div>
                  )
                })}
              </div>
            </section>
          </div>

          {/* Sticky Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28 h-fit">
            <div className="bg-white p-8 rounded-3xl shadow-lg shadow-slate-200/60 space-y-8 border border-slate-100">
              <div className="space-y-4">
                <button
                  onClick={() => navigate(`/careers/${id}/apply`)}
                  className="w-full bg-gradient-to-br from-indigo-700 to-indigo-600 text-white py-4 px-6 rounded-xl font-bold text-lg hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 font-['Manrope',sans-serif]"
                >
                  Ứng tuyển ngay <MdArrowForward size={20} />
                </button>
                <button className="w-full bg-indigo-50 text-indigo-700 py-4 px-6 rounded-xl font-bold text-lg hover:bg-indigo-100 transition-all flex items-center justify-center gap-2 font-['Manrope',sans-serif]">
                  Lưu vị trí <MdBookmark size={20} />
                </button>
              </div>

              <div className="pt-8 border-t border-slate-100">
                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest mb-6 text-center">Chia sẻ vị trí này</p>
                <div className="flex justify-center gap-4">
                  {[
                    { icon: MdShare, label: 'Chia sẻ', action: () => navigator.share?.({ title: job.title, url: window.location.href }) },
                    { icon: MdLink, label: copied ? 'Đã sao chép!' : 'Sao chép link', action: handleCopyLink },
                    { icon: MdAlternateEmail, label: 'Gửi email', action: () => window.open(`mailto:?subject=${encodeURIComponent(job.title)}&body=${encodeURIComponent(window.location.href)}`) },
                  ].map(({ icon: Icon, label, action }) => (
                    <button
                      key={label}
                      onClick={action}
                      title={label}
                      className="w-12 h-12 rounded-full flex items-center justify-center bg-slate-50 text-slate-500 hover:text-indigo-700 hover:bg-indigo-100 transition-all"
                    >
                      <Icon size={20} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Company card */}
              <div className="bg-indigo-50/50 rounded-2xl p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-700 flex items-center justify-center text-white font-bold text-lg">
                    {(job.organizationName || 'R')[0]}
                  </div>
                  <div>
                    <h4 className="font-bold leading-tight text-slate-900">{job.organizationName || 'RecruitAI'}</h4>
                    <p className="text-xs text-slate-400">Nền tảng tuyển dụng AI thế hệ mới</p>
                  </div>
                </div>
                <p className="text-sm text-slate-500 mb-4">Ứng dụng AI tiên tiến để tự động hoá quy trình tuyển dụng, giúp doanh nghiệp tìm được nhân tài phù hợp nhanh hơn.</p>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile sticky apply */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-200 p-4 z-50">
        <button
          onClick={() => navigate(`/careers/${id}/apply`)}
          className="w-full bg-gradient-to-br from-indigo-700 to-indigo-600 text-white py-4 px-6 rounded-xl font-bold text-lg shadow-xl shadow-indigo-500/20 font-['Manrope',sans-serif]"
        >
          Ứng tuyển ngay
        </button>
      </div>

      {/* Footer */}
      <footer className="w-full bg-slate-100 mt-20">
        <div className="flex flex-col md:flex-row justify-between items-center w-full px-8 py-12 max-w-screen-2xl mx-auto gap-8">
          <span className="text-lg font-bold text-slate-900 font-['Manrope',sans-serif]">RecruitAI Careers</span>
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
