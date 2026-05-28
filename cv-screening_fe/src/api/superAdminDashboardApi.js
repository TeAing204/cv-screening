import axiosClient from './axiosClient'

const superAdminDashboardApi = {
  getDashboard: () => axiosClient.get('/super-admin/dashboard'),
}

export default superAdminDashboardApi
