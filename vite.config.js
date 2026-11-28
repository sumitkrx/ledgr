import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],

  // Only VITE_* variables are put into the bundle. Never give a real secret that prefix:
  // everything in the bundle can be read by anyone who opens the site.
  envPrefix: 'VITE_',

  build: {
    // No source maps: without them the browser only has the minified code, not your source files.
    sourcemap: false,
    minify: 'oxc',
    cssMinify: true,
    rolldownOptions: {
      output: {
        // Hash-only file names, so the deployed files don't list the app's structure.
        entryFileNames: 'assets/[hash].js',
        chunkFileNames: 'assets/[hash].js',
        assetFileNames: 'assets/[hash][extname]',
        minify: {
          compress: {
            dropConsole: true,   // no console.* output (or the data it would log) in production
            dropDebugger: true,
          },
          mangle: { toplevel: true }, // short, meaningless names for variables and functions
          codegen: { removeWhitespace: true },
        },
        // strip every comment, including license banners and JSDoc
        comments: { legal: false, annotation: false, jsdoc: false },
        // Libraries go in their own files: they rarely change, so browsers keep them cached across deploys.
        codeSplitting: {
          groups: [
            { name: 'firestore', test: /node_modules[\\/]@firebase[\\/]firestore/ },
            { name: 'firebase', test: /node_modules[\\/](@firebase|firebase)[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },

})
