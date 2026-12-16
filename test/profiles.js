import { profile, profiles, allowed } from './synthetic-azure'
import { get } from 'svelte/store'
import { selectedContainer } from '../src/stores/containers/containers'
import './simulation.css'

const panel = document.createElement('aside')
panel.className = 'local-simulation'
panel.innerHTML = `
  <strong>Local preview</strong>
  <label>Access
    <select id="profile">
      <option value="billing">Billing only</option>
      <option value="two">Billing + receivables</option>
      <option value="all">All five indexes</option>
      <option value="custom">Choose indexes…</option>
      <option value="none">No indexes</option>
      <option value="blocked">Sign-in blocked</option>
      <option value="unavailable">Service unavailable</option>
    </select>
  </label>
  <label><input type="checkbox" id="images"> Allow downloads</label>
  <button id="revoke">Revoke current index</button>
  <form id="indexes" hidden>
    ${profiles.all.map(id => `<label><input name="index" type="checkbox" value="${id}">${id}</label>`).join('')}
    <button>Apply</button>
  </form>
  <p id="hint" role="status">Synthetic data. Search with any value. Change access to start a new session.</p>
`
document.body.prepend(panel)
const picker = panel.querySelector('#profile')
picker.value = profile
const form = panel.querySelector('#indexes')
form.hidden = profile !== 'custom'
for (const box of form.querySelectorAll('input')) box.checked = allowed.has(box.value)
picker.onchange = () => {
  if (picker.value === 'custom') {
    form.hidden = false
    return
  }
  location.search = '?profile=' + picker.value
}
form.onsubmit = event => {
  event.preventDefault()
  const params = new URLSearchParams(new FormData(form))
  params.set('profile', 'custom')
  location.search = params
}
const revoke = panel.querySelector('#revoke')
const hint = panel.querySelector('#hint')
selectedContainer.subscribe(id => { revoke.disabled = !allowed.has(id) })
revoke.onclick = () => {
  const id = get(selectedContainer)
  allowed.delete(id)
  revoke.disabled = true
  hint.textContent = 'Revoked ' + id + '. Search again to see the denial. Reload to reset.'
}
if (profile === 'blocked') {
  hint.textContent = 'Simulated Entra denial. The archive never starts.'
  panel.querySelector('#images').disabled = true
} else {
  import('../src/index.js')
}
