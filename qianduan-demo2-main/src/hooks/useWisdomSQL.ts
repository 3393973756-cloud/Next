/**
 * WisdomSQL React Hook
 * 提供 WisdomSQL API 的 React Hook 封装
 */

import { useState, useEffect, useCallback } from 'react';
import { RequestState } from '../types/api';
import WisdomSQLService, { SystemService } from '../services/wisdomsqlService';
import type { Project, GenerationResponse, ERModel, DatabaseSchema, PythonCodeResponse } from '../types/api';

/**
 * 通用 API Hook 配置
 */
interface UseApiConfig<T> {
  immediate?: boolean; // 是否立即执行
  onSuccess?: (data: T) => void;
  onError?: (error: any) => void;
  retryCount?: number;
}

/**
 * 通用 API Hook 返回值
 */
interface UseApiResult<T> {
  data: T | null;
  loading: boolean;
  error: any;
  status: RequestState;
  execute: (...args: any[]) => Promise<T | null>;
  reset: () => void;
  refetch: () => Promise<T | null>;
}

/**
 * 创建通用 API Hook
 */
function createApiHook<T>(
  apiFunction: (...args: any[]) => Promise<T>,
  config?: UseApiConfig<T>
) {
  return (...args: any[]): UseApiResult<T> => {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<any>(null);
    const [status, setStatus] = useState<RequestState>('idle');

    const execute = useCallback(async (...executeArgs: any[]) => {
      try {
        setLoading(true);
        setStatus('loading');
        setError(null);

        const result = await apiFunction(...executeArgs);
        setData(result);
        setStatus('success');
        config?.onSuccess?.(result);
        return result;
      } catch (err) {
        setError(err);
        setStatus('error');
        config?.onError?.(err);
        return null;
      } finally {
        setLoading(false);
      }
    }, [apiFunction, config]);

    const reset = useCallback(() => {
      setData(null);
      setLoading(false);
      setError(null);
      setStatus('idle');
    }, []);

    const refetch = useCallback(async () => {
      return await execute(...args);
    }, [execute, args]);

    // 立即执行
    useEffect(() => {
      if (config?.immediate && args.length > 0) {
        execute(...args);
      }
    }, []);

    return {
      data,
      loading,
      error,
      status,
      execute,
      reset,
      refetch,
    };
  };
}

/**
 * 系统连接状态 Hook
 */
export function useSystemConnection() {
  const [connectionStatus, setConnectionStatus] = useState<{
    connected: boolean;
    checking: boolean;
    error?: string;
    latency?: number;
  }>({
    connected: false,
    checking: true,
  });

  const checkConnection = useCallback(async () => {
    setConnectionStatus(prev => ({ ...prev, checking: true }));

    try {
      const result = await SystemService.checkConnection();
      setConnectionStatus({
        connected: result.connected,
        checking: false,
        error: result.error,
        latency: result.latency,
      });
    } catch (error) {
      setConnectionStatus({
        connected: false,
        checking: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }, []);

  useEffect(() => {
    checkConnection();

    // 每30秒检查一次连接状态
    const interval = setInterval(checkConnection, 30000);

    return () => clearInterval(interval);
  }, [checkConnection]);

  return {
    ...connectionStatus,
    checkConnection,
  };
}

/**
 * 项目管理 Hooks
 */
export const useProjects = createApiHook(
  () => WisdomSQLService.Project.getProjects(),
  { immediate: true }
);

export const useCreateProject = createApiHook(
  (projectData: Partial<Project>) => WisdomSQLService.Project.createProject(projectData)
);

export const useProject = createApiHook(
  (id: string) => WisdomSQLService.Project.getProject(id)
);

/**
 * 需求分析 Hooks
 */
export const useAnalyzeRequirement = createApiHook(
  (request: { user_input: string; context?: string }) =>
    WisdomSQLService.Analysis.analyzeRequirement(request)
);

export const useExtractEntities = createApiHook(
  (userInput: string) => WisdomSQLService.Analysis.extractEntities(userInput)
);

export const useValidateRequirement = createApiHook(
  (userInput: string) => WisdomSQLService.Analysis.validateRequirement(userInput)
);

/**
 * E-R 模型 Hooks
 */
export const useGenerateERModel = createApiHook(
  (entities: any[], relationships: any[], name?: string) =>
    WisdomSQLService.ERModel.generateERModel(entities, relationships, name)
);

export const useValidateERModel = createApiHook(
  (erModel: ERModel) => WisdomSQLService.ERModel.validateERModel(erModel)
);

/**
 * SQL 生成 Hooks
 */
export const useGenerateSQL = createApiHook(
  (tables: any[], dbName?: string) =>
    WisdomSQLService.SQL.generateSQL(tables, dbName)
);

export const useGenerateSQLFromERModel = createApiHook(
  (erModel: ERModel, dbName?: string) =>
    WisdomSQLService.SQL.generateSQLFromERModel(erModel, dbName)
);

/**
 * Python 代码生成 Hooks
 */
export const useGeneratePythonCode = createApiHook(
  (databaseSchema: DatabaseSchema, options?: any) =>
    WisdomSQLService.Python.generatePythonCode(databaseSchema, options)
);

/**
 * 聊天对话 Hooks
 */
export const useStartChatSession = createApiHook(
  (projectId?: string) => WisdomSQLService.Chat.startChatSession(projectId)
);

export const useSendMessage = createApiHook(
  (request: { message: string; session_id: string; context?: any }) =>
    WisdomSQLService.Chat.sendMessage(request)
);

/**
 * 完整项目生成 Hook
 */
export function useGenerateProjectFromRequirement() {
  const [data, setData] = useState<{
    project: Project;
    analysis: GenerationResponse;
    erModel: ERModel;
    databaseSchema: DatabaseSchema;
    pythonCode: PythonCodeResponse;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);
  const [status, setStatus] = useState<RequestState>('idle');

  const generateProject = useCallback(async (
    userRequirement: string,
    projectName?: string
  ) => {
    try {
      setLoading(true);
      setStatus('loading');
      setError(null);

      const result = await WisdomSQLService.generateProjectFromRequirement(
        userRequirement,
        projectName
      );

      setData(result);
      setStatus('success');
      return result;
    } catch (err) {
      setError(err);
      setStatus('error');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setData(null);
    setLoading(false);
    setError(null);
    setStatus('idle');
  }, []);

  return {
    data,
    loading,
    error,
    status,
    generateProject,
    reset,
  };
}

/**
 * 智能建议 Hook
 */
export function useIntelligentSuggestions() {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const getSuggestions = useCallback(async (context: {
    currentStep: string;
    userInput?: string;
    projectData?: any;
  }) => {
    try {
      setLoading(true);

      // 这里可以调用 AI 服务获取智能建议
      // 暂时返回基于规则的建议
      const stepSuggestions = {
        requirement: [
          '详细描述业务场景和用户需求',
          '说明数据实体和它们之间的关系',
          '提及需要支持的功能和操作',
        ],
        design: [
          '考虑数据类型和约束条件',
          '规划索引以提高查询性能',
          '考虑数据的一致性和完整性',
        ],
        implementation: [
          '选择合适的技术栈',
          '考虑代码的可维护性',
          '添加必要的错误处理',
        ],
      };

      const stepKey = context.currentStep as keyof typeof stepSuggestions;
      setSuggestions(stepSuggestions[stepKey] || []);
    } catch (error) {
      console.error('获取建议失败:', error);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    suggestions,
    loading,
    getSuggestions,
  };
}

/**
 * 实时验证 Hook
 */
export function useRealTimeValidation() {
  const [validations, setValidations] = useState<Record<string, any>>({});
  const [validating, setValidating] = useState<Record<string, boolean>>({});

  const validateRequirement = useCallback(async (userInput: string, field: string = 'requirement') => {
    try {
      setValidating(prev => ({ ...prev, [field]: true }));

      const result = await WisdomSQLService.Analysis.validateRequirement(userInput);

      setValidations(prev => ({
        ...prev,
        [field]: {
          valid: result.valid,
          suggestions: result.suggestions,
          timestamp: Date.now(),
        },
      }));

      return result;
    } catch (error) {
      setValidations(prev => ({
        ...prev,
        [field]: {
          valid: false,
          error: error instanceof Error ? error.message : 'Validation failed',
          timestamp: Date.now(),
        },
      }));
      return { valid: false, error };
    } finally {
      setValidating(prev => ({ ...prev, [field]: false }));
    }
  }, []);

  const validateERModel = useCallback(async (erModel: ERModel, field: string = 'erModel') => {
    try {
      setValidating(prev => ({ ...prev, [field]: true }));

      const result = await WisdomSQLService.ERModel.validateERModel(erModel);

      setValidations(prev => ({
        ...prev,
        [field]: {
          valid: result.valid,
          issues: result.issues,
          suggestions: result.suggestions,
          timestamp: Date.now(),
        },
      }));

      return result;
    } catch (error) {
      setValidations(prev => ({
        ...prev,
        [field]: {
          valid: false,
          error: error instanceof Error ? error.message : 'Validation failed',
          timestamp: Date.now(),
        },
      }));
      return { valid: false, error };
    } finally {
      setValidating(prev => ({ ...prev, [field]: false }));
    }
  }, []);

  return {
    validations,
    validating,
    validateRequirement,
    validateERModel,
  };
}

export default {
  useSystemConnection,
  useProjects,
  useCreateProject,
  useProject,
  useAnalyzeRequirement,
  useExtractEntities,
  useValidateRequirement,
  useGenerateERModel,
  useValidateERModel,
  useGenerateSQL,
  useGenerateSQLFromERModel,
  useGeneratePythonCode,
  useStartChatSession,
  useSendMessage,
  useGenerateProjectFromRequirement,
  useIntelligentSuggestions,
  useRealTimeValidation,
};