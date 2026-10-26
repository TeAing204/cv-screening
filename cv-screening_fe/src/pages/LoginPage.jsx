import React, { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { MdEmail, MdLock } from 'react-icons/md'
import logoImg from '../assets/logo.png'
import { loginThunk, logoutThunk, clearError } from '../app/slices/authSlice'
import { Link } from 'react-router-dom'

export default function LoginPage() {
  const { register, handleSubmit, formState: { errors } } = useForm()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { loading, isLoggedIn } = useSelector((state) => state.auth)
  const [rememberMe, setRememberMe] = useState(false)

  // Xóa error cũ trong Redux và hiển thị toast kích hoạt nếu được redirect từ verify-email
  useEffect(() => {
    dispatch(clearError())
    if (location.state?.verifySuccess) {
      toast.success('Đã kích hoạt tài khoản thành công! Bạn có thể đăng nhập ngay.')
      window.history.replaceState({}, document.title)
    }
  }, [])

  useEffect(() => {
    if (isLoggedIn) {
      navigate('/')
    }
  }, [isLoggedIn, navigate])


  const onSubmit = async (data) => {
    dispatch(clearError())
    const res = await dispatch(loginThunk({ ...data, rememberMe }))
    if (!res.error) {
      toast.success('Đăng nhập thành công!')
    } else {
      if (res.payload && res.payload.accountDisabled) {
        // Xóa cookie JWT cũ (nếu có) trước khi chuyển sang trang xác nhận
        try { await dispatch(logoutThunk()) } catch { /* bỏ qua */ }
        navigate(`/verify-email?email=${encodeURIComponent(res.payload.email)}`)
      } else {
        // Hiển thị lỗi đăng nhập (email/mật khẩu sai, v.v.)
        const msg = typeof res.payload === 'object'
          ? res.payload?.message
          : res.payload
        if (msg) toast.error(msg)
      }
    }
  }

  return (
    <div className="min-h-screen flex text-slate-900 bg-[#f6f7f8] font-[Inter,sans-serif]">

      {/* Cột trái */}
      <div className="hidden lg:flex flex-1 bg-[#137fec] text-white flex-col justify-between p-12 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
              <img src={logoImg} alt="RecruitAI Logo" className="w-10 h-10 object-contain" />
            </div>
            <h1 className="text-2xl font-black tracking-tight">RecruitAI</h1>
          </div>

          <div className="max-w-md">
            <h2 className="text-5xl font-black mb-6 leading-tight">
              Tuyển dụng thông minh,<br />không cần vất vả.
            </h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Trải nghiệm nền tảng sàng lọc ứng viên thế hệ mới. Hệ thống AI
              phân tích, chấm điểm và xếp hạng hồ sơ chỉ trong vài giây, giúp bạn
              tập trung vào việc xây dựng đội ngũ xuất sắc.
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

      {/* Cột phải: form */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 bg-white relative">
        <div className="w-full max-w-sm">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-black mb-2">Chào mừng trở lại</h2>
            <p className="text-slate-500 text-sm font-medium">
              Đăng nhập vào tài khoản RecruitAI để tiếp tục
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Địa chỉ Email</label>
              <div className="relative">
                <MdEmail size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  {...register('email', { required: 'Vui lòng nhập email' })}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#137fec] focus:border-[#137fec] transition-all text-sm font-medium outline-none"
                  placeholder="admin@demo.com"
                />
              </div>
              {errors.email && <span className="text-red-500 text-xs mt-1 block">{errors.email.message}</span>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Mật khẩu</label>
                <Link to="/forgot-password" className="text-xs font-bold text-[#137fec] hover:underline">Quên?</Link>
              </div>
              <div className="relative">
                <MdLock size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  {...register('password', { required: 'Vui lòng nhập mật khẩu' })}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#137fec] focus:border-[#137fec] transition-all text-sm font-medium outline-none"
                  placeholder="••••••••"
                />
              </div>
              {errors.password && <span className="text-red-500 text-xs mt-1 block">{errors.password.message}</span>}
            </div>

            <div className="flex items-center">
              <input type="checkbox" id="remember" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="rounded border-slate-300 text-[#137fec] focus:ring-[#137fec]" />
              <label htmlFor="remember" className="ml-2 block text-sm text-slate-600 font-medium">Ghi nhớ đăng nhập 7 ngày</label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#137fec] text-white font-bold py-3 px-4 rounded-xl hover:bg-blue-600 focus:ring-4 focus:ring-blue-100 transition-all shadow-lg shadow-blue-500/30 flex justify-center mt-6 disabled:opacity-50"
            >
              {loading ? 'Đang đăng nhập...' : 'Đăng Nhập'}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-600 font-medium">
            Chưa có tài khoản doanh nghiệp?{' '}
            <Link to="/signup-business" className="text-[#137fec] font-bold hover:underline">Đăng ký ngay</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
