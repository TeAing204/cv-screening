import axiosClient from './axiosClient'

const authApi = {
  signin: (email, password, rememberMe = false) =>
    axiosClient.post('/auth/signin', { email, password, rememberMe }),

  signup: (data) =>
    axiosClient.post('/auth/signup', data),

  signout: () =>
    axiosClient.post('/auth/signout'),

  getMe: () =>
    axiosClient.get('/auth/user'),

  // Password Reset
  forgotPassword: (email) =>
    axiosClient.post('/auth/forgot-password', { email }),

  resetPassword: (data) =>
    axiosClient.post('/auth/reset-password', data),

  // Email Verification
  verifyEmail: (token) =>
    axiosClient.get(`/auth/verify?token=${token}`),
}

export default authApi
