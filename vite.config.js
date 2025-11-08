import { defineConfig } from 'vite'
import { resolve } from 'path'
import fs from 'fs'

function htmlInputs() {
  const entries = {}
  const root = process.cwd()

  // include root-level .html files
  for (const f of fs.readdirSync(root)) {
    if (f.endsWith('.html')) {
      const name = f.replace(/\.html$/, '')
      entries[name] = resolve(root, f)
    }
  }

  // include first-level subfolder index.html (e.g., /foo/index.html -> /foo)
  for (const d of fs.readdirSync(root, { withFileTypes: true })) {
    if (d.isDirectory()) {
      const idx = resolve(root, d.name, 'index.html')
      if (fs.existsSync(idx)) {
        entries[d.name] = idx
      }
      // also include any *.html in that folder as dname-filename
      for (const f of (fs.existsSync(resolve(root, d.name)) ? fs.readdirSync(resolve(root, d.name)) : [])) {
        if (f.endsWith('.html')) {
          const key = `${d.name}-${f.replace(/\.html$/, '')}`
          entries[key] = resolve(root, d.name, f)
        }
      }
    }
  }
  return entries
}

export default defineConfig({
  base: '/',
  server: {
    port: 5173,
    open: 'index.html'
  },
  build: {
    rollupOptions: {
      input: htmlInputs()
    }
  }
})
