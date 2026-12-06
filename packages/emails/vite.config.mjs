import { emailStyles } from '@pikku/react-email/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [emailStyles({ theme: '../theme/theme.css' })],
  build: {
    target: 'es2022',
    minify: false,
    // a rebuild writes over the last one: emptied first, the backend's types are gone while something else checks them
    emptyOutDir: false,
    lib: { entry: 'src/index.ts', formats: ['es'] },
    rollupOptions: {
      external: (id) => /^(react|react-dom)(\/|$)/.test(id) || id.startsWith('node:'),
      output: { entryFileNames: '[name].js' },
    },
  },
})
