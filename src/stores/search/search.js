import { writable } from 'svelte/store'
import { database } from '../config/database'
import { expose } from '../../lib/debug'

export const searchResults = writable(null)

let generation = 0

export function clearAllCaches() {
  generation++
  // Migrate old installations. Results now live only in the active view.
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('results_')) localStorage.removeItem(key)
  }
  searchResults.set(null)
  expose('lastQuery', null)
  expose('lastResults', null)
}

const fe = (p) => p.expr || `c["${p.id}"]`

const buildCondition = (p) => {
  const f = fe(p)
  switch (p.match) {
    case '=%':  return `STARTSWITH(${f}, @p_${p.id})`
    case '%=':  return `ENDSWITH(${f}, @p_${p.id})`
    case '%=%': return `CONTAINS(${f}, @p_${p.id})`
    case 'i=':  return `${f} = @p_${p.id}`
    case 'i>=': return `${f} >= @p_${p.id}`
    case 'i<=': return `${f} <= @p_${p.id}`
    case 'i>':  return `${f} > @p_${p.id}`
    case 'i<':  return `${f} < @p_${p.id}`
    case 'i!=': return `${f} != @p_${p.id}`
    default:    return `${f} = @p_${p.id}`
  }
}

export const getSearchResults = async (props, upperCase, containerId) => {
  clearAllCaches()
  const request = generation
  const searchable = props.filter(p => p.search && p.value.trim() !== '')
  if (!searchable.length) {
    searchResults.set(null)
    return
  }

  // Build WHERE clause — first condition has no connector, subsequent ones use each field's logic.
  const whereParts = searchable.map((p, i) => {
    const condition = buildCondition(p)
    return i === 0 ? condition : `${p.logic.toUpperCase()} ${condition}`
  })

  // Build SELECT — visible non-computed fields, always include Pages for count + download.
  const selectFields = props
    .filter(p => p.show && !p.expr)
    .map(p => `c["${p.id}"]`)
  if (!selectFields.includes('c["Pages"]')) selectFields.push('c["Pages"]')
  if (!selectFields.includes('c["id"]')) selectFields.push('c["id"]')

  const queryText = `SELECT TOP 15 ${selectFields.join(', ')} FROM c WHERE ${whereParts.join(' ')}`

  const query = {
    query: queryText,
    parameters: searchable.map(p => ({
      name: `@p_${p.id}`,
      value: p.match.startsWith('i')
        ? parseInt(p.value.trim(), 10)
        : upperCase ? p.value.trim().toUpperCase() : p.value.trim(),
    })),
  }

  try {
    const result = await database.container(containerId).items
      .query(query, { enableCrossPartitionQuery: true })
      .fetchAll()
    if (request !== generation) return
    expose('lastQuery', { sql: queryText, parameters: query.parameters, containerId })
    expose('lastResults', result.resources)
    searchResults.set(result.resources)
  } catch (error) {
    if (request === generation) throw error
  }
}
