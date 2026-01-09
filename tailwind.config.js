/** @type {import('tailwindcss').Config} */
export default {
  // 关键：指定Tailwind要扫描的文件（确保样式能生效）
  content: [
    "./index.html",          // 根目录的index.html
    "./src/**/*.{vue,js}",   // src下所有vue/js文件
  ],
  // 自定义样式（匹配Dify/大模型界面风格）
  theme: {
    extend: {
      colors: {
        primary: '#4299e1', // Dify主色调（蓝色）
        secondary: '#38b2ac', // AI助手色调（青绿色）
        neutral: {
          100: '#f7f8fa',
          200: '#e5e7eb',
          300: '#94a3b8',
          800: '#2d3748',
        }
      },
    },
  },
  plugins: [],
}
