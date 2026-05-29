import { useCallback, useEffect, useSyncExternalStore } from 'react'

type Theme = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'theme'

function getStoredTheme(): Theme {
    if (typeof window === 'undefined') return 'system'
    return (localStorage.getItem(STORAGE_KEY) as Theme) ?? 'system'
}

function setStoredTheme(theme: Theme) {
    localStorage.setItem(STORAGE_KEY, theme)
}

function getSystemPrefersDark(): boolean {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function resolveTheme(theme: Theme): 'light' | 'dark' {
    if (theme === 'system') return getSystemPrefersDark() ? 'dark' : 'light'
    return theme
}

function applyTheme(resolved: 'light' | 'dark') {
    const root = document.documentElement
    if (resolved === 'dark') {
        root.classList.add('dark')
    } else {
        root.classList.remove('dark')
    }
}

export function applyStoredTheme() {
    applyTheme(resolveTheme(getStoredTheme()))
}

function subscribeToSystemChanges(callback: () => void) {
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    mql.addEventListener('change', callback)
    return () => mql.removeEventListener('change', callback)
}

let listeners: Array<() => void> = []

function notifyListeners() {
    listeners.forEach((l) => l())
}

function subscribe(callback: () => void) {
    listeners.push(callback)
    return () => {
        listeners = listeners.filter((l) => l !== callback)
    }
}

function getSnapshot(): Theme {
    return getStoredTheme()
}

export function useTheme() {
    const theme = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

    useEffect(() => {
        const unsubscribe = subscribeToSystemChanges(() => {
            notifyListeners()
        })
        return unsubscribe
    }, [])

    const resolved = resolveTheme(theme)

    useEffect(() => {
        applyTheme(resolved)
    }, [resolved])

    const setTheme = useCallback((newTheme: Theme) => {
        setStoredTheme(newTheme)
        notifyListeners()
    }, [])

    return { theme, resolved, setTheme }
}
