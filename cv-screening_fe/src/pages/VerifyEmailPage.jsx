import React, { useEffect, useState, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MdCheckCircle, MdError, MdRocketLaunch } from 'react-icons/md'
import authApi from '../api/authApi'

export default function VerifyEmailPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [status, setStatus] = useState('loading') // loading | success | error
  const [errorMsg, setErrorMsg] = useState('')
  const verifyCalled = useRef(false)

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setErrorMsg('Token xác nhận không hợp lệ!')
      return
    }

    if (verifyCalled.current) return
    verifyCalled.current = true

    const verify = async () => {
      try {
        await authApi.verifyEmail(token)
        setStatus('success')
      } catch (err) {
        setStatus('error')
        setErrorMsg(err.response?.data?.message || 'Xác nhận email thất bại!')
      }
    }

    verify()
  }, [token])

  return (
    <div className="min-h-screen flex text-slate-900 bg-[#f6f7f8] font-[Inter,sans-serif]">
      {/* Cột trái */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex-col justify-between p-12 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
              <MdRocketLaunch size={32} />
            </div>
            <h1 className="text-2xl font-black tracking-tight">ATS AI</h1>
          </div>
          <div className="max-w-md">
            <h2 className="text-5xl font-black mb-6 leading-tight">
              Account<br />verification
            </h2>
            <p className="text-emerald-100 text-lg leading-relaxed">
              We're verifying your email address to activate your account.
              This only takes a moment.
            </p>
          </div>
        </div>
      </div>

      {/* Cột phải */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 bg-white relative">
        <div className="w-full max-w-sm text-center">
          {status === 'loading' && (
            <>
              <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center mx-auto mb-8">
                <div className="w-10 h-10 border-4 border-[#137fec] border-t-transparent rounded-full animate-spin" />
              </div>
              <h2 className="text-2xl font-black mb-3">Đang xác nhận...</h2>
              <p className="text-slate-500 text-sm font-medium">
                Vui lòng chờ trong khi chúng tôi kích hoạt tài khoản của bạn.
              </p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-lg shadow-emerald-100 animate-in zoom-in duration-300">
                <MdCheckCircle size={40} className="text-emerald-500" />
              </div>
              <h2 className="text-2xl font-black mb-3">Xác nhận thành công! 🎉</h2>
              <p className="text-slate-500 text-sm font-medium mb-8">
                Tài khoản của bạn đã được kích hoạt. Bạn có thể đăng nhập ngay bây giờ.
              </p>
              <button
                onClick={() => navigate('/login')}
                className="w-full bg-emerald-500 text-white font-bold py-3 rounded-xl hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/30"
              >
                Đăng nhập ngay
              </button>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mx-auto mb-8">
                <MdError size={40} className="text-red-500" />
              </div>
              <h2 className="text-2xl font-black mb-3">Xác nhận thất bại</h2>
              <p className="text-slate-500 text-sm font-medium mb-8">
                {errorMsg}
              </p>
              <button
                onClick={() => navigate('/login')}
                className="w-full bg-[#137fec] text-white font-bold py-3 rounded-xl hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/30"
              >
                Quay về đăng nhập
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
