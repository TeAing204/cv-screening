import axiosClient from './axiosClient'

const dashboardApi = {
  getDashboard: () =>
    axiosClient.get('/public/dashboard'),
}

export default dashboardApi
