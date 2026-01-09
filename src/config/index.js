export const DIFY_CONFIG = {
  BASE_URL: 'http://localhost',
  DATASET_ID: '6a77c1ac-80b5-44ea-b636-854eeb0dd96c',
  API_KEY: 'dataset-DPmwIVjul2zR16utU9L1LZHo',
  // 合理值：1-20（推荐5）
  TOP_K: 5,
  // 合理值：0-1（推荐0.5）
  SCORE_THRESHOLD: 0.5,
  QWEN_PROMPT: `请整理以下图片召回结果，输出格式要求：
1. 首先说明找到的图片数量；
2. 列出每张图片的URL和对应的详细描述；
3. 语言简洁易懂，分点展示；
4. 只返回整理后的文本，不要多余内容。
召回结果：{{RECALL_RESULT}}`,
 // 千问配置（重点替换成你的阿里云 Key）
  QWEN_CONFIG: {
    API_KEY: 'sk-a885c42a8e224ea7b47abffb85caca85', // 核心：这里填你自己的！
    MODEL: 'qwen-turbo', // 推荐用轻量版，免费/低成本，足够满足图片回答需求
    URL: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation' // 固定地址，无需改
  }
};
