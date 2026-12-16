// Only the independent localhost simulator aliases the Azure libraries to this file.
export const profiles = {
  billing: ['app_billing'],
  two: ['app_billing', 'app_ar'],
  all: ['app_billing', 'app_ar', 'app_ap', 'app_ds', 'app_driver'],
  none: [],
  custom: [],
  blocked: [],
  unavailable: [],
}
const choice = new URLSearchParams(location.search).get('profile')
export const profile = Object.hasOwn(profiles, choice) ? choice : 'billing'
const custom = new URLSearchParams(location.search).getAll('index')
export const allowed = new Set(profile === 'custom'
  ? profiles.all.filter(id => custom.includes(id))
  : profiles[profile])

export class InteractiveBrowserCredential {
  async getToken() { return {} }
}

function deny() {
  throw Object.assign(new Error('Simulated permission denied'), {code:403})
}

const sample = {
  app_billing: {BOLNumber:'SAMPLE-BOL', OrderNumber:'DEMO-ORDER'},
  app_ar: {Customer:'Example customer', CheckNumber:'DEMO-CHECK'},
  app_ap: {VendorName:'Example vendor', InvoiceNumber:'DEMO-INVOICE'},
  app_ds: {DriverName:'Example driver', TerminalCode:'DEMO'},
  app_driver: {FirstName:'Sample', LastName:'Driver'},
}

export class CosmosClient {
  database() {
    return {
      container: id => ({
        items: {
          query: query => ({
            async fetchAll() {
              if (profile === 'unavailable') throw Object.assign(new Error('Unavailable'), {code:503})
              if (!allowed.has(id)) deny()
              if (typeof query === 'string') return {resources:[1]}
              return {resources:[{
                id: 'sample', IndexDate:'2026-01-01', ...sample[id],
                Pages:[{id:'sample',ext:'txt'}]
              }]}
            }
          })
        }
      })
    }
  }
}

export class BlobServiceClient {
  getContainerClient() {
    return {getBlobClient: () => ({
      async download() {
        if (!document.querySelector('#images').checked) deny()
        return {blobBody:Promise.resolve(new Blob(['Local example only.'], {type:'text/plain'}))}
      }
    })}
  }
}
