import axiosClient from './axiosClient'

const candidateApi = {
  getCandidates: (jobId, params) =>
    axiosClient.get(`/jobs/${jobId}/candidates`, { params }),

  getCandidateDetail: (id) =>
    axiosClient.get(`/candidates/${id}`),

  makeDecision: (id, data) =>
    axiosClient.post(`/candidates/${id}/decision`, data),

  reEvaluate: (id) =>
    axiosClient.post(`/candidates/${id}/re-evaluate`),

  getTrashCandidates: (jobId, params) =>
    axiosClient.get(`/jobs/${jobId}/candidates/trash`, { params }),

  softDeleteBulk: (ids) =>
    axiosClient.delete(`/candidates/bulk/soft`, { data: ids }),

  restoreBulk: (ids) =>
    axiosClient.patch(`/candidates/bulk/restore`, ids),

  hardDeleteBulk: (ids) =>
    axiosClient.delete(`/candidates/bulk/hard`, { data: ids }),

  exportPdf: (jobId, params) =>
    axiosClient.get(`/jobs/${jobId}/export/pdf`, { params, responseType: 'blob' }),

  exportExcel: (jobId, params) =>
    axiosClient.get(`/jobs/${jobId}/export/excel`, { params, responseType: 'blob' }),
}

export default candidateApi
