import { MdSearch, MdNotifications, MdChatBubble, MdMenu, MdMenuOpen } from 'react-icons/md'
import { useSelector } from 'react-redux'

export default function Header({ isCollapsed, setIsCollapsed, setIsMobileOpen }) {
  const user = useSelector((state) => state.auth.user)
  const initials = user?.username
    ? user.username.slice(0, 2).toUpperCase()
    : 'HR'

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-10 px-4 md:px-8 flex items-center justify-between">
      {/* Left Menu & Search */}
      <div className="flex items-center gap-2 md:gap-4 flex-1 max-w-xl">
        {/* Mobile toggle */}
        <button 
          onClick={() => setIsMobileOpen(true)}
          className="p-2 -ml-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg lg:hidden"
        >
          <MdMenu size={24} />
        </button>
        
        {/* Desktop toggle */}
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden lg:flex p-2 -ml-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
        >
          {isCollapsed ? <MdMenu size={24} /> : <MdMenuOpen size={24} />}
        </button>

        <div className="relative w-full max-w-sm hidden sm:block">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input
            className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm focus:ring-2 focus:ring-[#137fec] focus:bg-white dark:focus:bg-slate-700 transition-all placeholder:text-slate-500 outline-none"
            placeholder="Search jobs, candidates or departments..."
            type="text"
          />
        </div>
      </div>

      {/* Right: notifications + user */}
      <div className="flex items-center gap-4">
        <button className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg relative">
          <MdNotifications size={22} />
          <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-900" />
        </button>

        <button className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg">
          <MdChatBubble size={22} />
        </button>

        <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 mx-2" />

        <div className="flex items-center gap-3 cursor-pointer group">
          <div className="size-9 rounded-full bg-[#137fec] flex items-center justify-center text-white text-sm font-bold ring-2 ring-transparent group-hover:ring-[#137fec]/20 transition-all">
            {initials}
          </div>
          <div className="hidden lg:block">
            <p className="text-sm font-bold leading-none">{user?.username || 'Recruiter'}</p>
            <p className="text-xs text-slate-500 mt-1">{user?.email || ''}</p>
          </div>
        </div>
      </div>
    </header>
  )
}
