import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 5187, strictPort: true },
  preview: { host: '127.0.0.1', port: 4187, strictPort: true },
  build: {
    target: 'es2022',
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'core', test: /three\/build\/three\.core\.js/, priority: 2 },
            { name: 'engine', test: /three\/build\/three\.module\.js/, priority: 1 }
          ]
        }
      }
    }
  }
})
