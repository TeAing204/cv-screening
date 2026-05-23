import { NavLink, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { MdDashboard, MdWork, MdGroup, MdBarChart, MdSettings, MdHelpOutline, MdPersonAdd, MdLogout, MdDelete, MdAccountCircle, MdSupervisedUserCircle } from 'react-icons/md'
import logoImg from '../../assets/logo.png'
import { logoutThunk } from '../../app/slices/authSlice'
import toast from 'react-hot-toast'
import { useState } from 'react'
import ConfirmDialog from '../ui/ConfirmDialog'

const navItems = [
  { to: '/', icon: <MdDashboard size={20} />, label: 'Bảng điều khiển', exact: true },
  { to: '/dashboard', icon: <MdBarChart size={20} />, label: 'Thống kê' },
]

const managementItems = [
  { to: '/trash', icon: <MdDelete size={20} />, label: 'Thùng rác' },
  { to: '/settings', icon: <MdSettings size={20} />, label: 'Cài đặt' },
  { to: '/support', icon: <MdHelpOutline size={20} />, label: 'Hỗ trợ' },
]

export default function Sidebar({ isCollapsed, isMobileOpen, setIsMobileOpen }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector((state) => state.auth.user)
  const isAdmin = user?.roles?.includes('ROLE_ADMIN')
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false)

  const handleLogout = async () => {
    await dispatch(logoutThunk())
    toast.success('Đăng xuất thành công')
    navigate('/login')
  }

  const linkClass = ({ isActive }) =>
    `flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} px-3 py-2.5 rounded-lg text-sm transition-all ${
      isActive
        ? 'bg-[#137fec]/10 text-[#137fec] font-semibold'
        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium'
    }`

  return (
    <aside className={`fixed inset-y-0 left-0 z-50 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-all duration-300 transform ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 ${isCollapsed ? 'lg:w-[80px]' : 'lg:w-64'} w-64`}>
      {/* Logo */}
      <div className={`p-6 flex items-center ${isCollapsed ? 'justify-center px-0' : 'gap-3 whitespace-nowrap overflow-hidden'}`}>
        <div className="shrink-0">
          <img src={logoImg} alt="RecruitAI Logo" className="w-9 h-9 rounded-lg object-contain" />
        </div>
        {!isCollapsed && (
          <div className="flex flex-col">
            <h1 className="text-slate-900 dark:text-white text-base font-bold leading-none">RecruitAI</h1>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
              {user?.roles?.includes('ROLE_ADMIN') ? 'Quản trị viên' : 'NTD Cao cấp'}
            </p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto overflow-x-hidden">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.exact}
            className={linkClass}
            title={item.label}
            onClick={() => setIsMobileOpen(false)}
          >
            <div className="shrink-0">{item.icon}</div>
            {!isCollapsed && <span>{item.label}</span>}
          </NavLink>
        ))}

        {!isCollapsed && (
          <p className="pt-3 pb-1 px-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">Quản lý</p>
        )}
        {managementItems.map((item) => (
          <NavLink key={item.to} to={item.to} className={linkClass} title={item.label} onClick={() => setIsMobileOpen(false)}>
            <div className="shrink-0">{item.icon}</div>
            {!isCollapsed && <span>{item.label}</span>}
          </NavLink>
        ))}

        {/* Admin only */}
        {isAdmin && (
          <>
            {!isCollapsed && (
              <p className="pt-3 pb-1 px-2 text-[10px] font-bold uppercase tracking-widest text-yellow-500">Admin</p>
            )}
            <NavLink to="/admin/users" className={linkClass} title="Quản lý người dùng" onClick={() => setIsMobileOpen(false)}>
              <div className="shrink-0 text-yellow-500"><MdSupervisedUserCircle size={20} /></div>
              {!isCollapsed && <span>Quản lý người dùng</span>}
            </NavLink>
          </>
        )}
      </nav>

      {/* Bottom: Logout */}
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
