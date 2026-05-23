import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { MdSearch, MdNotifications, MdChatBubble, MdMenu, MdMenuOpen, MdWork, MdPerson, MdTrendingUp, MdClose, MdHistory, MdArrowForward } from 'react-icons/md'
import { useSelector } from 'react-redux'
import searchApi from '../../api/searchApi'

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
  const initials = user?.username
    ? user.username.slice(0, 2).toUpperCase()
    : 'HR'

  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState({ jobs: [], candidates: [] })
  const [navResults, setNavResults] = useState([])
  const [activeIdx, setActiveIdx] = useState(-1)
  const [showHistory, setShowHistory] = useState(false)

  const inputRef = useRef(null)
  const dropdownRef = useRef(null)
  const debounceRef = useRef(null)

  // All navigable items for keyboard navigation
  const allItems = [
    ...results.jobs.map(j => ({ type: 'job', data: j })),
    ...results.candidates.map(c => ({ type: 'candidate', data: c })),
    ...navResults.map(n => ({ type: 'nav', data: n })),
  ]

  // Debounced search
  const performSearch = useCallback(async (q) => {
    if (!q || q.trim().length < 2) {
      setResults({ jobs: [], candidates: [] })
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
      setResults(res.data || { jobs: [], candidates: [] })
    } catch (err) {
      console.error('Search error:', err)
      setResults({ jobs: [], candidates: [] })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setActiveIdx(-1)
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (!query || query.trim().length < 2) {
      setResults({ jobs: [], candidates: [] })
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

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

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
    setResults({ jobs: [], candidates: [] })
    setNavResults([])
    inputRef.current?.focus()
  }

  const hasResults = results.jobs.length > 0 || results.candidates.length > 0 || navResults.length > 0
  const history = getSearchHistory()
  const showDropdown = isOpen && (hasResults || loading || (showHistory && history.length > 0))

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
            placeholder="Tìm công việc, ứng viên..."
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

              {/* Job Results */}
              {!loading && results.jobs.length > 0 && (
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
              {!loading && results.candidates.length > 0 && (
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
