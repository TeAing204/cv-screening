import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { MdLock, MdRocketLaunch, MdCheckCircle } from 'react-icons/md'
import authApi from '../api/authApi'

export default function ResetPasswordPage() {
  const { register, handleSubmit, watch, formState: { errors } } = useForm()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const onSubmit = async (data) => {
    if (!token) {
      toast.error('Token không hợp lệ!')
      return
    }
    setLoading(true)
    try {
      await authApi.resetPassword({
        token,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword
      })
      setSuccess(true)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra!')
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f7f8] font-[Inter,sans-serif]">
        <div className="text-center max-w-sm p-8">
          <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl">❌</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-3">Link không hợp lệ</h2>
          <p className="text-slate-500 text-sm font-medium mb-6">
            Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu link mới.
          </p>
          <button
            onClick={() => navigate('/forgot-password')}
            className="w-full bg-[#137fec] text-white font-bold py-3 rounded-xl hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/30"
          >
            Yêu cầu link mới
          </button>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f7f8] font-[Inter,sans-serif]">
        <div className="text-center max-w-sm p-8">
          <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-100">
            <MdCheckCircle size={40} className="text-emerald-500" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-3">Đặt lại thành công!</h2>
          <p className="text-slate-500 text-sm font-medium mb-6">
            Mật khẩu của bạn đã được cập nhật. Bạn có thể đăng nhập bằng mật khẩu mới.
          </p>
          <button
            onClick={() => navigate('/login')}
            className="w-full bg-[#137fec] text-white font-bold py-3 rounded-xl hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/30"
          >
            Đăng nhập ngay
          </button>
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
              Set your<br />new password
            </h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Choose a strong password that you haven't used before.
              A good password includes a mix of letters, numbers, and symbols.
            </p>
          </div>
        </div>
      </div>

      {/* Cột phải: form */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 bg-white relative">
        <div className="w-full max-w-sm">
          <div className="text-center mb-10">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <MdLock size={32} className="text-[#137fec]" />
            </div>
            <h2 className="text-3xl font-black mb-2">Mật khẩu mới</h2>
            <p className="text-slate-500 text-sm font-medium">
              Nhập mật khẩu mới cho tài khoản của bạn
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Mật khẩu mới</label>
              <div className="relative">
                <MdLock size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  {...register('newPassword', {
                    required: 'Mật khẩu mới là bắt buộc',
                    minLength: { value: 6, message: 'Ít nhất 6 ký tự' }
                  })}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#137fec] focus:border-[#137fec] transition-all text-sm font-medium outline-none"
                  placeholder="Ít nhất 6 ký tự"
                />
              </div>
              {errors.newPassword && <span className="text-red-500 text-xs mt-1 block">{errors.newPassword.message}</span>}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Xác nhận mật khẩu</label>
              <div className="relative">
                <MdLock size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  {...register('confirmPassword', {
                    required: 'Xác nhận mật khẩu là bắt buộc',
                    validate: (val) => val === watch('newPassword') || 'Mật khẩu không khớp'
                  })}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#137fec] focus:border-[#137fec] transition-all text-sm font-medium outline-none"
                  placeholder="Nhập lại mật khẩu mới"
                />
              </div>
              {errors.confirmPassword && <span className="text-red-500 text-xs mt-1 block">{errors.confirmPassword.message}</span>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#137fec] text-white font-bold py-3 px-4 rounded-xl hover:bg-blue-600 focus:ring-4 focus:ring-blue-100 transition-all shadow-lg shadow-blue-500/30 flex justify-center mt-6 disabled:opacity-50"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Đang xử lý...
                </div>
              ) : 'Đặt lại mật khẩu'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
