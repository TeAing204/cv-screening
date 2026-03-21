import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { Toaster } from 'react-hot-toast'

import { fetchCurrentUser } from './app/slices/authSlice'
import Layout from './components/layout/Layout'

import LoginPage from './pages/LoginPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import VerifyEmailPage from './pages/VerifyEmailPage'
import HomePage from './pages/HomePage'
import CreateJobPage from './pages/CreateJobPage'
import JobDetailPage from './pages/JobDetailPage'
import UploadPage from './pages/UploadPage'
import ResultsPage from './pages/ResultsPage'
import CandidatePage from './pages/CandidatePage'
import TrashPage from './pages/TrashPage'
import CandidateTrashPage from './pages/CandidateTrashPage'
import ProfilePage from './pages/ProfilePage'
import AdminUsersPage from './pages/AdminUsersPage'
import DashboardPage from './pages/DashboardPage'
import SendEmailPage from './pages/SendEmailPage'

// Protected Route: chỉ cho phép truy cập khi đã đăng nhập
function ProtectedRoute() {
  const { isLoggedIn, loading } = useSelector((state) => state.auth)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f7f8]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#137fec] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500 font-medium">Loading...</p>
        </div>
      </div>
    )
  }

  return isLoggedIn ? <Outlet /> : <Navigate to="/login" replace />
}

// Admin Route: chỉ cho phép ROLE_ADMIN
function AdminRoute() {
  const { user } = useSelector((state) => state.auth)
  const isAdmin = user?.roles?.includes('ROLE_ADMIN')
  return isAdmin ? <Outlet /> : <Navigate to="/" replace />
}

export default function App() {
  const dispatch = useDispatch()
  const { isInitialized } = useSelector((state) => state.auth)

  // Khi app khởi động, thử lấy thông tin user từ cookie hiện có
  useEffect(() => {
    dispatch(fetchCurrentUser())
  }, [dispatch])

  // Chờ cho đến khi kiểm tra auth xong mới render Router để tránh chớp trang login
  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f7f8]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#137fec] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500 font-medium font-[Inter,sans-serif]">Starting application...</p>
        </div>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: { fontFamily: 'Inter, sans-serif', fontWeight: '600', fontSize: '14px' },
          success: { iconTheme: { primary: '#137fec', secondary: '#fff' } },
        }}
      />
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        {/* Protected routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/jobs/create" element={<CreateJobPage />} />
            <Route path="/jobs/:id" element={<JobDetailPage />} />
            <Route path="/jobs/:id/upload" element={<UploadPage />} />
            <Route path="/jobs/:id/results" element={<ResultsPage />} />
            <Route path="/jobs/:id/trash" element={<CandidateTrashPage />} />
            <Route path="/jobs/:id/send-email" element={<SendEmailPage />} />
            <Route path="/candidates/:id" element={<CandidatePage />} />
            <Route path="/trash" element={<TrashPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            {/* Admin routes */}
            <Route element={<AdminRoute />}>
              <Route path="/admin/users" element={<AdminUsersPage />} />
            </Route>
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
