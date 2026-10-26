import axiosClient from './axiosClient'

const authApi = {
  signin: (email, password, rememberMe = false) =>
    axiosClient.post('/auth/signin', { email, password, rememberMe }),

  signup: (data) =>
    axiosClient.post('/auth/signup', data),

  registerBusiness: (data) =>
    axiosClient.post('/auth/signup-business', data),

  signout: () =>
    axiosClient.post('/auth/signout'),

  getMe: () =>
    axiosClient.get('/auth/user', {
      // 401 là behavior bình thường khi chưa đăng nhập → không throw lỗi đỏ ra console
      validateStatus: (status) => status === 200 || status === 401,
    }),

  // Password Reset
  forgotPassword: (email) =>
    axiosClient.post('/auth/forgot-password', { email }),

  resetPassword: (data) =>
    axiosClient.post('/auth/reset-password', data),

  // Email Verification - OTP based
  verifyEmail: (email, code) =>
    axiosClient.post('/auth/verify', { email, code }),

  resendCode: (email) =>
    axiosClient.post('/auth/resend-code', { email }),
}

export default authApi
