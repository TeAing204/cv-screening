import axiosClient from './axiosClient'

const emailApi = {
  getTemplates: () =>
    axiosClient.get('/admin/email-templates'),

  getTemplate: (id) =>
    axiosClient.get(`/admin/email-templates/${id}`),

  sendBulkEmail: (jobId, data) =>
    axiosClient.post(`/admin/jobs/${jobId}/send-email`, data),
}

export default emailApi
