import {defineConfig} from 'vite'
import fs from 'node:fs'
const pages=['index.html',...fs.readdirSync('work').filter(f=>f.endsWith('.html')).map(f=>'work/'+f)]
export default defineConfig({base:'/',build:{modulePreload:{polyfill:false},assetsInlineLimit:0,chunkSizeWarningLimit:900,rolldownOptions:{input:pages}}})
