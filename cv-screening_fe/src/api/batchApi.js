import axiosClient from './axiosClient'

const batchApi = {
  createBatch: (jobId) =>
    axiosClient.post(`/admin/jobs/${jobId}/batches`),

  uploadFiles: (batchId, files) => {
    const formData = new FormData()
    files.forEach((file) => formData.append('files', file))
    return axiosClient.post(`/batches/${batchId}/files`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  startProcessing: (batchId) =>
    axiosClient.post(`/batches/${batchId}/start`),

  getBatchDetail: (batchId) =>
    axiosClient.get(`/batches/${batchId}`),

  getBatchStatus: (batchId) =>
    axiosClient.get(`/batches/${batchId}/status`),
}

export default batchApi
