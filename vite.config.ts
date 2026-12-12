import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'

// Player-facing version shown on the home screen; bump "version" in package.json for each release.
const GAME_VERSION: string = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version

const BUILD_ID = (process.env.GITHUB_SHA || '').slice(0, 8) || String(Date.now())

function emitVersionJson(): Plugin {
  return {
    name: 'emit-version-json',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version: BUILD_ID, builtAt: Date.now() }),
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(BUILD_ID),
    __GAME_VERSION__: JSON.stringify(GAME_VERSION),
  },
  plugins: [emitVersionJson()],
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
})
