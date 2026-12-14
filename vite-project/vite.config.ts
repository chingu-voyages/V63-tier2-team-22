import react from '@vitejs/plugin-react'

import { defineConfig, loadEnv, type Plugin } from 'vite'

import tailwindcss from '@tailwindcss/vite'

// In `npm run dev`, serve the Netlify Functions in netlify/functions at
// /api/<name> (e.g. /api/generate-promo), the same URL their `config.path`
// gives them on Netlify, so no `netlify dev` is needed locally.
// Server-only secrets (ANTHROPIC_API_KEY, GMAIL_*) come from .env.local and are NOT
// exposed to the browser (only VITE_* variables are).
// Keys this plugin copied from the .env files, so a restart (`r`) after editing
// .env.local picks up the new value instead of keeping the stale one.
// Kept on globalThis because Vite re-imports this config on every restart.
const keysFromEnvFiles: Set<string> = ((globalThis as { __keysFromEnvFiles?: Set<string> }).__keysFromEnvFiles ??= new Set())

function netlifyFunctionsInDev(): Plugin {
  return {
    name: 'netlify-functions-in-dev',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.root, '')
      for (const key of ['ANTHROPIC_API_KEY', 'GMAIL_USER', 'GMAIL_APP_PASSWORD', 'VITE_FIREBASE_PROJECT_ID', 'SETLISTFM_API_KEY']) {
        // A variable set in the shell still wins over the .env files.
        if (env[key] && (!process.env[key] || keysFromEnvFiles.has(key))) {
          process.env[key] = env[key].trim()
          keysFromEnvFiles.add(key)
        }
      }

      server.middlewares.use(async (req, res, next) => {
        const match = req.url?.match(/^\/api\/([\w-]+)(?:\?.*)?$/)
        if (!match) return next()

        try {
          const mod = await server.ssrLoadModule(`/netlify/functions/${match[1]}.mts`)
          const handler = mod.default
          const allowed = mod.config?.method
          const methods: string[] = allowed ? [allowed].flat() : []
          if (typeof handler !== 'function' || (methods.length && !methods.includes(req.method ?? 'GET'))) {
            res.statusCode = 405
            return res.end('Method Not Allowed')
          }

          const chunks: Buffer[] = []
          for await (const chunk of req) chunks.push(chunk as Buffer)
          const body = ['GET', 'HEAD'].includes(req.method ?? 'GET') ? undefined : Buffer.concat(chunks)

          const response: Response = await handler(
            new Request(`http://localhost${req.url}`, {
              method: req.method,
              headers: req.headers as Record<string, string>,
              body,
            }),
          )
          res.statusCode = response.status
          response.headers.forEach((value, key) => res.setHeader(key, value))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (error) {
          console.error(error)
          res.statusCode = 500
          res.end(JSON.stringify({ error: 'Local API error — see the dev server terminal.' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), netlifyFunctionsInDev()],
})
