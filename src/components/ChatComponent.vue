<template>
  <!-- 千问风格聊天界面 -->
  <div class="chat-container">
    <!-- 顶部导航 -->
    <header class="chat-header">
      <h2 class="chat-title">智能图片检索助手</h2>
      <p class="chat-subtitle">支持图片检索/自然语言问答（基于Dify知识库+千问大模型）</p>
    </header>

    <!-- 聊天内容区域 -->
    <div class="chat-content" ref="chatContent">
      <!-- 欢迎语 -->
      <div class="message-item system-message" v-if="chatMessages.length === 0">
        <div class="avatar system-avatar">🤖</div>
        <div class="message-content">
          <div class="message-text">
            你好！我可以帮你：<br>
            1. 检索图片（输入：查找XX图片/XX图片）<br>
            2. 解答任意问题（直接输入问题即可）
          </div>
        </div>
      </div>

      <!-- 聊天记录 -->
      <div 
        class="message-item" 
        :class="msg.role === 'user' ? 'user-message' : 'assistant-message'"
        v-for="(msg, index) in chatMessages" 
        :key="index"
      >
        <div class="avatar" :class="msg.role === 'user' ? 'user-avatar' : 'assistant-avatar'">
          {{ msg.role === 'user' ? '👤' : '🤖' }}
        </div>
        <div class="message-content">
          <!-- 用户消息 -->
          <div class="message-text" v-if="msg.role === 'user'">
            {{ msg.content }}
          </div>

          <!-- 助手消息（支持图片展示） -->
          <div class="message-text" v-if="msg.role === 'assistant'">
            <div v-html="msg.content"></div>
            
            <!-- 图片列表 -->
            <div class="image-grid" v-if="msg.images && msg.images.length">
              <div class="image-item" v-for="(img, imgIndex) in msg.images" :key="imgIndex">
                <img :src="img.url" :alt="`图片${imgIndex+1}`" class="image-preview">
                <p class="image-desc">{{ img.desc || '无描述' }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 加载中 -->
      <div class="message-item assistant-message" v-if="loading">
        <div class="avatar assistant-avatar">🤖</div>
        <div class="message-content">
          <div class="loading-dots">
            <span></span><span></span><span></span>
          </div>
        </div>
      </div>
    </div>

    <!-- 输入区域 -->
    <div class="chat-input-area">
      <textarea
        v-model="inputMessage"
        placeholder="请输入问题（例：查找蛛网图片/什么是人工智能？）..."
        class="input-textarea"
        @keydown.enter.exact="handleSendMessage($event)"
      ></textarea>
      <button 
        class="send-btn"
        :disabled="!inputMessage.trim() || loading"
        @click="handleSendMessage"
      >
        {{ loading ? '发送中...' : '发送' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { queryDataset } from './api/dify';
import { callQwen } from './api/qwen';

// 响应式数据
const inputMessage = ref(''); // 输入框内容
const loading = ref(false); // 加载状态
const chatMessages = ref([]); // 聊天记录
const chatContent = ref(null); // 聊天内容容器（用于滚动到底部）

/**
 * 解析图片链接和描述（优化版正则）
 * @param {Object} result - Dify返回结果
 * @returns {Array} 图片列表
 */
const parseImageResult = (result) => {
  const images = [];
  if (result?.records && Array.isArray(result.records)) {
    result.records.forEach(item => {
      const content = item?.segment?.content || item?.content || '';
      if (content) {
        // 精准匹配URL（终止符：; / ;description: / 空格 / 行尾）
        const urlMatch = content.match(/https?:\/\/[^\s;]+?(?=;|;description:|\s|$)/);
        if (urlMatch) {
          const pureUrl = urlMatch[0];
          // 提取描述（清理URL和多余分隔符）
          const desc = content
            .replace(pureUrl, '')
            .replace(/^;description:/, '')
            .replace(/^;/, '')
            .trim() || '无描述';
          
          images.push({ url: pureUrl, desc });
        }
      }
    });
  }
  return images;
};

/**
 * 判断是否为图片检索请求
 * @param {string} message - 用户输入
 * @returns {boolean} 是否为图片检索
 */
const isImageSearch = (message) => {
  const keywords = ['查找', '图片', '检索图片'];
  return keywords.some(keyword => message.includes(keyword));
};

/**
 * 格式化千问回答（支持换行/列表）
 * @param {string} text - 千问原始回答
 * @returns {string} 格式化后的HTML文本
 */
const formatAnswer = (text) => {
  return text
    .replace(/\n/g, '<br>')
    .replace(/(\d+)\./g, '<br>$1.')
    .replace(/\*([^*]+)\*/g, '<strong>$1</strong>')
    // 移除多余的#和*符号
    .replace(/#+/g, '')
    .replace(/\*+/g, '');
};

/**
 * 发送消息处理逻辑
 * @param {Event} e - 键盘事件（可选）
 */
const handleSendMessage = async (e) => {
  // 阻止回车默认行为
  if (e) e.preventDefault();
  
  const message = inputMessage.value.trim();
  if (!message || loading.value) return;

  // 添加用户消息到聊天记录
  chatMessages.value.push({
    role: 'user',
    content: message
  });

  // 清空输入框
  inputMessage.value = '';

  // 标记加载状态
  loading.value = true;

  try {
    let assistantContent = '';
    let images = [];

    // 1. 图片检索请求（调用Dify+千问）
    if (isImageSearch(message)) {
      // 调用Dify知识库
      const difyResult = await queryDataset(message);
      // 解析图片
      images = parseImageResult(difyResult);
      
      // 调用千问生成回答（传入图片信息）
      const qwenAnswer = await callQwen(images, message);
      assistantContent = formatAnswer(qwenAnswer);
    } 
    // 2. 普通问答（直接调用千问）
    else {
      const qwenAnswer = await callQwen([], message);
      assistantContent = formatAnswer(qwenAnswer);
    }

    // 添加助手消息到聊天记录
    chatMessages.value.push({
      role: 'assistant',
      content: assistantContent,
      images: images
    });

  } catch (error) {
    // 错误处理
    chatMessages.value.push({
      role: 'assistant',
      content: `❌ 处理失败：${error.message}<br>请检查：<br>1. Dify/千问API配置<br>2. 网络连接`,
      images: []
    });
  } finally {
    loading.value = false;
    // 滚动到底部
    nextTick(() => {
      if (chatContent.value) {
        chatContent.value.scrollTop = chatContent.value.scrollHeight;
      }
    });
  }
};

// 监听聊天记录变化，自动滚动到底部
watch(chatMessages, () => {
  nextTick(() => {
    if (chatContent.value) {
      chatContent.value.scrollTop = chatContent.value.scrollHeight;
    }
  });
});

// 辅助函数：nextTick（兼容Vue3）
const nextTick = (fn) => {
  Promise.resolve().then(fn);
};
</script>

<style scoped>

/* 全局样式重置 */

* {

  margin: 0;

  padding: 0;

  box-sizing: border-box;

  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;

}


/* 聊天容器 */

.chat-container {

  width: 100%;

  max-width: 1200px;

  height: 100vh;

  margin: 0 auto;

  display: flex;

  flex-direction: column;

  background-color: #f1f5f9;

  border-radius: 16px;

  overflow: hidden;

  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);

}


/* 顶部导航 */

.chat-header {

  padding: 24px 32px;

  background: linear-gradient(135deg, #3b82f6, #2563eb);

  color: white;

  text-align: center;

  border-bottom: 1px solid rgba(255, 255, 255, 0.1);

}


.chat-title {

  font-size: 24px;

  font-weight: 700;

  margin-bottom: 8px;

}


.chat-subtitle {

  font-size: 14px;

  opacity: 0.9;

}


/* 聊天内容区域 */

.chat-content {

  flex: 1;

  padding: 24px;

  overflow-y: auto;

  background-color: #f1f5f9;

  display: flex;

  flex-direction: column;

  gap: 16px;

}


/* 消息项通用 */

.message-item {

  display: flex;

  align-items: flex-start;

  margin-bottom: 16px;

  gap: 8px;

}


.avatar {

  width: 40px;

  height: 40px;

  border-radius: 50%;

  display: flex;

  align-items: center;

  justify-content: center;

  font-size: 18px;

  flex-shrink: 0;

}


.user-avatar {

  background-color: #3b82f6;

  color: white;

}


.assistant-avatar {

  background-color: #e5e7eb;

  color: #374151;

}


.system-avatar {

  background-color: #f59e0b;

  color: white;

}


.message-content {

  padding: 12px 16px;

  border-radius: 12px;

  line-height: 1.5;

  font-size: 14px;

  word-wrap: break-word;

  flex-shrink: 0;

  min-width: 40px;

  max-width: 80%;

}


/* 用户消息：靠右，头像在右 */

.user-message {

  flex-direction: row-reverse;

  justify-content: flex-end;

}


.user-message .message-content {

  background-color: #3b82f6;

  color: white;

  margin-left: auto;

}


/* 助手消息：靠左，头像在左 */

.assistant-message .message-content {

  background-color: white;

  color: #111827;

  border: 1px solid #e5e7eb;

  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

}


/* 系统消息 */

.system-message .message-content {

  background-color: #fef3c7;

  color: #92400e;

  border: 1px solid #fcd34d;

}


/* 加载动画 */

.loading-dots {

  display: flex;

  gap: 4px;

  color: #9ca3af;

}


.loading-dots span {

  width: 8px;

  height: 8px;

  border-radius: 50%;

  background-color: #9ca3af;

  animation: loading 1.2s infinite ease-in-out;

}

.loading-dots span:nth-child(2) { animation-delay: 0.2s; }

.loading-dots span:nth-child(3) { animation-delay: 0.4s; }


@keyframes loading {

  0%, 100% { transform: scale(0.8); opacity: 0.5; }

  50% { transform: scale(1.2); opacity: 1; }

}


/* 图片网格 */

.image-grid {

  display: grid;

  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));

  gap: 12px;

  margin-top: 12px;

  padding-top: 8px;

  border-top: 1px dashed #e5e7eb;

}


.image-item {

  border: 1px solid #e5e7eb;

  border-radius: 8px;

  overflow: hidden;

  transition: box-shadow 0.2s;

}

.image-item:hover { box-shadow: 0 4px 6px rgba(0,0,0,0.1); }


.image-preview {

  width: 100%;

  height: 150px;

  object-fit: cover;

}


.image-desc {

  padding: 8px 12px;

  font-size: 12px;

  color: #4b5563;

  background-color: #f9fafb;

}


/* 输入区域 */

.chat-input-area {

  padding: 16px 24px;

  background-color: white;

  border-top: 1px solid #e5e7eb;

  display: flex;

  gap: 12px;

  align-items: center;

  box-shadow: 0 -2px 10px rgba(0,0,0,0.05);

}


.input-textarea {

  flex: 1;

  padding: 12px 16px;

  border: 1px solid #e5e7eb;

  border-radius: 8px;

  resize: none;

  font-size: 14px;

  line-height: 1.5;

  min-height: 44px;

  max-height: 100px;

}


.input-textarea:focus {

  outline: none;

  border-color: #3b82f6;

  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1);

}


.send-btn {

  padding: 0 24px;

  background-color: #3b82f6;

  color: white;

  border: none;

  border-radius: 8px;

  font-size: 14px;

  font-weight: 500;

  cursor: pointer;

  transition: background-color 0.2s;

}

.send-btn:disabled { background-color: #9ca3af; cursor: not-allowed; }

.send-btn:hover:not(:disabled) { background-color: #2563eb; }


/* 滚动条 */

.chat-content::-webkit-scrollbar {

  width: 6px;

}

.chat-content::-webkit-scrollbar-track {

  background: #f1f5f9;

  border-radius: 3px;

}

.chat-content::-webkit-scrollbar-thumb {

  background: #d1d5db;

  border-radius: 3px;

}

.chat-content::-webkit-scrollbar-thumb:hover {

  background: #9ca3af;

}

</style>

