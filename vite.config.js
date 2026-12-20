import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // 相对路径构建，dist 可以直接被 Python 静态托管
  base: './'
})
