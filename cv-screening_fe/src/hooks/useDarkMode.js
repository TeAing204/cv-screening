import { useState, useEffect } from 'react'

/**
 * Read-only hook: theo dõi dark class trên <html> để re-render chart
 * Không ghi vào DOM hay localStorage
 */
export default function useDarkMode() {
  const [isDark, setIsDark] = useState(
    () => document.documentElement.classList.contains('dark')
  )

  useEffect(() => {
    const obs = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'))
    })
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => obs.disconnect()
  }, [])

  return isDark
}
