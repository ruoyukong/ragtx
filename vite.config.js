import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    cors: true,
    proxy: {
      // 改回 /v1（和你截图的 API 端点前缀一致）
      '/v1': {
        target: 'http://localhost', 
        changeOrigin: true,
        ws: true,
        rewrite: (path) => path
      },
      '/qwen-api': {
        target: 'https://dashscope.aliyuncs.com', // 阿里云千问域名
        changeOrigin: true, // 关键：伪装 Origin 为阿里云域名，绕过 CORS
        rewrite: (path) => path.replace('/qwen-api', ''), // 去掉前缀，拼接正确路径
        headers: {
          'Referer': 'https://dashscope.aliyuncs.com', // 补充 Referer，避免阿里云校验
          'Origin': 'https://dashscope.aliyuncs.com'
        }
      }
    }
  }
})
