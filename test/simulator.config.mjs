import { fileURLToPath } from 'node:url'
import { svelte } from '@sveltejs/vite-plugin-svelte'

const mock = fileURLToPath(new URL('./synthetic-azure.js', import.meta.url))
export default {
  cacheDir: 'node_modules/.vite-simulator',
  server: { host: 'localhost', port: 5174, strictPort: true },
  resolve: { alias: { '@azure/cosmos': mock, '@azure/identity': mock, '@azure/storage-blob': mock } },
  plugins: [svelte(), {
    name: 'local-permissions',
    apply: 'serve',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(/<link rel="preconnect".*?>/g, '')
          .replace('/src/index.js', '/test/profiles.js')
          .replace('Document Search', 'Local preview | Document Search')
      }
    }
  }]
}
