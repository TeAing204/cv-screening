import axiosClient from './axiosClient'

const organizationApi = {
  getAll: (params) => axiosClient.get('/super-admin/organizations', { params }),
  getById: (id) => axiosClient.get(`/super-admin/organizations/${id}`),
  create: (data) => axiosClient.post('/super-admin/organizations', data),
  createWithAdmin: (data) => axiosClient.post('/super-admin/organizations/with-admin', data),
  update: (id, data) => axiosClient.put(`/super-admin/organizations/${id}`, data),
  delete: (id) => axiosClient.delete(`/super-admin/organizations/${id}`),
  suspend: (id) => axiosClient.patch(`/super-admin/organizations/${id}/suspend`),
  unsuspend: (id) => axiosClient.patch(`/super-admin/organizations/${id}/unsuspend`),
  getStats: () => axiosClient.get('/super-admin/organizations/stats'),
  getMyOrganization: () => axiosClient.get('/tenant/organizations/me'),
  updateMyOrganization: (data) => axiosClient.put('/tenant/organizations/me', data),
}

export default organizationApi
