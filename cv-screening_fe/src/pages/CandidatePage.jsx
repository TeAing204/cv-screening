import React, { useEffect, useState, useMemo } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { MdChevronRight, MdPsychology, MdMoreVert, MdTrendingUp, MdClose, MdCheck } from 'react-icons/md'
import toast, { Toaster } from 'react-hot-toast'
import candidateApi from '../api/candidateApi'
import AvatarInitials from '../components/ui/AvatarInitials'

export default function CandidatePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [candidate, setCandidate] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchCandidate()
  }, [id])

  const [note, setNote] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchCandidate = async () => {
    try {
      const res = await candidateApi.getCandidateDetail(id)
      setCandidate(res.data)
      const existingNote = res.data.decisions?.length > 0 
          ? res.data.decisions[res.data.decisions.length - 1].note 
          : '';
      setNote(existingNote);
    } catch (err) {
      toast.error('Failed to load candidate details')
    } finally {
      setLoading(false)
    }
  }

  const handleDecision = async (status) => {
    if (candidate.job?.status === 'CLOSED' && status === 'PASSED') {
        toast.error('This job is closed. Cannot accept more candidates.');
        return;
    }
    try {
      setIsUpdating(true);
      await candidateApi.makeDecision(id, { status, note: note || `HR decided to ${status.toLowerCase()} this candidate.` })
      toast.success(`Candidate marked as ${status}`)
      // Navigate back to results page instead of staying
      setTimeout(() => {
        navigate(`/jobs/${candidate.jobId}/results`);
      }, 800);
    } catch (err) {
      toast.error('Failed to update status')
      setIsUpdating(false);
    }
  }

  if (loading) return <div className="p-8 text-center text-slate-500">Loading...</div>
  if (!candidate) return <div className="p-8 text-center text-red-500">Candidate not found</div>

  let bd = null;
  try {
    bd = typeof candidate.breakdownJson === 'string' ? JSON.parse(candidate.breakdownJson) : candidate.breakdownJson;
  } catch(e) {}

  return (
    <div className="flex-1 flex flex-col min-h-[calc(100vh-64px)] lg:h-[calc(100vh-64px)] overflow-x-hidden lg:overflow-hidden">
      <Toaster position="top-right" />
      {/* Top bar */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-8 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="min-w-0">
            <nav className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-1 flex-wrap">
              <Link to="/" className="hover:text-[#137fec] transition-colors">Vị trí công việc</Link>
              <MdChevronRight size={16} />
              <Link to={`/jobs/${candidate.jobId}/results`} className="hover:text-[#137fec] transition-colors">{candidate.jobTitle || 'Công việc'}</Link>
              <MdChevronRight size={16} />
              <span className="text-[#137fec] font-semibold">Chi tiết Ứng viên</span>
            </nav>

            <div className="flex items-center gap-4 mt-2">
              <AvatarInitials name={candidate.displayName || 'Unknown'} />
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-black truncate text-slate-900 dark:text-white">{candidate.displayName}</h1>
                  {candidate.source === 'APPLIED' && (
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-green-100 text-green-700">
                      TỪ PORTAL
                    </span>
                  )}
                  <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded ${candidate.status === 'PASSED' ? 'bg-emerald-100 text-emerald-700' :
                    candidate.status === 'FAILED' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                    {candidate.status}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Split screen content */}
      <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden">
        {/* Left: CV File Viewer */}
        <section className="h-[600px] lg:h-auto lg:flex-1 flex flex-col bg-slate-100 dark:bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 lg:overflow-hidden">
          <div className="h-10 shrink-0 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4">
            <span className="text-xs font-bold text-slate-500 uppercase">File CV gốc</span>
          </div>

          <div className="flex-1 overflow-hidden flex justify-center bg-slate-200 dark:bg-slate-800">
            {candidate.cvFileName ? (
              <iframe
                src={`/images/${candidate.cvFileName}`}
                className="w-full h-full border-none shadow-inner bg-white"
                title="CV Viewer"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-500">
                Không tìm thấy CV
              </div>
            )}
          </div>
        </section>

        {/* Right: AI Insight Panel */}
        <section className="w-full lg:w-[480px] shrink-0 flex flex-col bg-white dark:bg-slate-900 lg:border-l border-slate-200 dark:border-slate-800 lg:overflow-hidden">
          <div className="h-10 shrink-0 border-b border-slate-200 dark:border-slate-800 flex items-center px-4 justify-between bg-slate-50 dark:bg-slate-800/50">
            <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 text-slate-700 dark:text-slate-300">
              Thông tin Đánh giá
            </span>
            <button className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors text-slate-500">
              <MdMoreVert size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {/* Minimal Info */}
            <div className="p-6 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-end justify-between mb-4">
                <div>
                  <p className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-tight">Điểm Đánh giá Tạm tính</p>
                  <h3 className="text-4xl font-black text-slate-900 dark:text-white mt-1">
                    {candidate.totalScore != null ? candidate.totalScore.toFixed(1) : 0}
                  </h3>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Thông tin Liên hệ</h4>
                <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">
                  <strong>Email:</strong> {candidate.email || bd?.candidateEmail || 'Chưa rõ'}
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  <strong>SĐT:</strong> {candidate.phone || bd?.candidatePhone || 'Chưa rõ'}
                </div>
                {candidate.linkedin && (
                  <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    <strong>LinkedIn:</strong> <a href={candidate.linkedin} target="_blank" rel="noreferrer" className="text-[#137fec] hover:underline whitespace-nowrap overflow-hidden text-ellipsis block max-w-full">{candidate.linkedin}</a>
                  </div>
                )}
              </div>

              {candidate.coverLetter && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Cover Letter</h4>
                  <div className="text-sm text-slate-600 dark:text-slate-400 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 whitespace-pre-wrap max-h-40 overflow-y-auto custom-scrollbar">
                    {candidate.coverLetter}
                  </div>
                </div>
              )}

              {bd && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">AI Đánh giá Năng lực</h4>
                  <div className="space-y-3">
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800 text-sm">
                      <div className="flex gap-4 mb-3 border-b border-slate-200 dark:border-slate-700 pb-3">
                        <div className="text-center">
                          <p className="text-xs text-slate-500 uppercase">Kỹ năng</p>
                          <p className="text-lg font-bold text-[#137fec]">{bd.skillsScore || 0}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-500 uppercase">Kinh nghiệm</p>
                          <p className="text-lg font-bold text-[#137fec]">{bd.expScore || 0}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-500 uppercase">Học vấn</p>
                          <p className="text-lg font-bold text-[#137fec]">{bd.eduScore || 0}</p>
                        </div>
                      </div>
                      
                      {candidate.recommendation && (
                        <div className="mb-3 p-3 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg">
                          <p className="font-bold text-indigo-700 dark:text-indigo-400 mb-1">Khuyến nghị:</p>
                          <p className="text-indigo-900 dark:text-indigo-200 leading-relaxed">{({
                            STRONG_YES: 'Rất phù hợp',
                            YES: 'Phù hợp',
                            MAYBE: 'Cần xem xét',
                            NO: 'Không phù hợp',
                            STRONG_NO: 'Hoàn toàn không phù hợp',
                          })[candidate.recommendation] || candidate.recommendation}</p>
                        </div>
                      )}

                      <p className="font-bold text-slate-700 dark:text-slate-300 mb-1">Tóm tắt:</p>
                      <p className="text-slate-600 dark:text-slate-400 italic mb-4 leading-relaxed">"{bd.overallSummary || bd.aiSummary}"</p>

                      {bd.strengths && bd.strengths.length > 0 && (
                        <>
                          <p className="font-bold text-slate-700 dark:text-slate-300 mb-1">Điểm mạnh:</p>
                          <ul className="list-disc list-inside text-emerald-700 dark:text-emerald-400 space-y-1 mb-4">
                            {bd.strengths.map((str, idx) => <li key={idx}>{str}</li>)}
                          </ul>
                        </>
                      )}

                      {bd.matchedRequiredSkills && bd.matchedRequiredSkills.length > 0 && (
                        <div>
                          <p className="font-bold text-slate-700 dark:text-slate-300 mb-1">Từ khóa khớp:</p>
                          <div className="flex flex-wrap gap-1">
                            {bd.matchedRequiredSkills.map((s, idx) => (
                              <span key={idx} className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-xs font-semibold">{s}</span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <label className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2 block">HR Note</label>
                <textarea
                  className="w-full h-24 p-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#137fec] transition-all placeholder:text-slate-400 outline-none dark:text-white"
                  placeholder="Add observations for the hiring manager..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                ></textarea>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex gap-2">
            <button
              onClick={() => handleDecision('FAILED')}
              disabled={candidate.status === 'FAILED' || isUpdating}
              className="flex-1 h-11 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 font-bold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <MdClose size={20} /> Từ chối
            </button>
            <button
              onClick={() => handleDecision('PASSED')}
              disabled={candidate.status === 'PASSED' || isUpdating || candidate.job?.status === 'CLOSED'}
              className={`flex-[1.5] h-11 font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                candidate.job?.status === 'CLOSED'
                  ? 'bg-slate-300 dark:bg-slate-700 border-none text-slate-500 shadow-none' /* Style khi job đóng */
                  : 'bg-[#137fec] hover:bg-blue-600 text-white'
              }`}
            >
              <MdCheck size={20} /> {candidate.job?.status === 'CLOSED' ? 'Đóng' : 'Chấp nhận'}
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
