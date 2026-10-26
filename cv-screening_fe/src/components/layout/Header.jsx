import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { MdSearch, MdNotifications, MdChatBubble, MdMenu, MdMenuOpen, MdWork, MdPerson, MdTrendingUp, MdClose, MdHistory, MdArrowForward, MdLightMode, MdDarkMode, MdBusiness, MdGroup } from 'react-icons/md'
import { useSelector } from 'react-redux'
import searchApi from '../../api/searchApi'
import notificationApi from '../../api/notificationApi'
import useTheme from '../../hooks/useTheme'

// Quick nav items for navigation search
const QUICK_NAV = [
  { label: 'Bảng điều khiển', path: '/', keywords: ['home', 'trang chủ', 'bảng điều khiển'] },
  { label: 'Thống kê', path: '/dashboard', keywords: ['dashboard', 'thống kê', 'analytics'] },
  { label: 'Tạo công việc mới', path: '/jobs/create', keywords: ['tạo', 'create', 'job', 'công việc', 'thêm'] },
  { label: 'Thùng rác', path: '/trash', keywords: ['trash', 'thùng rác', 'xóa'] },
  { label: 'Hồ sơ của tôi', path: '/profile', keywords: ['profile', 'hồ sơ', 'cá nhân'] },
]

const HISTORY_KEY = 'recruit_search_history'

function getSearchHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
  } catch { return [] }
}

function saveSearchHistory(term) {
  if (!term || term.trim().length < 2) return
  const history = getSearchHistory().filter(h => h !== term.trim())
  history.unshift(term.trim())
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 8)))
}

function highlightMatch(text, query) {
  if (!query || !text) return text
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return text
  return (
    <>
      {text.slice(0, idx)}
      <span className="bg-yellow-100 dark:bg-yellow-900/40 text-yellow-800 dark:text-yellow-200 rounded px-0.5 font-bold">
        {text.slice(idx, idx + query.length)}
      </span>
      {text.slice(idx + query.length)}
    </>
  )
}

export default function Header({ isCollapsed, setIsCollapsed, setIsMobileOpen }) {
  const user = useSelector((state) => state.auth.user)
  const navigate = useNavigate()
  const { isDark, toggleTheme } = useTheme()
  const initials = user?.username
    ? user.username.slice(0, 2).toUpperCase()
    : 'HR'

  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState({ jobs: [], candidates: [], organizations: [], users: [] })
  const [navResults, setNavResults] = useState([])
  const [activeIdx, setActiveIdx] = useState(-1)
  const [showHistory, setShowHistory] = useState(false)

  // Notification states
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isNotifOpen, setIsNotifOpen] = useState(false)
  const [notifLoading, setNotifLoading] = useState(false)

  const inputRef = useRef(null)
  const dropdownRef = useRef(null)
  const notifDropdownRef = useRef(null)
  const debounceRef = useRef(null)

  // All navigable items for keyboard navigation
  const allItems = [
    ...(results.organizations || []).map(o => ({ type: 'organization', data: o })),
    ...(results.users || []).map(u => ({ type: 'user', data: u })),
    ...(results.jobs || []).map(j => ({ type: 'job', data: j })),
    ...(results.candidates || []).map(c => ({ type: 'candidate', data: c })),
    ...navResults.map(n => ({ type: 'nav', data: n })),
  ]

  // Debounced search
  const performSearch = useCallback(async (q) => {
    if (!q || q.trim().length < 2) {
      setResults({ jobs: [], candidates: [], organizations: [], users: [] })
      setNavResults([])
      setLoading(false)
      return
    }

    // Quick nav filter (local)
    const lq = q.toLowerCase()
    const navMatches = QUICK_NAV.filter(n =>
      n.label.toLowerCase().includes(lq) || n.keywords.some(k => k.includes(lq))
    )
    setNavResults(navMatches)

    // API search
    setLoading(true)
    try {
      const res = await searchApi.globalSearch(q.trim(), 5)
      setResults(res.data || { jobs: [], candidates: [], organizations: [], users: [] })
    } catch (err) {
      console.error('Search error:', err)
      setResults({ jobs: [], candidates: [], organizations: [], users: [] })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setActiveIdx(-1)
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (!query || query.trim().length < 2) {
      setResults({ jobs: [], candidates: [], organizations: [], users: [] })
      setNavResults([])
      setShowHistory(query.length === 0 && isOpen)
      return
    }

    setShowHistory(false)
    debounceRef.current = setTimeout(() => performSearch(query), 300)
    return () => clearTimeout(debounceRef.current)
  }, [query, performSearch, isOpen])

  // Keyboard shortcut: Ctrl+K or /
  useEffect(() => {
    const handleShortcut = (e) => {
      if ((e.ctrlKey && e.key === 'k') || (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA')) {
        e.preventDefault()
        inputRef.current?.focus()
        setIsOpen(true)
      }
      if (e.key === 'Escape') {
        setIsOpen(false)
        inputRef.current?.blur()
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  // Click outside to close search and notif dropdowns
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
      }
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(e.target)) {
        setIsNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Fetch Notifications (chỉ fetch cho ADMIN và HR, không phải SUPER_ADMIN)
  useEffect(() => {
    if (!user) return
    if (user?.roles?.includes('ROLE_SUPER_ADMIN')) return // SUPER_ADMIN không có notification theo org
    const fetchUnreadCount = async () => {
      try {
        const res = await notificationApi.getUnreadCount()
        setUnreadCount(res.data.count)
      } catch (err) {
        console.error('Failed to fetch unread count', err)
      }
    }
    fetchUnreadCount()
    const interval = setInterval(fetchUnreadCount, 60000) // Poll every 1 min
    return () => clearInterval(interval)
  }, [user])

  const handleNotifToggle = async () => {
    if (user?.roles?.includes('ROLE_SUPER_ADMIN')) return // SUPER_ADMIN không có notification
    setIsNotifOpen(!isNotifOpen)
    if (!isNotifOpen) {
      setNotifLoading(true)
      try {
        const res = await notificationApi.getNotifications({ page: 0, size: 10 })
        setNotifications(res.data.content || [])
      } catch (err) {
        console.error('Failed to fetch notifications', err)
      } finally {
        setNotifLoading(false)
      }
    }
  }

  const handleNotifClick = async (notif) => {
    if (!notif.read) {
      try {
        await notificationApi.markAsRead(notif.notificationId)
        setUnreadCount(Math.max(0, unreadCount - 1))
        setNotifications(prev => prev.map(n => n.notificationId === notif.notificationId ? { ...n, read: true } : n))
      } catch (err) {
        console.error('Failed to mark read', err)
      }
    }
    setIsNotifOpen(false)
    if (notif.link) navigate(notif.link)
  }

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllAsRead()
      setUnreadCount(0)
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    } catch (err) {
      console.error('Failed to mark all read', err)
    }
  }

  const handleKeyDown = (e) => {
    if (!isOpen) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx(prev => Math.min(prev + 1, allItems.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx(prev => Math.max(prev - 1, -1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (activeIdx >= 0 && activeIdx < allItems.length) {
        handleSelect(allItems[activeIdx])
      }
    }
  }

  const handleSelect = (item) => {
    saveSearchHistory(query)
    setIsOpen(false)
    setQuery('')

    if (item.type === 'job') {
      navigate(`/jobs/${item.data.jobId}`)
    } else if (item.type === 'candidate') {
      navigate(`/candidates/${item.data.candidateId}`)
    } else if (item.type === 'organization') {
      navigate(`/super-admin/organizations`)
    } else if (item.type === 'user') {
      navigate(`/super-admin/users`)
    } else if (item.type === 'nav') {
      navigate(item.data.path)
    }
  }

  const handleHistoryClick = (term) => {
    setQuery(term)
    setShowHistory(false)
  }

  const handleFocus = () => {
    setIsOpen(true)
    if (!query) setShowHistory(true)
  }

  const handleClear = () => {
    setQuery('')
    setResults({ jobs: [], candidates: [], organizations: [], users: [] })
    setNavResults([])
    inputRef.current?.focus()
  }

  const hasResults = (results.jobs?.length > 0) || (results.candidates?.length > 0) || (results.organizations?.length > 0) || (results.users?.length > 0) || (navResults?.length > 0)
  const history = getSearchHistory()
  const showDropdown = isOpen && (hasResults || loading || (showHistory && history.length > 0))

  const isSuperAdmin = user?.roles?.includes('ROLE_SUPER_ADMIN')
  const searchPlaceholder = isSuperAdmin
    ? 'Tìm tổ chức, người dùng...'
    : 'Tìm công việc, ứng viên...'

  let itemCounter = -1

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

        {/* Search Box */}
        <div className="relative w-full max-w-sm hidden sm:block" ref={dropdownRef}>
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" size={20} />
          <input
            ref={inputRef}
            className="w-full pl-10 pr-20 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm focus:ring-2 focus:ring-[#137fec] focus:bg-white dark:focus:bg-slate-700 transition-all placeholder:text-slate-500 outline-none"
            placeholder={searchPlaceholder}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={handleFocus}
            onKeyDown={handleKeyDown}
            id="global-search-input"
          />
          {/* Right side badges */}
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {query && (
              <button onClick={handleClear} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                <MdClose size={16} />
              </button>
            )}
            {!query && (
              <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold text-slate-400 bg-slate-200 dark:bg-slate-700 rounded border border-slate-300 dark:border-slate-600">
                Ctrl+K
              </kbd>
            )}
          </div>

          {/* Dropdown Results */}
          {showDropdown && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl shadow-slate-200/50 dark:shadow-slate-900/50 max-h-[420px] overflow-y-auto z-50 animate-in fade-in slide-in-from-top-1 duration-150">
              
              {/* Loading */}
              {loading && (
                <div className="px-4 py-6 text-center">
                  <div className="w-5 h-5 border-2 border-[#137fec] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  <p className="text-xs text-slate-400">Đang tìm kiếm...</p>
                </div>
              )}

              {/* History */}
              {showHistory && !loading && history.length > 0 && (
                <div className="p-2">
                  <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">Tìm kiếm gần đây</p>
                  {history.map((h, i) => (
                    <button
                      key={i}
                      onClick={() => handleHistoryClick(h)}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors text-left"
                    >
                      <MdHistory size={16} className="text-slate-400 shrink-0" />
                      <span className="truncate">{h}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Organization Results */}
              {!loading && results.organizations?.length > 0 && (
                <div className="p-2 border-b border-slate-100 dark:border-slate-800">
                  <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                    <MdBusiness size={12} /> Doanh nghiệp ({results.organizations.length})
                  </p>
                  {results.organizations.map((org) => {
                    itemCounter++
                    const idx = itemCounter
                    return (
                      <button
                        key={org.organizationId}
                        onClick={() => handleSelect({ type: 'organization', data: org })}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${
                          activeIdx === idx ? 'bg-[#137fec]/10 text-[#137fec]' : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="w-8 h-8 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg flex items-center justify-center text-indigo-600 shrink-0">
                          <MdBusiness size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {highlightMatch(org.name, query)}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            Gói cước: {org.planType || 'FREE'}
                          </p>
                        </div>
                        <MdArrowForward size={14} className="text-slate-300 shrink-0" />
                      </button>
                    )
                  })}
                </div>
              )}

              {/* User Results */}
              {!loading && results.users?.length > 0 && (
                <div className="p-2 border-b border-slate-100 dark:border-slate-800">
                  <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                    <MdGroup size={12} /> Người dùng ({results.users.length})
                  </p>
                  {results.users.map((u) => {
                    itemCounter++
                    const idx = itemCounter
                    return (
                      <button
                        key={u.userId}
                        onClick={() => handleSelect({ type: 'user', data: u })}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${
                          activeIdx === idx ? 'bg-[#137fec]/10 text-[#137fec]' : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="w-8 h-8 bg-orange-50 dark:bg-orange-900/30 rounded-full flex items-center justify-center text-orange-600 text-xs font-bold shrink-0">
                          {u.username ? u.username.slice(0, 2).toUpperCase() : '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {highlightMatch(u.username, query)}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {highlightMatch(u.email, query)}
                            {u.organizationName && <span> • {u.organizationName}</span>}
                          </p>
                        </div>
                        <MdArrowForward size={14} className="text-slate-300 shrink-0" />
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Job Results */}
              {!loading && results.jobs?.length > 0 && (
                <div className="p-2">
                  <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                    <MdWork size={12} /> Công việc ({results.jobs.length})
                  </p>
                  {results.jobs.map((job) => {
                    itemCounter++
                    const idx = itemCounter
                    return (
                      <button
                        key={job.jobId}
                        onClick={() => handleSelect({ type: 'job', data: job })}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${
                          activeIdx === idx ? 'bg-[#137fec]/10 text-[#137fec]' : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="w-8 h-8 bg-blue-50 dark:bg-blue-900/30 rounded-lg flex items-center justify-center text-[#137fec] shrink-0">
                          <MdWork size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {highlightMatch(job.title, query)}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {highlightMatch(job.department, query)} • {job.status === 'OPEN' ? '🟢 Đang mở' : '🔴 Đã đóng'}
                          </p>
                        </div>
                        <MdArrowForward size={14} className="text-slate-300 shrink-0" />
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Candidate Results */}
              {!loading && results.candidates?.length > 0 && (
                <div className="p-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                    <MdPerson size={12} /> Ứng viên ({results.candidates.length})
                  </p>
                  {results.candidates.map((c) => {
                    itemCounter++
                    const idx = itemCounter
                    return (
                      <button
                        key={c.candidateId}
                        onClick={() => handleSelect({ type: 'candidate', data: c })}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${
                          activeIdx === idx ? 'bg-[#137fec]/10 text-[#137fec]' : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="w-8 h-8 bg-emerald-50 dark:bg-emerald-900/30 rounded-full flex items-center justify-center text-emerald-600 text-xs font-bold shrink-0">
                          {c.displayName ? c.displayName.slice(0, 2).toUpperCase() : '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {highlightMatch(c.displayName, query)}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {highlightMatch(c.email, query)}
                            {c.jobTitle && <span> • {c.jobTitle}</span>}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {c.totalScore != null && (
                            <span className={`text-xs font-black px-1.5 py-0.5 rounded ${
                              c.totalScore >= 70 ? 'bg-emerald-50 text-emerald-700' :
                              c.totalScore >= 40 ? 'bg-amber-50 text-amber-700' :
                              'bg-red-50 text-red-600'
                            }`}>
                              {Math.round(c.totalScore)}
                            </span>
                          )}
                          <MdArrowForward size={14} className="text-slate-300" />
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Navigation Results */}
              {!loading && navResults.length > 0 && (
                <div className="p-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                    <MdTrendingUp size={12} /> Điều hướng nhanh
                  </p>
                  {navResults.map((nav) => {
                    itemCounter++
                    const idx = itemCounter
                    return (
                      <button
                        key={nav.path}
                        onClick={() => handleSelect({ type: 'nav', data: nav })}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-all ${
                          activeIdx === idx ? 'bg-[#137fec]/10 text-[#137fec]' : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <MdArrowForward size={16} className="text-slate-400 shrink-0" />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{nav.label}</span>
                      </button>
                    )
                  })}
                </div>
              )}

              {/* No results */}
              {!loading && !showHistory && query.trim().length >= 2 && !hasResults && (
                <div className="px-4 py-8 text-center">
                  <MdSearch size={32} className="text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">Không tìm thấy kết quả cho "<span className="font-bold">{query}</span>"</p>
                  <p className="text-xs text-slate-400 mt-1">Thử tìm kiếm với từ khóa khác</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: notifications + theme toggle + user */}
      <div className="flex items-center gap-4">
        
        {/* Notification Dropdown */}
        <div className="relative" ref={notifDropdownRef}>
          <button 
            onClick={handleNotifToggle}
            className={`p-2 rounded-lg relative transition-colors ${isNotifOpen ? 'bg-slate-100 dark:bg-slate-800 text-[#137fec]' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
          >
            <MdNotifications size={22} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 flex items-center justify-center px-1 text-[9px] font-bold text-white bg-red-500 rounded-full border-2 border-white dark:border-slate-900 animate-pulse">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-150 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
                <h3 className="font-bold text-sm text-slate-800 dark:text-white">Thông báo</h3>
                {unreadCount > 0 && (
                  <button onClick={handleMarkAllRead} className="text-[11px] font-medium text-[#137fec] hover:underline">
                    Đánh dấu đã đọc tất cả
                  </button>
                )}
              </div>
              
              <div className="max-h-[380px] overflow-y-auto overscroll-contain">
                {notifLoading ? (
                  <div className="p-8 text-center">
                    <div className="w-5 h-5 border-2 border-[#137fec] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-sm">
                    <MdNotifications size={32} className="mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                    Chưa có thông báo nào
                  </div>
                ) : (
                  <div className="divide-y divide-slate-50 dark:divide-slate-800/50">
                    {notifications.map(notif => (
                      <button
                        key={notif.notificationId}
                        onClick={() => handleNotifClick(notif)}
                        className={`w-full text-left p-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 flex gap-3 ${notif.read ? 'opacity-70' : 'bg-blue-50/30 dark:bg-blue-900/10'}`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {!notif.read ? (
                            <div className="w-2 h-2 rounded-full bg-[#137fec] mt-1.5" />
                          ) : (
                            <div className="w-2 h-2" />
                          )}
                        </div>
                        <div>
                          <p className={`text-sm ${notif.read ? 'font-medium text-slate-700 dark:text-slate-300' : 'font-bold text-slate-900 dark:text-white'}`}>
                            {notif.title}
                          </p>
                          <p className="text-[12px] text-slate-500 mt-0.5 leading-snug">
                            {notif.message}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-2 font-medium">
                            {notif.createdAt ? new Date(notif.createdAt).toLocaleString() : ''}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="border-t border-slate-100 dark:border-slate-800 p-2 text-center bg-slate-50/50 dark:bg-slate-900/50">
                <button className="text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
                  Xem tất cả
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Theme Toggle Button */}
        <button
          onClick={() => {
            document.documentElement.classList.add('theme-transition')
            toggleTheme()
            setTimeout(() => document.documentElement.classList.remove('theme-transition'), 400)
          }}
          className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors group"
          title={isDark ? 'Chuyển sang Light Mode' : 'Chuyển sang Dark Mode'}
          id="theme-toggle-btn"
        >
          <div className="relative w-[22px] h-[22px]">
            <MdLightMode
              size={22}
              className={`absolute inset-0 transition-all duration-300 ${isDark ? 'opacity-0 rotate-90 scale-0' : 'opacity-100 rotate-0 scale-100 text-amber-500'}`}
            />
            <MdDarkMode
              size={22}
              className={`absolute inset-0 transition-all duration-300 ${isDark ? 'opacity-100 rotate-0 scale-100 text-indigo-400' : 'opacity-0 -rotate-90 scale-0'}`}
            />
          </div>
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
