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
  const picker = page.locator('#search-container')
  const input = page.locator('.search-row input').first()
  const result = page.locator('.card')
  async function search() {
    await input.fill('private-test-term')
    await page.getByRole('button', {name:'Search', exact:true}).click()
  }

  await go('all')
  assert.equal(await picker.locator('option').count(), 5)
  await picker.selectOption('app_driver')
  await search()
  await result.waitFor()
  assert.equal(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('results_'))), false)
  assert.equal(await page.evaluate(() => localStorage.preferences.includes('private-test-term')), false)
  await page.reload()
  await picker.waitFor()
  assert.equal(await picker.inputValue(), 'app_driver')
  assert.equal(await input.inputValue(), '')
  assert.equal(await result.count(), 0)
  await page.evaluate(() => {
    localStorage.results_app_driver = JSON.stringify([{ FirstName:'SYNTHETIC OLD RECORD' }])
    const preferences = JSON.parse(localStorage.preferences)
    preferences.containers.app_billing[1].value = 'prior-user-term'
    localStorage.preferences = JSON.stringify(preferences)
  })
  await go('billing')
  assert.equal(await picker.textContent(), 'app_billing')
  assert.equal(await input.inputValue(), '')
  assert.equal(await page.evaluate(() => localStorage.results_app_driver), undefined)
  assert.equal(await page.evaluate(() => localStorage.preferences.includes('prior-user-term')), false)
  await page.locator('.prefs-link').click()
  assert.equal(await page.locator('#pref-container').textContent(), 'app_billing')
  assert.equal(await page.locator('#pref-container option').count(), 0)
  await page.locator('.pref-header button').click()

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
  await picker.waitFor()
  assert.deepEqual(await picker.locator('option').allTextContents(), ['app_ap','app_ds'])

  await go('two')
  assert.deepEqual(await picker.locator('option').allTextContents(), ['app_ar','app_billing'])
  await page.locator('.prefs-link').click()
  const prefs = page.locator('#pref-container')
  assert.deepEqual(await prefs.locator('option').allTextContents(), ['app_ar','app_billing'])
  await prefs.selectOption('app_ar')
  await page.locator('.pref-header button').click()
  assert.equal(await picker.inputValue(), 'app_ar')
  await search()
  await result.waitFor()
  await picker.selectOption('app_billing')
  assert.equal(await result.count(), 0)
  await search()
  await result.waitFor()
  await page.click('#revoke')
  await search()
  await page.getByText(/Access to app_billing was denied/).waitFor()
  assert.equal(await picker.textContent(), 'app_ar')
  assert.equal(await result.count(), 0)
  assert.equal(await input.inputValue(), '')
  await page.click('#revoke')
  await search()
  await page.getByText('No indexes available').waitFor()
  assert.equal(await result.count(), 0)
  assert.equal(await page.locator('.prefs-link').count(), 0)
  assert.equal(await page.evaluate(() => localStorage.selectedContainer), undefined)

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
