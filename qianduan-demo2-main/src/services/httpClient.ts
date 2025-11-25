/**
 * HTTP 客户端封装
 * 基于 axios 实现的统一 HTTP 请求客户端
 */

import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  AxiosError
} from 'axios';
import { API_CONFIG, ApiError, ApiResponse } from '../config/api';

/**
 * 创建 Axios 实例
 */
const createHttpClient = (): AxiosInstance => {
  const instance = axios.create({
    baseURL: API_CONFIG.BASE_API_URL,
    timeout: API_CONFIG.TIMEOUT,
    headers: API_CONFIG.HEADERS,
  });

  // 请求拦截器
  instance.interceptors.request.use(
    (config) => {
      // 添加请求时间戳
      config.metadata = { startTime: new Date() };

      // 添加认证 token（如果存在）
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      // 开发环境下打印请求信息
      if (import.meta.env.VITE_DEBUG === 'true') {
        console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`, {
          params: config.params,
          data: config.data,
        });
      }

      return config;
    },
    (error: AxiosError) => {
      console.error('❌ Request Error:', error);
      return Promise.reject(error);
    }
  );

  // 响应拦截器
  instance.interceptors.response.use(
    (response: AxiosResponse) => {
      // 计算请求耗时
      const endTime = new Date();
      const duration = endTime.getTime() - response.config.metadata?.startTime?.getTime();

      // 开发环境下打印响应信息
      if (import.meta.env.VITE_DEBUG === 'true') {
        console.log(`✅ API Response: ${response.config.method?.toUpperCase()} ${response.config.url}`, {
          status: response.status,
          duration: `${duration}ms`,
          data: response.data,
        });
      }

      return response;
    },
    (error: AxiosError) => {
      // 统一错误处理
      const apiError: ApiError = {
        message: error.message || '请求失败',
        status: error.response?.status,
        code: error.code,
        details: error.response?.data,
      };

      // 开发环境下打印错误信息
      if (import.meta.env.VITE_DEBUG === 'true') {
        console.error('❌ API Error:', {
          url: error.config?.url,
          method: error.config?.method,
          status: error.response?.status,
          message: error.message,
          details: error.response?.data,
        });
      }

      // 特殊状态码处理
      if (error.response?.status === 401) {
        // 未授权，清除 token 并跳转登录
        localStorage.removeItem('auth_token');
        window.location.href = '/login';
      }

      return Promise.reject(apiError);
    }
  );

  return instance;
};

// 创建单例实例
export const httpClient = createHttpClient();

/**
 * 通用请求方法
 */
export class HttpClientService {
  /**
   * GET 请求
   */
  static async get<T = any>(
    url: string,
    params?: Record<string, any>,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> {
    try {
      const response = await httpClient.get<ApiResponse<T>>(url, {
        params,
        ...config,
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * POST 请求
   */
  static async post<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> {
    try {
      const response = await httpClient.post<ApiResponse<T>>(url, data, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * PUT 请求
   */
  static async put<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> {
    try {
      const response = await httpClient.put<ApiResponse<T>>(url, data, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * DELETE 请求
   */
  static async delete<T = any>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> {
    try {
      const response = await httpClient.delete<ApiResponse<T>>(url, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * PATCH 请求
   */
  static async patch<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> {
    try {
      const response = await httpClient.patch<ApiResponse<T>>(url, data, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * 文件上传
   */
  static async upload<T = any>(
    url: string,
    formData: FormData,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> {
    try {
      const response = await httpClient.post<ApiResponse<T>>(url, formData, {
        ...config,
        headers: {
          'Content-Type': 'multipart/form-data',
          ...config?.headers,
        },
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * 错误处理
   */
  private static handleError(error: any): ApiError {
    if (error.response) {
      // 服务器响应错误
      return {
        message: error.response.data?.detail || error.response.data?.message || '服务器错误',
        status: error.response.status,
        code: error.code,
        details: error.response.data,
      };
    } else if (error.request) {
      // 网络错误
      return {
        message: '网络连接失败，请检查网络设置',
        code: 'NETWORK_ERROR',
      };
    } else {
      // 其他错误
      return {
        message: error.message || '未知错误',
        code: error.code,
      };
    }
  }

  /**
   * 重试机制
   */
  static async retry<T>(
    requestFn: () => Promise<T>,
    attempts: number = API_CONFIG.RETRY_ATTEMPTS
  ): Promise<T> {
    let lastError: any;

    for (let i = 0; i < attempts; i++) {
      try {
        return await requestFn();
      } catch (error) {
        lastError = error;

        // 如果是最后一次尝试，直接抛出错误
        if (i === attempts - 1) {
          throw error;
        }

        // 等待一段时间后重试
        await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
      }
    }

    throw lastError;
  }
}

/**
 * 取消请求的工具
 */
export class RequestCanceler {
  private static cancelTokens = new Map<string, AbortController>();

  /**
   * 创建取消令牌
   */
  static createToken(key: string): AbortController {
    // 如果已存在，先取消
    if (this.cancelTokens.has(key)) {
      this.cancelToken(key);
    }

    const controller = new AbortController();
    this.cancelTokens.set(key, controller);
    return controller;
  }

  /**
   * 取消请求
   */
  static cancelToken(key: string): void {
    const controller = this.cancelTokens.get(key);
    if (controller) {
      controller.abort();
      this.cancelTokens.delete(key);
    }
  }

  /**
   * 清除所有令牌
   */
  static clearAllTokens(): void {
    this.cancelTokens.forEach((controller) => {
      controller.abort();
    });
    this.cancelTokens.clear();
  }
}

// 扩展 AxiosRequestConfig 类型以支持 metadata
declare module 'axios' {
  interface AxiosRequestConfig {
    metadata?: {
      startTime?: Date;
    };
  }
}

export default HttpClientService;