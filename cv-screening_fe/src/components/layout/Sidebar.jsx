import { NavLink, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  MdDashboard, MdWork, MdBarChart, MdSettings, MdHelpOutline,
  MdLogout, MdDelete, MdAccountCircle, MdSupervisedUserCircle,
  MdBusiness, MdAdminPanelSettings, MdEmail, MdAutoGraph
} from 'react-icons/md'
import logoImg from '../../assets/logo.png'
import { logoutThunk } from '../../app/slices/authSlice'
import toast from 'react-hot-toast'
import { useState } from 'react'
import ConfirmDialog from '../ui/ConfirmDialog'

export default function Sidebar({ isCollapsed, isMobileOpen, setIsMobileOpen }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector((state) => state.auth.user)
  const isAdmin = user?.roles?.includes('ROLE_ADMIN')
  const isSuperAdmin = user?.roles?.includes('ROLE_SUPER_ADMIN')
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false)

  const handleLogout = async () => {
    await dispatch(logoutThunk())
    toast.success('Đăng xuất thành công')
    navigate('/login')
  }

  const mkLink = ({ isActive }) =>
    `flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} px-3 py-2.5 rounded-lg text-sm transition-all ${
      isActive
        ? 'bg-[#137fec]/10 text-[#137fec] font-semibold'
        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium'
    }`

  // Active link màu rose cho Super Admin
  const mkLinkRose = ({ isActive }) =>
    `flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} px-3 py-2.5 rounded-lg text-sm transition-all ${
      isActive
        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold'
        : 'text-slate-600 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-900/10 font-medium'
    }`

  const NavItem = ({ to, icon, label, exact = false, linkFn = mkLink, iconClass = '' }) => (
    <NavLink
      to={to}
      end={exact}
      className={linkFn}
      title={label}
      onClick={() => setIsMobileOpen(false)}
    >
      <div className={`shrink-0 ${iconClass}`}>{icon}</div>
      {!isCollapsed && <span>{label}</span>}
    </NavLink>
  )

  const SectionLabel = ({ label, color = 'text-slate-400' }) =>
    !isCollapsed ? (
      <p className={`pt-4 pb-1 px-2 text-[10px] font-bold uppercase tracking-widest ${color}`}>{label}</p>
    ) : (
      <div className="my-2 border-t border-slate-100 dark:border-slate-800" />
    )

  // Nhãn badge role hiển thị dưới logo
  const roleBadge = isSuperAdmin ? 'Super Admin' : isAdmin ? 'Quản trị viên' : 'Nhà tuyển dụng'

  return (
    <aside className={`fixed inset-y-0 left-0 z-50 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-all duration-300 transform ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 ${isCollapsed ? 'lg:w-[80px]' : 'lg:w-64'} w-64`}>

      {/* ─── Logo ─── */}
      <div className={`p-6 flex items-center ${isCollapsed ? 'justify-center px-0' : 'gap-3 whitespace-nowrap overflow-hidden'}`}>
        <div className="shrink-0">
          <img src={logoImg} alt="RecruitAI Logo" className="w-9 h-9 rounded-lg object-contain" />
        </div>
        {!isCollapsed && (
          <div className="flex flex-col">
            <h1 className="text-slate-900 dark:text-white text-base font-bold leading-none">RecruitAI</h1>
            <span className={`text-xs mt-1 font-semibold ${isSuperAdmin ? 'text-rose-500' : isAdmin ? 'text-amber-500' : 'text-slate-400'}`}>
              {roleBadge}
            </span>
          </div>
        )}
      </div>

      {/* ─── Navigation ─── */}
      <nav className="flex-1 px-4 py-2 space-y-0.5 overflow-y-auto overflow-x-hidden">

        {/* ========== SUPER ADMIN: menu riêng biệt ========== */}
        {isSuperAdmin && (
          <>
            <SectionLabel label="Tổng quan" color="text-rose-400" />
            <NavItem
              to="/super-admin/dashboard"
              icon={<MdAutoGraph size={20} />}
              label="Thống kê Nền tảng"
              linkFn={mkLinkRose}
              iconClass="text-rose-500"
            />

            <SectionLabel label="Quản lý Hệ thống" color="text-rose-400" />
            <NavItem
              to="/super-admin/organizations"
              icon={<MdBusiness size={20} />}
              label="Quản lý Tổ chức"
              linkFn={mkLinkRose}
              iconClass="text-rose-500"
            />
            <NavItem
              to="/super-admin/users"
              icon={<MdAdminPanelSettings size={20} />}
              label="Tạo Super Admin"
              linkFn={mkLinkRose}
              iconClass="text-rose-500"
            />
          </>
        )}

        {/* ========== ADMIN & USER thường ========== */}
        {!isSuperAdmin && (
          <>
            {/* Nhóm: Tổng quan */}
            <SectionLabel label="Tổng quan" />
            <NavItem to="/" icon={<MdDashboard size={20} />} label="Vị trí công việc" exact />
            <NavItem to="/dashboard" icon={<MdBarChart size={20} />} label="Thống kê" />

            {/* Nhóm: Tuyển dụng */}
            <SectionLabel label="Tuyển dụng" />
            <NavItem to="/trash" icon={<MdDelete size={20} />} label="Thùng rác" />

            {/* Nhóm: Admin — chỉ ROLE_ADMIN */}
            {isAdmin && (
              <>
                <SectionLabel label="Quản trị" color="text-amber-400" />
                <NavItem
                  to="/admin/users"
                  icon={<MdSupervisedUserCircle size={20} />}
                  label="Quản lý người dùng"
                  iconClass="text-amber-500"
                />
              </>
            )}
          </>
        )}
      </nav>

      {/* ─── Bottom: Profile + Logout ─── */}
      <div className={`p-4 border-t border-slate-200 dark:border-slate-800 space-y-2 ${isCollapsed ? 'flex flex-col items-center' : ''}`}>
        <NavLink
          to="/profile"
          className={`flex items-center justify-center gap-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 py-2.5 rounded-lg font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors ${isCollapsed ? 'px-2 w-full' : 'w-full px-3'}`}
          title="Hồ sơ của tôi"
          onClick={() => setIsMobileOpen(false)}
        >
          <div className="shrink-0"><MdAccountCircle size={18} /></div>
          {!isCollapsed && <span className="flex-1 text-left">Hồ sơ của tôi</span>}
        </NavLink>
        <button
          onClick={() => setIsLogoutDialogOpen(true)}
          className={`flex items-center justify-center gap-2 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 py-2.5 rounded-lg font-bold text-sm hover:bg-rose-100 dark:hover:bg-rose-900/30 transition-colors ${isCollapsed ? 'px-2 w-full' : 'w-full'}`}
          title="Đăng xuất"
        >
          <div className="shrink-0"><MdLogout size={18} /></div>
          {!isCollapsed && <span>Đăng xuất</span>}
        </button>
      </div>

      <ConfirmDialog
        isOpen={isLogoutDialogOpen}
        onClose={() => setIsLogoutDialogOpen(false)}
        onConfirm={handleLogout}
        title="Xác nhận đăng xuất"
        message="Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?"
        confirmText="Đăng xuất"
        cancelText="Hủy bỏ"
        type="warning"
      />
    </aside>
  )
}
