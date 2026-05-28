import React, { useState, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MdMarkEmailRead, MdRefresh, MdCheckCircle, MdError, MdRocketLaunch } from 'react-icons/md'
import authApi from '../api/authApi'
import toast from 'react-hot-toast'

export default function VerifyEmailPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const emailFromUrl = searchParams.get('email') || ''

  const [email, setEmail] = useState(emailFromUrl)
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [status, setStatus] = useState('input') // input | loading | success | error
  const [errorMsg, setErrorMsg] = useState('')
  const [resendLoading, setResendLoading] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const inputRefs = useRef([])

  const startCountdown = () => {
    setCountdown(60)
    const timer = setInterval(() => {
      setCountdown(prev => { if (prev <= 1) { clearInterval(timer); return 0 } return prev - 1 })
    }, 1000)
  }

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return
    const newOtp = [...otp]
    newOtp[index] = value.slice(-1)
    setOtp(newOtp)
    if (value && index < 5) inputRefs.current[index + 1]?.focus()
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) inputRefs.current[index - 1]?.focus()
  }

  const handlePaste = (e) => {
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (paste.length === 6) { setOtp(paste.split('')); inputRefs.current[5]?.focus() }
  }

  const handleVerify = async () => {
    const code = otp.join('')
    if (!email) { toast.error('Vui lòng nhập email!'); return }
    if (code.length < 6) { toast.error('Vui lòng nhập đủ 6 số!'); return }
    setStatus('loading')
    try {
      await authApi.verifyEmail(email, code)
      setStatus('success')
    } catch (err) {
      setStatus('error')
      setErrorMsg(err.response?.data?.message || 'Mã xác nhận không đúng hoặc đã hết hạn!')
      setOtp(['', '', '', '', '', ''])
    }
  }

  const handleResend = async () => {
    if (!email) { toast.error('Vui lòng nhập email!'); return }
    if (countdown > 0) return
    setResendLoading(true)
    try {
      await authApi.resendCode(email)
      toast.success('Mã xác nhận mới đã được gửi!')
      startCountdown()
      setOtp(['', '', '', '', '', ''])
      setStatus('input')
      setErrorMsg('')
      inputRefs.current[0]?.focus()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể gửi lại mã!')
    } finally { setResendLoading(false) }
  }

  return (
    <div className="min-h-screen flex text-slate-900 bg-[#f6f7f8] font-[Inter,sans-serif]">
      {/* Left Panel */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex-col justify-between p-12 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
              <MdRocketLaunch size={32} />
            </div>
            <h1 className="text-2xl font-black tracking-tight">RecruitAI</h1>
          </div>
          <div className="max-w-md">
            <h2 className="text-5xl font-black mb-6 leading-tight">Xác nhận<br />tài khoản</h2>
            <p className="text-emerald-100 text-lg leading-relaxed">
              Nhập mã 6 số đã được gửi đến email của bạn để kích hoạt tài khoản.
              Mã có hiệu lực trong 10 phút.
            </p>
          </div>
        </div>
        <div className="relative z-10 flex gap-4">
          <div className="bg-white/10 p-6 rounded-2xl backdrop-blur-sm border border-white/20 w-48">
            <h3 className="text-3xl font-black mb-1">🔐</h3>
            <p className="text-emerald-200 text-sm font-medium">Bảo mật OTP</p>
          </div>
          <div className="bg-white/10 p-6 rounded-2xl backdrop-blur-sm border border-white/20 w-48">
            <h3 className="text-3xl font-black mb-1">10′</h3>
            <p className="text-emerald-200 text-sm font-medium">Thời hạn mã</p>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 bg-white relative">
        <div className="w-full max-w-sm">

          {/* SUCCESS */}
          {status === 'success' && (
            <div className="text-center">
              <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-lg shadow-emerald-100">
                <MdCheckCircle size={40} className="text-emerald-500" />
              </div>
              <h2 className="text-2xl font-black mb-3">Xác nhận thành công! 🎉</h2>
              <p className="text-slate-500 text-sm font-medium mb-8">
                Tài khoản của bạn đã được kích hoạt. Bạn có thể đăng nhập ngay bây giờ.
              </p>
              <button onClick={() => navigate('/login')}
                className="w-full bg-emerald-500 text-white font-bold py-3 rounded-xl hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/30">
                Đăng nhập ngay
              </button>
            </div>
          )}

          {/* INPUT / LOADING / ERROR */}
          {status !== 'success' && (
            <>
              <div className="text-center mb-8">
                <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-lg
                  ${status === 'error' ? 'bg-red-50 shadow-red-100' : 'bg-blue-50 shadow-blue-100'}`}>
                  {status === 'error'
                    ? <MdError size={40} className="text-red-500" />
                    : <MdMarkEmailRead size={40} className="text-[#137fec]" />}
                </div>
                <h2 className="text-2xl font-black mb-2">
                  {status === 'error' ? 'Mã không đúng' : 'Nhập mã xác nhận'}
                </h2>
                {status === 'error' && (
                  <p className="text-red-500 text-sm font-medium mb-2">{errorMsg}</p>
                )}
                <p className="text-slate-500 text-sm leading-relaxed">
                  Nhập mã <strong>6 chữ số</strong> được gửi đến email của bạn
                </p>
              </div>

              {/* Email input nếu không có từ URL */}
              {!emailFromUrl && (
                <div className="mb-4">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Email</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#137fec] focus:border-[#137fec] transition-all text-sm font-medium outline-none"
                    placeholder="your@email.com" />
                </div>
              )}

              {/* OTP Inputs */}
              <div className="flex gap-2 justify-center mb-6" onPaste={handlePaste}>
                {otp.map((digit, i) => (
                  <input key={i} ref={el => inputRefs.current[i] = el}
                    type="text" inputMode="numeric" maxLength={1} value={digit}
                    onChange={e => handleChange(i, e.target.value)}
                    onKeyDown={e => handleKeyDown(i, e)}
                    className={`w-11 h-13 text-center text-xl font-black border-2 rounded-xl outline-none transition-all py-3
                      ${digit ? 'border-[#137fec] bg-blue-50 text-[#137fec]' : 'border-slate-200 bg-slate-50 text-slate-900'}
                      focus:border-[#137fec] focus:ring-4 focus:ring-[#137fec]/10`}
                  />
                ))}
              </div>

              <button onClick={handleVerify} disabled={status === 'loading' || otp.join('').length < 6}
                className="w-full bg-[#137fec] text-white font-bold py-3 rounded-xl hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/30 flex justify-center mb-4 disabled:opacity-50">
                {status === 'loading'
                  ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : 'Xác nhận tài khoản'}
              </button>

              <div className="text-center">
                <p className="text-sm text-slate-500 mb-1">Không nhận được mã?</p>
                <button onClick={handleResend} disabled={countdown > 0 || resendLoading}
                  className="text-sm font-bold text-[#137fec] hover:underline disabled:text-slate-400 flex items-center gap-1 mx-auto">
                  <MdRefresh size={16} className={resendLoading ? 'animate-spin' : ''} />
                  {countdown > 0 ? `Gửi lại sau ${countdown}s` : 'Gửi lại mã'}
                </button>
              </div>

              <button onClick={() => navigate('/login')}
                className="mt-6 w-full text-sm font-bold text-slate-500 hover:text-[#137fec] transition-colors text-center">
                ← Quay về đăng nhập
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
