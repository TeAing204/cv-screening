import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { MdLock, MdVisibility, MdVisibilityOff, MdShield, MdWarning } from 'react-icons/md'
import userApi from '../api/userApi'
import { fetchCurrentUser } from '../app/slices/authSlice'
import toast from 'react-hot-toast'

function getPasswordStrength(password) {
  if (!password) return null
  let score = 0
  if (password.length >= 6) score++
  if (password.length >= 10) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  if (score <= 1) return { label: 'Yếu', color: 'bg-rose-500', width: 'w-1/5', textColor: 'text-rose-500' }
  if (score <= 2) return { label: 'Trung bình', color: 'bg-orange-400', width: 'w-2/5', textColor: 'text-orange-500' }
  if (score <= 3) return { label: 'Khá', color: 'bg-yellow-400', width: 'w-3/5', textColor: 'text-yellow-500' }
  if (score <= 4) return { label: 'Tốt', color: 'bg-emerald-400', width: 'w-4/5', textColor: 'text-emerald-500' }
  return { label: 'Rất mạnh', color: 'bg-emerald-600', width: 'w-full', textColor: 'text-emerald-600' }
}

export default function ForceChangePasswordPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)

  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showOld, setShowOld] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)

  const passwordStrength = getPasswordStrength(newPassword)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!oldPassword || !newPassword || !confirmPassword) {
      toast.error('Vui lòng điền đầy đủ thông tin!')
      return
    }
    if (newPassword.length < 6) {
      toast.error('Mật khẩu mới phải có ít nhất 6 ký tự!')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp!')
      return
    }
    if (newPassword === oldPassword) {
      toast.error('Mật khẩu mới phải khác mật khẩu cũ!')
      return
    }

    setLoading(true)
    try {
      await userApi.changePassword({ oldPassword, newPassword, confirmPassword })
      toast.success('Đổi mật khẩu thành công! Chào mừng bạn đến với RecruitAI.')
      // Reload lại user info để xóa mustChangePassword flag
      await dispatch(fetchCurrentUser())
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Đổi mật khẩu thất bại!')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-violet-950 to-slate-900 font-[Inter,sans-serif] p-4">
      {/* Background blur blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Card */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl shadow-black/40">

          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-amber-500/20 border border-amber-500/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <MdShield size={32} className="text-amber-400" />
            </div>
            <h1 className="text-2xl font-black text-white mb-2">Đổi mật khẩu bắt buộc</h1>
            <p className="text-slate-400 text-sm leading-relaxed">
              Tài khoản <span className="text-white font-semibold">{user?.username}</span> vừa được tạo bởi quản trị viên.<br />
              Vui lòng đổi mật khẩu trước khi sử dụng hệ thống.
            </p>
          </div>

          {/* Warning Banner */}
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mb-6 flex gap-3">
            <MdWarning size={20} className="text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-amber-200 text-xs leading-relaxed">
              Vui lòng nhập mật khẩu tạm thời được gửi vào email của bạn ở trường "Mật khẩu hiện tại".
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Old Password */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Mật khẩu tạm thời (từ email)
              </label>
              <div className="relative">
                <MdLock size={18} className="!absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type={showOld ? 'text' : 'password'}
                  value={oldPassword}
                  onChange={e => setOldPassword(e.target.value)}
                  required
                  placeholder="Nhập mật khẩu trong email..."
                  className="w-full pl-10 pr-12 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 outline-none transition-all text-sm"
                />
                <button type="button" onClick={() => setShowOld(!showOld)}
                  className="!absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                  {showOld ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                </button>
              </div>
            </div>

            <div className="border-t border-white/10 pt-4">
              {/* New Password */}
              <div className="mb-4">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Mật khẩu mới
                </label>
                <div className="relative">
                  <MdLock size={18} className="!absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    required
                    minLength={6}
                    placeholder="Ít nhất 6 ký tự..."
                    className="w-full pl-10 pr-12 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 outline-none transition-all text-sm"
                  />
                  <button type="button" onClick={() => setShowNew(!showNew)}
                    className="!absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                    {showNew ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                  </button>
                </div>

                {/* Strength indicator */}
                {newPassword && passwordStrength && (
                  <div className="mt-2 space-y-1">
                    <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-500 ${passwordStrength.color} ${passwordStrength.width}`} />
                    </div>
                    <p className={`text-xs font-bold ${passwordStrength.textColor}`}>Độ mạnh: {passwordStrength.label}</p>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Xác nhận mật khẩu mới
                </label>
                <div className="relative">
                  <MdLock size={18} className="!absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Nhập lại mật khẩu mới..."
                    className={`w-full pl-10 pr-12 py-3 bg-white/5 border rounded-xl text-white placeholder-slate-500 focus:ring-2 outline-none transition-all text-sm
                      ${confirmPassword && newPassword !== confirmPassword
                        ? 'border-rose-500/50 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-white/10 focus:border-violet-500 focus:ring-violet-500/20'
                      }`}
                  />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                    className="!absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                    {showConfirm ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                  </button>
                </div>
                {confirmPassword && newPassword !== confirmPassword && (
                  <p className="text-xs text-rose-400 mt-1.5 font-medium">Mật khẩu không khớp</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-violet-500/30 flex justify-center items-center gap-2 mt-2 disabled:opacity-50"
            >
              {loading
                ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <>
                  <MdShield size={18} />
                  Đổi mật khẩu & Bắt đầu
                </>
              }
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
