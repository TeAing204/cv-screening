import axiosClient from './axiosClient'

const userApi = {
  // Lấy profile hiện tại
  getProfile: () => axiosClient.get('/user/profile'),

  // Cập nhật thông tin cá nhân
  updateProfile: (data) => axiosClient.put('/user/profile', data),

  // Đổi mật khẩu
  changePassword: (data) => axiosClient.post('/user/change-password', data),

  // Admin: Danh sách users
  getAllUsers: () => axiosClient.get('/admin/users'),

  // Admin: Tạo user mới
  createUser: (data) => axiosClient.post('/admin/users', data),

  // Admin: Đổi role của user
  changeUserRole: (userId, role) => axiosClient.put(`/admin/users/${userId}/role`, { role }),

  // Admin: Xóa user
  deleteUser: (userId) => axiosClient.delete(`/admin/users/${userId}`),

  // Admin: Gửi lại email xác nhận
  resendVerification: (userId) => axiosClient.post(`/admin/users/${userId}/resend-verification`),

  // Admin: Khóa / Mở khóa tài khoản
  toggleUserStatus: (userId) => axiosClient.put(`/admin/users/${userId}/toggle-status`),
}

export default userApi
