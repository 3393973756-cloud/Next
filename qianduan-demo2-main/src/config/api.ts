/**
 * API 配置文件
 * 用于配置与 WisdomSQL 后端系统的连接
 */

// API 基础配置
export const API_CONFIG = {
  // 从环境变量获取 API 基础 URL
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001',
  VERSION: import.meta.env.VITE_API_VERSION || 'v1',

  // 构建 API 端点
  get BASE_API_URL() {
    return `${this.BASE_URL}/api/${this.VERSION}`;
  },

  // 请求配置
  TIMEOUT: 30000, // 30秒超时
  RETRY_ATTEMPTS: 3,

  // Headers
  HEADERS: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
};

// API 端点定义
export const API_ENDPOINTS = {
  // 项目管理
  PROJECTS: {
    LIST: '/projects',
    CREATE: '/projects',
    GET: (id: string) => `/projects/${id}`,
    UPDATE: (id: string) => `/projects/${id}`,
    DELETE: (id: string) => `/projects/${id}`,
  },

  // 需求分析
  ANALYSIS: {
    ANALYZE: '/analysis/analyze',
    EXTRACT_ENTITIES: '/analysis/extract-entities',
    VALIDATE_REQUIREMENT: '/analysis/validate-requirement',
    ENHANCE_REQUIREMENT: '/analysis/enhance-requirement',
  },

  // E-R 模型
  ER_MODEL: {
    GENERATE: '/er-model/generate',
    VALIDATE: '/er-model/validate',
  },

  // SQL 生成
  SQL: {
    GENERATE: '/sql/generate',
    GENERATE_FROM_ER: '/sql/generate-from-er',
    OPTIMIZE: '/sql/optimize',
    VALIDATE: '/sql/validate',
  },

  // Python 代码生成
  PYTHON: {
    GENERATE: '/python/generate',
  },

  // 聊天对话
  CHAT: {
    START: '/chat/start',
    SEND_MESSAGE: (sessionId: string) => `/chat/${sessionId}/message`,
    GET_HISTORY: (sessionId: string) => `/chat/${sessionId}/history`,
    END_SESSION: (sessionId: string) => `/chat/${sessionId}`,
  },

  // 系统
  SYSTEM: {
    HEALTH: '/system/health',
    ROOT: '/',
    DOCS: '/docs',
  },
} as const;

// 请求状态枚举
export enum RequestStatus {
  IDLE = 'idle',
  LOADING = 'loading',
  SUCCESS = 'success',
  ERROR = 'error',
}

// 错误类型定义
export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: any;
}

// 响应类型定义
export interface ApiResponse<T = any> {
  data: T;
  message?: string;
  status: number;
  success: boolean;
}

// 通用请求参数
export interface PaginationParams {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

// 导出配置常量
export const DEFAULT_PAGINATION = {
  PAGE: 1,
  LIMIT: 20,
  DEFAULT_SORT: 'created_at',
  DEFAULT_ORDER: 'desc' as const,
};