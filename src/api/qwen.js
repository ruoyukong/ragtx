import axios from 'axios';
import { DIFY_CONFIG } from '../config';

/**
 * 调用千问大模型（支持图片检索 & 普通问答）
 * @param {Array} imageList - 解析后的图片列表（可为空）
 * @param {string} query - 用户问题
 * @returns {Promise<string>} 千问回答
 */
export const callQwen = async (imageList, query) => {
  let messages;

  if (imageList && imageList.length > 0) {
    // 🖼️ 图片检索模式
    const prompt = `
请你基于以下图片检索结果，回答用户的问题："${query}"
要求：
1. 先说明找到的图片数量；
2. 逐一描述每张图片的内容；
3. 给出每张图片的可访问链接；
4. 语言自然、友好，分点展示。

图片检索结果：
${imageList.map((img, i) => `
${i+1}. 图片链接：${img.url}
   图片描述：${img.desc}
`).join('')}
    `.trim();

    messages = [{ role: 'user', content: prompt }];
  } else {
    // 💬 普通问答模式（不提图片！）
    messages = [{ role: 'user', content: query }];
  }

  try {
    const response = await axios.post(
      '/qwen-api/api/v1/services/aigc/text-generation/generation',
      {
        model: DIFY_CONFIG.QWEN_CONFIG.MODEL,
        input: { messages },
        parameters: {
          result_format: 'text',
          temperature: 0.7,
          top_p: 0.8
        }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${DIFY_CONFIG.QWEN_CONFIG.API_KEY}`
        },
        timeout: 10000
      }
    );

    if (response.data?.output?.text) {
      return response.data.output.text;
    } else {
      throw new Error('千问 API 返回格式异常');
    }
  } catch (error) {
    console.error('千问调用失败：', error);

    // 降级处理：区分有无图片
    if (imageList && imageList.length > 0) {
      return `找到 ${imageList.length} 张相关图片：
${imageList.map((img, i) => `${i+1}. 描述：${img.desc}\n   图片地址：${img.url}`).join('\n')}`;
    } else {
      return `抱歉，我暂时无法回答“${query}”。请稍后再试。`;
    }
  }
};