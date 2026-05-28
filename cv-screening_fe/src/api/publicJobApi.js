import axiosClient from './axiosClient'
import axios from 'axios'

const publicJobApi = {
  // Lấy danh sách job công khai (chỉ OPEN, phân trang + filter department)
  getPublicJobs: ({ page = 0, size = 6, department = '', search = '', sortBy = 'createdAt', sortOrder = 'desc' } = {}) =>
    axiosClient.get('/public/jobs', {
      params: { page, size, department: department || undefined, search: search || undefined, sortBy, sortOrder },
    }),

  // Lấy chi tiết 1 job công khai (chỉ OPEN)
  getPublicJobDetail: (id) => axiosClient.get(`/public/jobs/${id}`),

  // Ứng viên nộp CV (multipart/form-data)
  applyJob: (jobId, formData) =>
    axios.post(`${axiosClient.defaults.baseURL}/public/jobs/${jobId}/apply`, formData, {
      withCredentials: true
    }),
}

export default publicJobApi
