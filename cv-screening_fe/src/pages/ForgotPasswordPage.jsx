import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { MdEmail, MdRocketLaunch, MdArrowBack, MdMarkEmailRead } from 'react-icons/md'
import authApi from '../api/authApi'

export default function ForgotPasswordPage() {
  const { register, handleSubmit, formState: { errors } } = useForm()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [emailSent, setEmailSent] = useState(false)

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      await authApi.forgotPassword(data.email)
      setEmailSent(true)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra!')
    } finally {
      setLoading(false)
    }
  }

  if (emailSent) {
    return (
      <div className="min-h-screen flex text-slate-900 bg-[#f6f7f8] font-[Inter,sans-serif]">
        {/* Cột trái */}
        <div className="hidden lg:flex flex-1 bg-[#137fec] text-white flex-col justify-between p-12 relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-16">
              <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
                <MdRocketLaunch size={32} />
              </div>
              <h1 className="text-2xl font-black tracking-tight">ATS AI</h1>
            </div>
            <div className="max-w-md">
              <h2 className="text-5xl font-black mb-6 leading-tight">
                Almost<br />there!
              </h2>
              <p className="text-blue-100 text-lg leading-relaxed">
                Check your inbox and follow the instructions to reset your password.
                The link will expire in 30 minutes.
              </p>
            </div>
          </div>
        </div>

        {/* Cột phải: thông báo */}
        <div className="flex-1 flex flex-col justify-center items-center p-8 bg-white relative">
          <div className="w-full max-w-sm text-center">
            <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-lg shadow-emerald-100">
              <MdMarkEmailRead size={40} className="text-emerald-500" />
            </div>
            <h2 className="text-3xl font-black mb-3">Kiểm tra email</h2>
            <p className="text-slate-500 text-sm font-medium leading-relaxed mb-8">
              Chúng tôi đã gửi email hướng dẫn đặt lại mật khẩu đến hộp thư của bạn.
              Vui lòng kiểm tra email (bao gồm cả thư mục Spam).
            </p>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-8">
              <p className="text-sm text-blue-700 font-medium">
                ⏰ Link đặt lại mật khẩu sẽ hết hạn sau <strong>30 phút</strong>
              </p>
            </div>
            <button
              onClick={() => navigate('/login')}
              className="w-full bg-[#137fec] text-white font-bold py-3 px-4 rounded-xl hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/30"
            >
              Quay về đăng nhập
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex text-slate-900 bg-[#f6f7f8] font-[Inter,sans-serif]">
      {/* Cột trái */}
      <div className="hidden lg:flex flex-1 bg-[#137fec] text-white flex-col justify-between p-12 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
              <MdRocketLaunch size={32} />
            </div>
            <h1 className="text-2xl font-black tracking-tight">ATS AI</h1>
          </div>
          <div className="max-w-md">
            <h2 className="text-5xl font-black mb-6 leading-tight">
              Forgot your<br />password?
            </h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              No worries! Enter your email address and we'll send you
              a link to reset your password securely.
            </p>
          </div>
        </div>

        <div className="relative z-10 flex gap-4">
          <div className="bg-white/10 p-6 rounded-2xl backdrop-blur-sm border border-white/20 w-48">
            <h3 className="text-3xl font-black mb-1">🔐</h3>
            <p className="text-blue-200 text-sm font-medium">Secure Reset</p>
          </div>
          <div className="bg-white/10 p-6 rounded-2xl backdrop-blur-sm border border-white/20 w-48">
            <h3 className="text-3xl font-black mb-1">⚡</h3>
            <p className="text-blue-200 text-sm font-medium">30min Expiry</p>
          </div>
        </div>
      </div>

      {/* Cột phải: form */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 bg-white relative">
        <div className="w-full max-w-sm">
          <button
            onClick={() => navigate('/login')}
            className="flex items-center gap-1 text-sm font-bold text-slate-500 hover:text-[#137fec] mb-8 transition-colors"
          >
            <MdArrowBack size={18} /> Quay lại đăng nhập
          </button>

          <div className="text-center mb-10">
            <h2 className="text-3xl font-black mb-2">Quên mật khẩu</h2>
            <p className="text-slate-500 text-sm font-medium">
              Nhập email của bạn để nhận link đặt lại mật khẩu
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Email Address</label>
              <div className="relative">
                <MdEmail size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  {...register('email', {
                    required: 'Email là bắt buộc',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Email không hợp lệ' }
                  })}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#137fec] focus:border-[#137fec] transition-all text-sm font-medium outline-none"
                  placeholder="your@email.com"
                />
              </div>
              {errors.email && <span className="text-red-500 text-xs mt-1 block">{errors.email.message}</span>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#137fec] text-white font-bold py-3 px-4 rounded-xl hover:bg-blue-600 focus:ring-4 focus:ring-blue-100 transition-all shadow-lg shadow-blue-500/30 flex justify-center mt-6 disabled:opacity-50"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Đang gửi...
                </div>
              ) : 'Gửi link đặt lại mật khẩu'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
