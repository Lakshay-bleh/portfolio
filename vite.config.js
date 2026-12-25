import {defineConfig} from 'vite'
export default defineConfig({base:'./',build:{modulePreload:{polyfill:false},assetsInlineLimit:0,chunkSizeWarningLimit:900}})
