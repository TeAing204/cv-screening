import React, { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { MdEmail, MdLock, MdRocketLaunch } from 'react-icons/md'
import { loginThunk } from '../app/slices/authSlice'
import { Link } from 'react-router-dom'

export default function LoginPage() {
  const { register, handleSubmit, formState: { errors } } = useForm()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { loading, error, isLoggedIn } = useSelector((state) => state.auth)
  const [rememberMe, setRememberMe] = useState(false)

  useEffect(() => {
    if (isLoggedIn) {
      navigate('/')
    }
  }, [isLoggedIn, navigate])

  useEffect(() => {
    if (error) {
      toast.error(error)
    }
  }, [error])

  const onSubmit = async (data) => {
    const res = await dispatch(loginThunk({ ...data, rememberMe }))
    if (!res.error) {
      toast.success('Đăng nhập thành công!')
    }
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
              Recruit smarter,<br />not harder.
            </h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Experience the next generation of applicant tracking. Our AI-powered
              platform analyzes, scores, and ranks candidates in seconds, freeing you
              to focus on building great teams.
            </p>
          </div>
        </div>

        <div className="relative z-10 flex gap-4">
          <div className="bg-white/10 p-6 rounded-2xl backdrop-blur-sm border border-white/20 w-48">
            <h3 className="text-3xl font-black mb-1">98%</h3>
            <p className="text-blue-200 text-sm font-medium">Accuracy Rate</p>
          </div>
          <div className="bg-white/10 p-6 rounded-2xl backdrop-blur-sm border border-white/20 w-48">
            <h3 className="text-3xl font-black mb-1">10x</h3>
            <p className="text-blue-200 text-sm font-medium">Faster Screening</p>
          </div>
        </div>
      </div>

      {/* Cột phải: form */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 bg-white relative">
        <div className="w-full max-w-sm">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-black mb-2">Welcome Back</h2>
            <p className="text-slate-500 text-sm font-medium">
              Sign in to your ATS AI account to continue
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Email Address</label>
              <div className="relative">
                <MdEmail size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  {...register('email', { required: 'Email is required' })}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#137fec] focus:border-[#137fec] transition-all text-sm font-medium outline-none"
                  placeholder="admin@demo.com"
                />
              </div>
              {errors.email && <span className="text-red-500 text-xs mt-1 block">{errors.email.message}</span>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Password</label>
                <Link to="/forgot-password" className="text-xs font-bold text-[#137fec] hover:underline">Forgot?</Link>
              </div>
              <div className="relative">
                <MdLock size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  {...register('password', { required: 'Password is required' })}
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
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-600 font-medium">
            Don't have an account? <a href="#" className="text-[#137fec] font-bold hover:underline">Request Access</a>
          </p>
        </div>
      </div>
    </div>
  )
}
