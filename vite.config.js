import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The site is served at /<repository name>/ on GitHub Pages, so the path follows the repository's
// name when built by GitHub Actions (renaming the repository moves the site). Locally: /PaintColourFinder/.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] || 'PaintColourFinder'

export default defineConfig({
  plugins: [react()],
  base: `/${repo}/`,
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
    include: ['tests/unit/**/*.test.{js,jsx}', 'tests/app/**/*.test.{js,jsx}'],
    css: false,
  },
})
