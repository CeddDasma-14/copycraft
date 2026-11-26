// The user's own Anthropic API key. It lives only in this browser and is sent only to api.anthropic.com.
// By default it is kept in memory (gone when the tab closes); "Remember on this device" stores it in localStorage.
const STORAGE_KEY = 'psc:anthropic-key'
let memoryKey = ''

export function loadKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? memoryKey
  } catch {
    return memoryKey
  }
}

export function saveKey(key: string, remember: boolean) {
  memoryKey = key
  try {
    if (remember) localStorage.setItem(STORAGE_KEY, key)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage blocked (e.g. private browsing): the key still works for this visit.
  }
}

export function forgetKey() {
  memoryKey = ''
  try { localStorage.removeItem(STORAGE_KEY) } catch { /* nothing stored */ }
}

/** A light format check so typos are caught before any request is made. */
export const looksLikeKey = (k: string) => /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(k.trim())
