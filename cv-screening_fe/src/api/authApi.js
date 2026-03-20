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
}

export default authApi
