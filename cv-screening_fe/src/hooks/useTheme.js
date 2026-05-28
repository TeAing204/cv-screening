import { useState, useCallback } from 'react'

const STORAGE_KEY = 'recruit_theme'

// Single event-based approach: no circular MutationObserver
// The <html> class is the source of truth (set by anti-flash script in index.html)

function applyTheme(dark) {
  const root = document.documentElement
  if (dark) {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
  try {
    localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light')
  } catch (e) {}
}

export default function useTheme() {
  // Read initial state from the DOM (already set by anti-flash inline script)
  const [isDark, setIsDark] = useState(
    () => document.documentElement.classList.contains('dark')
  )

  const toggleTheme = useCallback(() => {
    setIsDark(prev => {
      const next = !prev
      applyTheme(next)
      return next
    })
  }, [])

  const setTheme = useCallback((mode) => {
    const dark = mode === 'dark'
    applyTheme(dark)
    setIsDark(dark)
  }, [])

  return { isDark, toggleTheme, setTheme }
}
