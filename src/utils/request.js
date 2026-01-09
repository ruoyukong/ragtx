import axios from 'axios';
import { DIFY_CONFIG } from '../config';

// 创建 Axios 实例：完全匹配你的 curl 配置
const service = axios.create({
  baseURL: DIFY_CONFIG.BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    // 鉴权头：完全匹配你的 curl 格式
    'Authorization': `Bearer ${DIFY_CONFIG.API_KEY}`
  }
});

// 请求拦截器：确保请求格式正确
service.interceptors.request.use(
  (config) => {
    // 确保接口路径拼接正确
    if (config.url && !config.url.startsWith('/')) {
      config.url = '/' + config.url;
    }
    // 核心修复：移除 withCredentials（本地 Dify 无需凭证，消除 CORS credentials 错误）
    // config.withCredentials = true; // 注释/删除这一行
    return config;
  },
  (error) => {
    console.error('请求错误：', error);
    return Promise.reject(new Error(`请求初始化失败：${error.message}`));
  }
);

// 响应拦截器：统一处理返回结果
service.interceptors.response.use(
  (response) => {
    // 直接返回 Dify 原始响应数据
    return response.data;
  },
  (error) => {
    let errMsg = '接口请求失败';
    // 精准错误提示（修复误判）
    if (error.response?.status === 401) {
      errMsg = 'API-Key 错误/失效，请检查配置';
    } else if (error.response?.status === 404) {
      errMsg = '接口路径/数据集ID错误，请核对';
    } else if (error.message.includes('Network Error') && error.message.includes('CORS')) {
      errMsg = 'CORS 跨域错误，请配置 Dify 的跨域响应头'; // 修复误判提示
    } else if (error.message.includes('credentials')) {
      errMsg = 'CORS 凭证错误：请移除 withCredentials 或配置 Dify 的 Access-Control-Allow-Credentials';
    } else if (error.message) {
      errMsg = error.message;
    }
    console.error(`Dify接口错误：${errMsg}`);
    return Promise.reject(new Error(errMsg));
  }
);

export default service;