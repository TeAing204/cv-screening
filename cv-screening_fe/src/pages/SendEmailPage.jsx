import React, { useEffect, useState, useMemo } from 'react'
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom'
import {
  MdArrowBack, MdSend, MdCalendarToday, MdLink, MdSchedule,
  MdPerson, MdEmail, MdVisibility, MdTerminal, MdGroups,
  MdWorkspacePremium, MdClose, MdCheckCircle, MdVideocam, MdLocationOn
} from 'react-icons/md'
import toast, { Toaster } from 'react-hot-toast'
import emailApi from '../api/emailApi'
import candidateApi from '../api/candidateApi'
import jobApi from '../api/jobApi'
import AvatarInitials from '../components/ui/AvatarInitials'

const TEMPLATE_ICONS = {
  TECHNICAL_TEST: { icon: MdTerminal, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20', border: 'border-blue-500' },
  INTERVIEW: { icon: MdCalendarToday, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-500' },
  CULTURE_FIT: { icon: MdGroups, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/20', border: 'border-purple-500' },
  FINAL_ROUND: { icon: MdWorkspacePremium, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-500' },
  OFFER: { icon: MdCheckCircle, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20', border: 'border-green-500' },
  REJECTION: { icon: MdClose, color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-900/20', border: 'border-red-500' },
}

const TYPE_LABELS = {
  TECHNICAL_TEST: 'Test Kỹ thuật',
  INTERVIEW: 'Phỏng vấn',
  CULTURE_FIT: 'Văn hóa',
  FINAL_ROUND: 'Vòng cuối',
  OFFER: 'Offer',
  REJECTION: 'Từ chối',
}

export default function SendEmailPage() {
  const { id: jobId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

  // Pre-selected candidate IDs from ResultsPage (via navigation state)
  const preSelectedIds = location.state?.selectedIds || []

  // Data states
  const [job, setJob] = useState(null)
  const [templates, setTemplates] = useState([])
  const [candidates, setCandidates] = useState([])
  const [loading, setLoading] = useState(true)

  // Form states
  const [selectedTemplateId, setSelectedTemplateId] = useState(null)
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [interviewDate, setInterviewDate] = useState('')
  const [interviewType, setInterviewType] = useState('online') // 'online' | 'onsite'
  const [meetingLink, setMeetingLink] = useState('')
  const [duration, setDuration] = useState('60')
  const [interviewer, setInterviewer] = useState('')
  const [selectedCandidateIds, setSelectedCandidateIds] = useState([])
  const [isSending, setIsSending] = useState(false)
  const [sendSuccess, setSendSuccess] = useState(null) // null | { count }

  useEffect(() => {
    loadData()
  }, [jobId])

  const loadData = async () => {
    try {
      const [jobRes, tplRes, candRes] = await Promise.all([
        jobApi.getJobById(jobId),
        emailApi.getTemplates(),
        candidateApi.getCandidates(jobId, { pageNumber: 1, pageSize: 200 }),
      ])
      setJob(jobRes.data)
      setTemplates(tplRes.data)
      const allCandidates = candRes.data.content || []
      setCandidates(allCandidates)

      // Pre-select candidates
      if (preSelectedIds.length > 0) {
        setSelectedCandidateIds(preSelectedIds)
      } else {
        // Default: select all PASSED candidates
        setSelectedCandidateIds(
          allCandidates.filter(c => c.status === 'PASSED').map(c => c.candidateId)
        )
      }
    } catch (err) {
      console.error(err)
      toast.error('Không thể tải dữ liệu')
    } finally {
      setLoading(false)
    }
  }

  const selectedTemplate = useMemo(
    () => templates.find(t => t.templateId === selectedTemplateId),
    [templates, selectedTemplateId]
  )

  const handleSelectTemplate = (tpl) => {
    setSelectedTemplateId(tpl.templateId)
    setSubject(tpl.subject)
    setBody(tpl.body)
    setSendSuccess(null)
  }

  const toggleCandidate = (cid) => {
    setSelectedCandidateIds(prev =>
      prev.includes(cid) ? prev.filter(x => x !== cid) : [...prev, cid]
    )
  }

  const toggleAllCandidates = () => {
    if (selectedCandidateIds.length === candidates.length) {
      setSelectedCandidateIds([])
    } else {
      setSelectedCandidateIds(candidates.map(c => c.candidateId))
    }
  }

  // Format datetime for display
  const formatDateTime = (dtStr) => {
    if (!dtStr) return null
    try {
      return new Date(dtStr).toLocaleString('vi-VN', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      })
    } catch { return dtStr }
  }

  // Inject interview details into body
  const processedBody = useMemo(() => {
    let result = body

    // Replace [Vui lòng cập nhật] with formatted date or keep original
    if (interviewDate) {
      const formatted = formatDateTime(interviewDate)
      result = result.replace(/\[Vui lòng cập nhật\]/g, formatted)
    }

    // Replace interview format line
    const typeLabel = interviewType === 'online'
      ? 'Online qua Google Meet / Zoom'
      : 'Tại văn phòng'
    result = result.replace(
      /Hình thức:.*?(?=<\/li>)/s,
      `Hình thức: ${typeLabel}`
    )

    // Replace duration line
    if (duration) {
      // Replace patterns like "60 - 90 phút" or "30 - 45 phút" or "Thời lượng: ..."
      result = result.replace(
        /Thời lượng:.*?(?=<\/li>)/s,
        `Thời lượng: ${duration} phút`
      )
      result = result.replace(
        /(\d+\s*-\s*\d+\s*phút)/g,
        `${duration} phút`
      )
    }

    // Replace interviewer line
    if (interviewer) {
      result = result.replace(
        /Người phỏng vấn:.*?(?=<\/li>)/s,
        `Người phỏng vấn: ${interviewer}`
      )
      // Also handle "Team Lead / Manager" pattern
      result = result.replace(
        /Team Lead \/ Manager/g,
        interviewer
      )
    }

    // Inject meeting link/location info if not already in body
    if (meetingLink && !result.includes(meetingLink)) {
      const linkLabel = interviewType === 'online'
        ? `<li>Link tham gia: <a href="${meetingLink}" style="color:#137fec;font-weight:bold;">${meetingLink}</a></li>`
        : `<li>Địa điểm: ${meetingLink}</li>`
      // Insert after the last </li> inside the <ul>
      result = result.replace(
        /(<\/ul>)/,
        `  ${linkLabel}\n$1`
      )
    }

    return result
  }, [body, interviewDate, interviewType, meetingLink, duration, interviewer])

  const handleSend = async () => {
    if (!selectedTemplateId) {
      toast.error('Vui lòng chọn mẫu thư')
      return
    }
    if (selectedCandidateIds.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 ứng viên')
      return
    }

    setIsSending(true)
    try {
      const res = await emailApi.sendBulkEmail(jobId, {
        templateId: selectedTemplateId,
        candidateIds: selectedCandidateIds,
        customSubject: subject,
        customBody: processedBody,
      })
      setSendSuccess({ count: res.data.sentCount })
      toast.success(res.data.message)
    } catch (err) {
      console.error(err)
      toast.error('Lỗi gửi email: ' + (err.response?.data?.error || err.message))
    } finally {
      setIsSending(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#137fec]"></div>
      </div>
    )
  }

  // Success state
  if (sendSuccess) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full">
        <Toaster position="top-right" />
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500 rounded-full flex items-center justify-center mb-6 animate-bounce">
            <MdCheckCircle size={48} />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2">
            Gửi email thành công!
          </h2>
          <p className="text-slate-500 text-sm mb-8">
            Đã gửi thành công <strong>{sendSuccess.count}</strong> email đến ứng viên.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => navigate(`/jobs/${jobId}/results`)}
              className="px-6 py-2.5 bg-[#137fec] text-white rounded-xl text-sm font-bold shadow-md hover:bg-blue-600 transition-all"
            >
              Quay lại danh sách ứng viên
            </button>
            <button
              onClick={() => { setSendSuccess(null) }}
              className="px-6 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
            >
              Gửi email khác
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)]">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-8 py-4 shrink-0">
        <Link
          to={`/jobs/${jobId}/results`}
          className="flex items-center gap-2 text-[#137fec] mb-1 hover:underline text-sm font-semibold"
        >
          <MdArrowBack /> Trở về danh sách ứng viên
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              Soạn Email Tuyển dụng
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {job?.title} • {job?.department}
            </p>
          </div>
        </div>
      </div>

      {/* Split layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-5 gap-0 min-h-0">

        {/* LEFT: Form */}
        <div className="lg:col-span-3 p-6 lg:p-8 space-y-8 overflow-y-auto">

          {/* Template Selection */}
          <section>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">Chọn mẫu thư</h3>
            <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
              {templates.map(tpl => {
                const meta = TEMPLATE_ICONS[tpl.type] || TEMPLATE_ICONS.INTERVIEW
                const Icon = meta.icon
                const isSelected = selectedTemplateId === tpl.templateId
                return (
                  <button
                    key={tpl.templateId}
                    onClick={() => handleSelectTemplate(tpl)}
                    className={`flex-none w-44 p-4 rounded-2xl border-2 transition-all text-left group ${
                      isSelected
                        ? `${meta.bg} ${meta.border} shadow-sm`
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <Icon className={`${isSelected ? meta.color : 'text-slate-400'} mb-2 transition-colors`} size={24} />
                    <p className={`font-bold text-sm leading-tight ${isSelected ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                      {tpl.name}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{TYPE_LABELS[tpl.type] || tpl.type}</p>
                  </button>
                )
              })}
            </div>
          </section>

          {selectedTemplate && (
            <>
              {/* Interview Details */}
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
                  <MdCalendarToday className="text-[#137fec]" size={20} />
                  Chi tiết Lịch hẹn
                </h3>
                <div className="grid md:grid-cols-2 gap-5">
                  {/* Date time */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ngày &amp; Giờ</label>
                    <div className="relative">
                      <MdSchedule className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                      <input
                        type="datetime-local"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#137fec] text-slate-900 dark:text-white"
                        value={interviewDate}
                        onChange={e => setInterviewDate(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Type toggle */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Hình thức</label>
                    <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                      <button
                        onClick={() => setInterviewType('online')}
                        className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
                          interviewType === 'online'
                            ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white'
                            : 'text-slate-500'
                        }`}
                      >
                        Online
                      </button>
                      <button
                        onClick={() => setInterviewType('onsite')}
                        className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
                          interviewType === 'onsite'
                            ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white'
                            : 'text-slate-500'
                        }`}
                      >
                        Tại văn phòng
                      </button>
                    </div>
                  </div>

                  {/* Location / Link */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      {interviewType === 'online' ? 'Link Meeting' : 'Địa chỉ'}
                    </label>
                    <div className="relative">
                      {interviewType === 'online'
                        ? <MdLink className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        : <MdLocationOn className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />}
                      <input
                        type="text"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#137fec] text-slate-900 dark:text-white"
                        placeholder={interviewType === 'online' ? 'https://meet.google.com/...' : 'Tầng 5, Tòa nhà ABC, Q.1'}
                        value={meetingLink}
                        onChange={e => setMeetingLink(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Duration + Interviewer */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Thời lượng</label>
                      <select
                        className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#137fec] text-slate-900 dark:text-white"
                        value={duration}
                        onChange={e => setDuration(e.target.value)}
                      >
                        <option value="30">30 phút</option>
                        <option value="45">45 phút</option>
                        <option value="60">60 phút</option>
                        <option value="90">90 phút</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Người PV</label>
                      <div className="relative">
                        <MdPerson className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                          type="text"
                          className="w-full pl-10 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#137fec] text-slate-900 dark:text-white"
                          placeholder="Tên người PV"
                          value={interviewer}
                          onChange={e => setInterviewer(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Email Content */}
              <section className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tiêu đề Email</label>
                  <input
                    type="text"
                    className="w-full px-5 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm text-base font-bold outline-none focus:ring-2 focus:ring-[#137fec] text-slate-900 dark:text-white"
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Nội dung email
                    <span className="text-slate-400 font-normal normal-case ml-2">Placeholder: {'{candidateName}'}, {'{jobTitle}'}, {'{companyName}'}</span>
                  </label>
                  <textarea
                    className="w-full px-5 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm text-sm leading-relaxed outline-none focus:ring-2 focus:ring-[#137fec] resize-none font-mono text-slate-900 dark:text-white"
                    rows={10}
                    value={body}
                    onChange={e => setBody(e.target.value)}
                  />
                </div>
              </section>

              {/* Recipients */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Người nhận</h3>
                  <span className="px-3 py-1 bg-[#137fec]/10 text-[#137fec] text-xs font-black rounded-full">
                    {selectedCandidateIds.length} đã chọn
                  </span>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
                  {/* Select all header */}
                  <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={candidates.length > 0 && selectedCandidateIds.length === candidates.length}
                      onChange={toggleAllCandidates}
                      className="w-4 h-4 rounded border-slate-300 text-[#137fec] focus:ring-[#137fec]"
                    />
                    <span className="text-xs font-bold text-slate-500 uppercase">Chọn tất cả ({candidates.length})</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {candidates.map(c => (
                      <div
                        key={c.candidateId}
                        className={`px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer ${
                          selectedCandidateIds.includes(c.candidateId) ? 'bg-blue-50/30 dark:bg-blue-900/10' : ''
                        }`}
                        onClick={() => toggleCandidate(c.candidateId)}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={selectedCandidateIds.includes(c.candidateId)}
                            onChange={() => {}}
                            className="w-4 h-4 rounded border-slate-300 text-[#137fec] focus:ring-[#137fec]"
                          />
                          <AvatarInitials name={c.displayName || 'Unknown'} />
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{c.displayName}</p>
                            <p className="text-[11px] text-slate-500">{c.email || 'Chưa có email'}</p>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded ${
                          c.status === 'PASSED' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                          c.status === 'FAILED' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                          'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                        }`}>
                          {c.status === 'PASSED' ? 'Đạt' : c.status === 'FAILED' ? 'Loại' : 'Chờ'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </>
          )}

          {!selectedTemplate && (
            <div className="py-16 text-center text-slate-400">
              <MdEmail size={48} className="mx-auto mb-4 opacity-30" />
              <p className="font-semibold">Chọn một mẫu thư để bắt đầu soạn email</p>
            </div>
          )}
        </div>

        {/* RIGHT: Preview */}
        <div className="lg:col-span-2 bg-slate-50/50 dark:bg-slate-950/50 p-6 lg:p-8 border-l border-slate-200 dark:border-slate-800 overflow-y-auto">
          <div className="sticky top-0 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                <MdVisibility className="text-[#137fec]" size={20} />
                Xem trước Email
              </h3>
              <div className="flex gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-red-300"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-300"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-green-300"></span>
              </div>
            </div>

            {selectedTemplate ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-md overflow-hidden border border-slate-200 dark:border-slate-800">
                {/* Email header */}
                <div className="bg-slate-50 dark:bg-slate-800 px-5 py-3 border-b border-slate-100 dark:border-slate-700 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-slate-500 w-10 uppercase">From:</span>
                    <span className="text-slate-700 dark:text-slate-300 font-medium">ATS AI HR Team</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-slate-500 w-10 uppercase">To:</span>
                    <div className="flex flex-wrap gap-1">
                      {selectedCandidateIds.slice(0, 2).map(cid => {
                        const c = candidates.find(x => x.candidateId === cid)
                        return c ? (
                          <span key={cid} className="px-2 py-0.5 bg-slate-200 dark:bg-slate-700 rounded text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                            {c.displayName}
                          </span>
                        ) : null
                      })}
                      {selectedCandidateIds.length > 2 && (
                        <span className="px-2 py-0.5 bg-slate-200 dark:bg-slate-700 rounded text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                          +{selectedCandidateIds.length - 2} người khác
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Email body preview */}
                <div className="px-6 py-8 min-h-[350px]">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-6 leading-tight">
                    {subject
                      .replace(/\{candidateName\}/g, 'Nguyễn Văn A')
                      .replace(/\{jobTitle\}/g, job?.title || 'Vị trí')
                      .replace(/\{companyName\}/g, 'ATS AI')}
                  </h2>
                  <div
                    className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed space-y-2"
                    dangerouslySetInnerHTML={{
                      __html: processedBody
                        .replace(/\{candidateName\}/g, '<span class="text-blue-600 font-bold bg-blue-50 px-1 rounded">Nguyễn Văn A</span>')
                        .replace(/\{jobTitle\}/g, `<span class="text-emerald-600 font-bold bg-emerald-50 px-1 rounded">${job?.title || 'Vị trí'}</span>`)
                        .replace(/\{companyName\}/g, '<span class="text-amber-600 font-bold bg-amber-50 px-1 rounded">ATS AI</span>')
                    }}
                  />

                  {/* Interview details preview box */}
                  {(interviewDate || meetingLink) && (
                    <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border-l-4 border-[#137fec] space-y-2">
                      <p className="font-bold text-xs text-slate-500 uppercase tracking-wider">Chi tiết lịch hẹn</p>
                      {interviewDate && (
                        <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                          <MdCalendarToday size={14} className="text-[#137fec]" />
                          <span>{new Date(interviewDate).toLocaleString('vi-VN', {
                            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                          })}</span>
                        </div>
                      )}
                      {meetingLink && (
                        <div className="flex items-center gap-2 text-sm">
                          {interviewType === 'online'
                            ? <MdVideocam size={14} className="text-[#137fec]" />
                            : <MdLocationOn size={14} className="text-[#137fec]" />}
                          <span className="text-[#137fec] font-bold truncate">{meetingLink}</span>
                        </div>
                      )}
                      {duration && (
                        <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                          <MdSchedule size={14} className="text-[#137fec]" />
                          <span>{duration} phút</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 text-center">
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">© 2026 ATS AI — CV Screening System</p>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center">
                <MdVisibility size={40} className="mx-auto mb-3 text-slate-300" />
                <p className="text-slate-400 font-medium text-sm">Chọn mẫu thư để xem trước email</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Footer */}
      <div className="sticky bottom-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-8 py-4 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="hidden md:flex items-center gap-3">
            <div className="flex -space-x-2">
              {selectedCandidateIds.slice(0, 3).map(cid => {
                const c = candidates.find(x => x.candidateId === cid)
                return c ? (
                  <div key={cid} className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 overflow-hidden">
                    <AvatarInitials name={c.displayName || '?'} />
                  </div>
                ) : null
              })}
              {selectedCandidateIds.length > 3 && (
                <div className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 bg-[#137fec]/10 flex items-center justify-center text-[10px] font-black text-[#137fec]">
                  +{selectedCandidateIds.length - 3}
                </div>
              )}
            </div>
            <p className="text-xs font-bold text-slate-500">
              Gửi đến {selectedCandidateIds.length} ứng viên
            </p>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              onClick={() => navigate(`/jobs/${jobId}/results`)}
              disabled={isSending}
              className="flex-1 md:flex-none px-6 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              onClick={handleSend}
              disabled={!selectedTemplateId || selectedCandidateIds.length === 0 || isSending}
              className="flex-[2] md:flex-none px-8 py-2.5 text-sm font-black bg-emerald-500 hover:bg-emerald-600 text-white rounded-full shadow-lg shadow-emerald-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {isSending ? (
                <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Đang gửi...</>
              ) : (
                <><MdSend size={18} /> Gửi Email</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
