import React, { useState, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { MdPerson, MdEmail, MdLock, MdVisibility, MdVisibilityOff, MdMarkEmailRead, MdRefresh, MdCheckCircle } from 'react-icons/md'
import logoImg from '../assets/logo.png'
import authApi from '../api/authApi'
import toast from 'react-hot-toast'

function OtpStep({ email, onSuccess }) {
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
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
    if (code.length < 6) { toast.error('Vui lòng nhập đủ 6 số!'); return }
    setLoading(true)
    try {
      await authApi.verifyEmail(email, code)
      onSuccess()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Mã xác nhận không đúng!')
      setOtp(['', '', '', '', '', ''])
      inputRefs.current[0]?.focus()
    } finally { setLoading(false) }
  }

  const handleResend = async () => {
    if (countdown > 0) return
    setResendLoading(true)
    try {
      await authApi.resendCode(email)
      toast.success('Mã mới đã được gửi!')
      startCountdown()
      setOtp(['', '', '', '', '', ''])
      inputRefs.current[0]?.focus()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể gửi lại mã!')
    } finally { setResendLoading(false) }
  }

  return (
    <div className="w-full max-w-sm">
      <div className="text-center mb-8">
        <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-emerald-100">
          <MdMarkEmailRead size={40} className="text-emerald-500" />
        </div>
        <h2 className="text-2xl font-black mb-2">Xác nhận tài khoản</h2>
        <p className="text-sm text-slate-500 leading-relaxed">
          Nhập mã <strong className="text-slate-700">6 chữ số</strong> đã được gửi đến<br />
          <span className="font-semibold text-[#137fec]">{email}</span>
        </p>
      </div>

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

      <button onClick={handleVerify} disabled={loading || otp.join('').length < 6}
        className="w-full bg-[#137fec] text-white font-bold py-3 rounded-xl hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/30 flex justify-center mb-4 disabled:opacity-50">
        {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Xác nhận tài khoản'}
      </button>

      <div className="text-center">
        <p className="text-sm text-slate-500 mb-1">Không nhận được mã?</p>
        <button onClick={handleResend} disabled={countdown > 0 || resendLoading}
          className="text-sm font-bold text-[#137fec] hover:underline disabled:text-slate-400 flex items-center gap-1 mx-auto">
          <MdRefresh size={16} className={resendLoading ? 'animate-spin' : ''} />
          {countdown > 0 ? `Gửi lại sau ${countdown}s` : 'Gửi lại mã'}
        </button>
      </div>
    </div>
  )
}

export default function SignupPage() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({ username: '', email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState('form')

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (loading) return
    if (formData.password.length < 6) { toast.error('Mật khẩu phải có ít nhất 6 ký tự!'); return }
    try {
      setLoading(true)
      await authApi.signup(formData)
      toast.success('Đăng ký thành công! Vui lòng nhập mã xác nhận.')
      setStep('otp')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Đăng ký thất bại. Vui lòng thử lại.')
    } finally { setLoading(false) }
  }

  const handleVerifySuccess = () => {
    setStep('done')
    toast.success('Tài khoản đã được kích hoạt!')
    setTimeout(() => navigate('/login'), 2500)
  }

  return (
    <div className="min-h-screen flex text-slate-900 bg-[#f6f7f8] font-[Inter,sans-serif]">
      {/* Left Panel */}
      <div className="hidden lg:flex flex-1 bg-[#137fec] text-white flex-col justify-between p-12 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
              <img src={logoImg} alt="RecruitAI Logo" className="w-10 h-10 object-contain" />
            </div>
            <h1 className="text-2xl font-black tracking-tight">RecruitAI</h1>
          </div>
          <div className="max-w-md">
            <h2 className="text-5xl font-black mb-6 leading-tight">Bắt đầu hành trình<br />tuyển dụng thông minh.</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Tạo tài khoản miễn phí và trải nghiệm nền tảng sàng lọc ứng viên AI thế hệ mới.
              Phân tích, chấm điểm và xếp hạng hồ sơ chỉ trong vài giây.
            </p>
          </div>
        </div>
        <div className="relative z-10 flex gap-4">
          <div className="bg-white/10 p-6 rounded-2xl backdrop-blur-sm border border-white/20 w-48">
            <h3 className="text-3xl font-black mb-1">98%</h3>
            <p className="text-blue-200 text-sm font-medium">Độ chính xác</p>
          </div>
          <div className="bg-white/10 p-6 rounded-2xl backdrop-blur-sm border border-white/20 w-48">
            <h3 className="text-3xl font-black mb-1">10x</h3>
            <p className="text-blue-200 text-sm font-medium">Sàng lọc nhanh hơn</p>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 bg-white relative">

        {step === 'form' && (
          <div className="w-full max-w-sm">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-black mb-2">Tạo tài khoản</h2>
              <p className="text-slate-500 text-sm font-medium">Đăng ký để bắt đầu sử dụng RecruitAI</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Tên đăng nhập</label>
                <div className="relative">
                  <MdPerson size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input name="username" value={formData.username} onChange={handleChange} required minLength={3} maxLength={20}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#137fec] focus:border-[#137fec] transition-all text-sm font-medium outline-none"
                    placeholder="nguyenvana" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Địa chỉ Email</label>
                <div className="relative">
                  <MdEmail size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="email" name="email" value={formData.email} onChange={handleChange} required
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#137fec] focus:border-[#137fec] transition-all text-sm font-medium outline-none"
                    placeholder="your@email.com" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Mật khẩu</label>
                <div className="relative">
                  <MdLock size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} required minLength={6}
                    className="w-full pl-10 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#137fec] focus:border-[#137fec] transition-all text-sm font-medium outline-none"
                    placeholder="Ít nhất 6 ký tự" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="!absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#137fec] transition-colors">
                    {showPassword ? <MdVisibilityOff size={20} /> : <MdVisibility size={20} />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading}
                className="w-full bg-[#137fec] text-white font-bold py-3 px-4 rounded-xl hover:bg-blue-600 focus:ring-4 focus:ring-blue-100 transition-all shadow-lg shadow-blue-500/30 flex justify-center mt-6 disabled:opacity-50">
                {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Đăng Ký'}
              </button>
            </form>

            <p className="mt-8 text-center text-sm text-slate-600 font-medium">
              Đã có tài khoản?{' '}
              <Link to="/login" className="text-[#137fec] font-bold hover:underline">Đăng nhập</Link>
            </p>
            <p className="mt-3 text-center text-sm text-slate-600 font-medium">
              Là doanh nghiệp?{' '}
              <Link to="/signup-business" className="text-[#137fec] font-bold hover:underline">Đăng ký doanh nghiệp</Link>
            </p>
          </div>
        )}

        {step === 'otp' && <OtpStep email={formData.email} onSuccess={handleVerifySuccess} />}

        {step === 'done' && (
          <div className="w-full max-w-sm text-center">
            <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-100">
              <MdCheckCircle size={44} className="text-emerald-500" />
            </div>
            <h2 className="text-2xl font-black mb-3">Đăng ký thành công! 🎉</h2>
            <p className="text-slate-500 text-sm mb-6">Tài khoản đã được kích hoạt. Đang chuyển hướng về trang đăng nhập...</p>
            <div className="w-8 h-8 border-4 border-[#137fec] border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        )}
      </div>
    </div>
  )
}
