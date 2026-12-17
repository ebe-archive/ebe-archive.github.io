import { writable, get } from 'svelte/store'
import { credential, database, statusOf } from '../config/database'
import containerConfig from '../config/containerConfig'
import { clearAllCaches } from '../search/search'
import { clearTerms } from '../preferences/preferences'

export const containers = writable([])
export const selectedContainer = writable(null)

function activateIndex(id) {
  clearAllCaches()
  clearTerms()
  selectedContainer.set(id)
}

export function selectIndex(id, remember) {
  if (!get(containers).includes(id)) return
  if (remember) localStorage.selectedContainer = id
  activateIndex(id)
}

function setAllowed(ids) {
  containers.set(ids)
  const saved = localStorage.selectedContainer
  // A temporary fallback must not replace the user's preference.
  activateIndex(ids.includes(saved) ? saved : ids[0] ?? null)
}

export function revokeIndex(id) {
  setAllowed(get(containers).filter(name => name !== id))
}

// A listing can include unreadable containers or require broader metadata access.
// Check the same query permission as Search, without retrieving document fields.
async function canQuery(id) {
  try {
    await database.container(id).items.query('SELECT TOP 1 VALUE 1 FROM c', {
      enableCrossPartitionQuery: true,
    }).fetchAll()
    return true
  } catch (error) {
    if (statusOf(error) === 403) return false
    throw error
  }
}

export async function loadContainers() {
  clearAllCaches()
  await credential.getToken('')
  const ids = Object.keys(containerConfig).sort()
  const readable = await Promise.all(ids.map(canQuery))
  setAllowed(ids.filter((_, i) => readable[i]))
}
