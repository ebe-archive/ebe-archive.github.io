// Run with the simulator listening on localhost. A browser must never contact Azure.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')

test('access and saved state in the local preview', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.setDefaultTimeout(4500)
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.hostname === 'localhost') return route.continue()
    if (url.hostname !== 'cdn.simplecss.org') errors.push(url.hostname)
    return route.abort()
  })

  const go = async profile => {
    await page.goto('http://localhost:5174/?profile=' + profile)
    await page.locator('main, #hint:has-text("Simulated Entra denial")').first().waitFor()
  }
  const picker = page.locator('#pref-container')
  const savedIndex = () => page.evaluate(() => localStorage.selectedContainer)
  async function openPreferences() {
    await input.waitFor()
    assert.equal(await page.locator('main select, #search-container, .index').count(), 0)
    await page.locator('.prefs-link').click()
    await picker.waitFor()
  }
  async function closePreferences() {
    await page.locator('.pref-header button').click()
    await picker.waitFor({state:'detached'})
  }
  const input = page.locator('.search-row input').first()
  const result = page.locator('.card')
  async function search() {
    await input.fill('private-test-term')
    await page.getByRole('button', {name:'Search', exact:true}).click()
  }

  await go('all')
  await openPreferences()
  assert.equal(await savedIndex(), undefined)
  assert.equal(await picker.locator('option').count(), 5)
  await picker.selectOption('app_driver')
  await closePreferences()
  assert.equal(await savedIndex(), 'app_driver')
  await search()
  await result.waitFor()
  assert.equal(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('results_'))), false)
  assert.equal(await page.evaluate(() => localStorage.preferences.includes('private-test-term')), false)
  await page.reload()
  await openPreferences()
  assert.equal(await picker.inputValue(), 'app_driver')
  await closePreferences()
  assert.equal(await input.inputValue(), '')
  assert.equal(await result.count(), 0)
  await page.evaluate(() => {
    localStorage.results_app_driver = JSON.stringify([{ FirstName:'SYNTHETIC OLD RECORD' }])
    const preferences = JSON.parse(localStorage.preferences)
    preferences.containers.app_billing[1].value = 'prior-user-term'
    localStorage.preferences = JSON.stringify(preferences)
  })
  await go('billing')
  await input.waitFor()
  assert.equal(await savedIndex(), 'app_driver')
  assert.equal(await input.inputValue(), '')
  assert.equal(await page.evaluate(() => localStorage.results_app_driver), undefined)
  assert.equal(await page.evaluate(() => localStorage.preferences.includes('prior-user-term')), false)
  await openPreferences()
  assert.equal(await picker.textContent(), 'app_billing')
  assert.equal(await picker.locator('option').count(), 0)
  await page.locator('tr').filter({hasText:'BOLNumber'}).locator('input').first().check()
  await closePreferences()
  await page.reload()
  await page.locator('.search-row #BOLNumber').waitFor()
  assert.equal(await savedIndex(), 'app_driver')

  await search()
  await result.waitFor()
  const dialog = page.waitForEvent('dialog')
  const click = page.getByRole('button', {name:'Download', exact:true}).click()
  const denied = await dialog
  assert.match(denied.message(), /denied/)
  await denied.dismiss()
  await click
  await page.check('#images')
  const download = page.waitForEvent('download')
  await page.getByRole('button', {name:'Download', exact:true}).click()
  assert.equal((await download).suggestedFilename(), 'sample.TXT')

  await page.selectOption('#profile', 'custom')
  await page.uncheck('input[value=app_billing]')
  await page.check('input[value=app_ds]')
  await page.check('input[value=app_ap]')
  await page.getByRole('button',{ name:'Apply' }).click()
  await page.waitForURL(/profile=custom/)
  await openPreferences()
  assert.deepEqual(await picker.locator('option').allTextContents(), ['app_ap','app_ds'])

  await go('two')
  await openPreferences()
  assert.deepEqual(await picker.locator('option').allTextContents(), ['app_ar','app_billing'])
  assert.equal(await picker.inputValue(), 'app_ar')
  await closePreferences()
  assert.equal(await page.locator('#BOLNumber').count(), 0)
  await search()
  await result.waitFor()
  await openPreferences()
  await picker.selectOption('app_billing')
  await closePreferences()
  await page.locator('.search-row #BOLNumber').waitFor()
  assert.equal(await result.count(), 0)
  await search()
  await result.waitFor()
  await page.click('#revoke')
  await search()
  await page.getByText(/Access to app_billing was denied/).waitFor()
  await openPreferences()
  assert.equal(await picker.textContent(), 'app_ar')
  await closePreferences()
  assert.equal(await savedIndex(), 'app_billing')
  assert.equal(await page.locator('#BOLNumber').count(), 0)
  assert.equal(await result.count(), 0)
  assert.equal(await input.inputValue(), '')
  await page.click('#revoke')
  await search()
  await page.getByText('No indexes available').waitFor()
  assert.equal(await result.count(), 0)
  assert.equal(await page.locator('.prefs-link').count(), 0)
  assert.equal(await savedIndex(), 'app_billing')
  await page.reload()
  await page.locator('.search-row #BOLNumber').waitFor()
  await openPreferences()
  assert.equal(await picker.inputValue(), 'app_billing')
  await closePreferences()

  for (const [profile, message] of [
    ['none', 'No indexes available'],
    ['unavailable', "Couldn't verify access"],
    ['blocked', 'Simulated Entra denial']
  ]) {
    await go(profile)
    await page.getByText(message).waitFor()
    assert.equal(await page.locator('main input, #search-container, .prefs-link, .card').count(), 0)
  }
  assert.deepEqual(errors, [])
})
