import request from '../utils/request';
import { DIFY_CONFIG } from '../config';

// 仅保留检索接口（核心需求）
export const queryDataset = (query) => {
  return request.post(`/v1/datasets/${DIFY_CONFIG.DATASET_ID}/retrieve`, {
    "query": query,
    "retrieval_model": {
      "search_method": "semantic_search",
      "reranking_enable": false,
      "top_k": DIFY_CONFIG.TOP_K,
      "score_threshold_enabled": true,
      "score_threshold": DIFY_CONFIG.SCORE_THRESHOLD,
      "weights": {},
      "metadata_filtering_conditions": {
        "logical_operator": "and",
        "conditions": []
      }
    }
  });
};

// 完全删除 formatResultByQwen 函数（无需生成接口）
