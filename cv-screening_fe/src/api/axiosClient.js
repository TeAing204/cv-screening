import axios from 'axios'
import toast from 'react-hot-toast'
import store from '../app/store'
import { forceLogout } from '../app/slices/authSlice'

const axiosClient = axios.create({
  baseURL: 'http://localhost:8080/api',
  withCredentials: true, // Gửi JWT cookie tự động
  headers: {
    'Content-Type': 'application/json',
  },
})

// ─── Response Interceptor: Tự động xử lý session expired ─────────────────────
// Khi bất kỳ API call nào trả 401 (trừ các endpoint auth), tự động:
// 1. Clear Redux auth state
// 2. Hiển thị toast thông báo
// 3. Redirect về /login
let isRedirecting = false // Tránh hiển thị nhiều toast cùng lúc

axiosClient.interceptors.response.use(
  (response) => response, // Response thành công → pass through
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''

    // Chỉ xử lý 401 cho các API KHÔNG phải auth endpoints
    // (auth endpoints đã tự xử lý 401 riêng trong authSlice/authApi)
    const isAuthEndpoint = url.includes('/auth/signin') ||
                           url.includes('/auth/user') ||
                           url.includes('/auth/signup') ||
                           url.includes('/auth/signout') ||
                           url.includes('/auth/verify') ||
                           url.includes('/auth/forgot-password') ||
                           url.includes('/auth/reset-password') ||
                           url.includes('/auth/resend-code') ||
                           url.startsWith('/public/')

    if (status === 401 && !isAuthEndpoint && !isRedirecting) {
      isRedirecting = true

      // Clear auth state
      store.dispatch(forceLogout())

      // Thông báo user
      toast.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', {
        id: 'session-expired', // Tránh toast trùng lặp
        duration: 4000,
      })

      // Redirect về login (dùng window.location vì interceptor nằm ngoài React Router)
      setTimeout(() => {
        window.location.href = '/login'
        isRedirecting = false
      }, 500)
    }

    return Promise.reject(error)
  }
)

export default axiosClient
