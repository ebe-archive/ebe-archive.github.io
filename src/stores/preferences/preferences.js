import { writable } from 'svelte/store'
import defaultPrefs from './defaultPrefs'
import { clearAllCaches } from '../search/search'

// Save layout and match settings. Terms belong only to the current screen.
function settings(saved) {
  const merged = { ...defaultPrefs, containers: {} }
  for (const key of Object.keys(defaultPrefs)) {
    if (typeof saved?.[key] === 'boolean' && key !== 'containers') merged[key] = saved[key]
  }
  for (const [id, fields] of Object.entries(defaultPrefs.containers)) {
    const list = saved?.containers?.[id]
    merged.containers[id] = fields.map(field => {
      const prior = Array.isArray(list) && list.find(p => p?.id === field.id)
      const next = { ...field }
      for (const key of ['search', 'show', 'match', 'logic']) {
        if (typeof prior?.[key] === typeof field[key]) next[key] = prior[key]
      }
      return next
    })
  }
  return merged
}

function load() {
  try {
    return settings(JSON.parse(localStorage.getItem('preferences')))
  } catch {
    return settings()
  }
}

export const preferences = writable(load())
preferences.subscribe(val => {
  localStorage.preferences = JSON.stringify(settings(val))
})

export function clearTerms() {
  preferences.update(val => settings(val))
}

export function resetPreferences() {
  clearAllCaches()
  preferences.set(settings())
}
