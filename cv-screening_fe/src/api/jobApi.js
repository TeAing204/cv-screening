import axiosClient from './axiosClient'

const jobApi = {
  getJobs: (params) =>
    axiosClient.get('/public/jobs', { params }),

  createJob: (data) =>
    axiosClient.post('/admin/jobs', data),

  updateJob: (id, data) =>
    axiosClient.put(`/admin/jobs/${id}`, data),

  deleteJob: (id) =>
    axiosClient.delete(`/admin/jobs/${id}`),

  hardDeleteJob: (id) =>
    axiosClient.delete(`/admin/jobs/${id}/hard`),

  getTrashJobs: (params) =>
    axiosClient.get('/admin/jobs/trash', { params }),

  restoreJob: (id) =>
    axiosClient.patch(`/admin/jobs/${id}/restore`),

  getJobById: (id) =>
    axiosClient.get(`/public/jobs/${id}`),

  updateJobStatus: (id, status) =>
    axiosClient.patch(`/admin/jobs/${id}/status`, null, { params: { status } }),

  updateJobQuota: (id, targetQuota) =>
    axiosClient.patch(`/admin/jobs/${id}/quota`, null, { params: { targetQuota } }),

  cloneJob: (id) =>
    axiosClient.post(`/admin/jobs/${id}/clone`),
}

export default jobApi
