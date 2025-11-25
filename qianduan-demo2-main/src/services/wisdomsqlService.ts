/**
 * WisdomSQL API 服务
 * 封装所有与 WisdomSQL 后端系统的交互
 */

import { HttpClientService } from './httpClient';
import { API_ENDPOINTS } from '../config/api';
import type {
  Project,
  UserRequest,
  GenerationResponse,
  Entity,
  Relationship,
  ERModel,
  DatabaseSchema,
  TableSchema,
  PythonCodeOptions,
  PythonCodeResponse,
  ChatSession,
  ChatRequest,
  ChatResponse,
  PaginatedResponse,
  PaginationParams,
} from '../types/api';

/**
 * 项目管理服务
 */
export class ProjectService {
  /**
   * 获取项目列表
   */
  static async getProjects(params?: PaginationParams): Promise<PaginatedResponse<Project>> {
    return await HttpClientService.get(API_ENDPOINTS.PROJECTS.LIST, params);
  }

  /**
   * 创建项目
   */
  static async createProject(projectData: Partial<Project>): Promise<Project> {
    return await HttpClientService.post(API_ENDPOINTS.PROJECTS.CREATE, projectData);
  }

  /**
   * 获取项目详情
   */
  static async getProject(id: string): Promise<Project> {
    return await HttpClientService.get(API_ENDPOINTS.PROJECTS.GET(id));
  }

  /**
   * 更新项目
   */
  static async updateProject(id: string, projectData: Partial<Project>): Promise<Project> {
    return await HttpClientService.put(API_ENDPOINTS.PROJECTS.UPDATE(id), projectData);
  }

  /**
   * 删除项目
   */
  static async deleteProject(id: string): Promise<void> {
    return await HttpClientService.delete(API_ENDPOINTS.PROJECTS.DELETE(id));
  }
}

/**
 * 需求分析服务
 */
export class AnalysisService {
  /**
   * 分析用户需求
   */
  static async analyzeRequirement(request: UserRequest): Promise<GenerationResponse> {
    return await HttpClientService.post(API_ENDPOINTS.ANALYSIS.ANALYZE, request);
  }

  /**
   * 提取实体
   */
  static async extractEntities(userInput: string): Promise<{ entities: Entity[] }> {
    return await HttpClientService.post(API_ENDPOINTS.ANALYSIS.EXTRACT_ENTITIES, {
      user_input: userInput,
    });
  }

  /**
   * 验证需求完整性
   */
  static async validateRequirement(userInput: string): Promise<{ valid: boolean; suggestions?: string[] }> {
    return await HttpClientService.post(API_ENDPOINTS.ANALYSIS.VALIDATE_REQUIREMENT, {
      user_input: userInput,
    });
  }

  /**
   * 增强用户需求
   */
  static async enhanceRequirement(userInput: string, focusArea: string = 'general'): Promise<{ enhanced_requirement: string; improvements: string[] }> {
    return await HttpClientService.post(API_ENDPOINTS.ANALYSIS.ENHANCE_REQUIREMENT, {
      user_input: userInput,
      focus_area: focusArea,
    });
  }
}

/**
 * E-R 模型服务
 */
export class ERModelService {
  /**
   * 生成 E-R 模型
   */
  static async generateERModel(
    entities: Entity[],
    relationships: Relationship[],
    name: string = '数据库设计'
  ): Promise<ERModel> {
    return await HttpClientService.post(API_ENDPOINTS.ER_MODEL.GENERATE, {
      entities,
      relationships,
      name,
    });
  }

  /**
   * 验证 E-R 模型
   */
  static async validateERModel(erModel: ERModel): Promise<{ valid: boolean; issues?: string[]; suggestions?: string[] }> {
    return await HttpClientService.post(API_ENDPOINTS.ER_MODEL.VALIDATE, erModel);
  }
}

/**
 * SQL 生成服务
 */
export class SQLService {
  /**
   * 生成 SQL 语句
   */
  static async generateSQL(
    tables: TableSchema[],
    dbName: string = 'generated_db'
  ): Promise<DatabaseSchema> {
    return await HttpClientService.post(API_ENDPOINTS.SQL.GENERATE, {
      tables,
      db_name: dbName,
    });
  }

  /**
   * 从 E-R 模型生成 SQL
   */
  static async generateSQLFromERModel(
    erModel: ERModel,
    dbName: string = 'generated_db'
  ): Promise<DatabaseSchema> {
    return await HttpClientService.post(API_ENDPOINTS.SQL.GENERATE_FROM_ER, {
      er_model: erModel,
      db_name: dbName,
    });
  }

  /**
   * 优化 SQL 语句
   */
  static async optimizeSQL(sqlStatements: string[]): Promise<{ optimized_sql: string[]; improvements: string[] }> {
    return await HttpClientService.post(API_ENDPOINTS.SQL.OPTIMIZE, {
      sql_statements: sqlStatements,
    });
  }

  /**
   * 验证 SQL 语句
   */
  static async validateSQL(sqlStatements: string[]): Promise<{ valid: boolean; errors?: string[] }> {
    return await HttpClientService.post(API_ENDPOINTS.SQL.VALIDATE, {
      sql_statements: sqlStatements,
    });
  }
}

/**
 * Python 代码生成服务
 */
export class PythonCodeService {
  /**
   * 生成 Python 应用代码
   */
  static async generatePythonCode(
    databaseSchema: DatabaseSchema,
    options?: PythonCodeOptions
  ): Promise<PythonCodeResponse> {
    return await HttpClientService.post(API_ENDPOINTS.PYTHON.GENERATE, {
      database_schema: databaseSchema,
      options: options || {},
    });
  }
}

/**
 * 聊天对话服务
 */
export class ChatService {
  /**
   * 开始聊天会话
   */
  static async startChatSession(projectId?: string): Promise<ChatSession> {
    return await HttpClientService.post(API_ENDPOINTS.CHAT.START, {
      project_id: projectId,
    });
  }

  /**
   * 发送消息
   */
  static async sendMessage(request: ChatRequest): Promise<ChatResponse> {
    return await HttpClientService.post(API_ENDPOINTS.CHAT.SEND_MESSAGE(request.session_id), request);
  }

  /**
   * 获取聊天历史
   */
  static async getChatHistory(sessionId: string): Promise<{ messages: ChatMessage[] }> {
    return await HttpClientService.get(API_ENDPOINTS.CHAT.GET_HISTORY(sessionId));
  }

  /**
   * 结束聊天会话
   */
  static async endChatSession(sessionId: string): Promise<void> {
    return await HttpClientService.delete(API_ENDPOINTS.CHAT.END_SESSION(sessionId));
  }
}

/**
 * 系统服务
 */
export class SystemService {
  /**
   * 健康检查
   */
  static async healthCheck(): Promise<{ status: string; service: string }> {
    return await HttpClientService.get(API_ENDPOINTS.SYSTEM.HEALTH);
  }

  /**
   * 获取系统信息
   */
  static async getSystemInfo(): Promise<{ message: string; version: string; docs: string }> {
    return await HttpClientService.get(API_ENDPOINTS.SYSTEM.ROOT);
  }

  /**
   * 检查 API 连接状态
   */
  static async checkConnection(): Promise<{ connected: boolean; latency?: number; error?: string }> {
    try {
      const startTime = Date.now();
      await this.healthCheck();
      const endTime = Date.now();

      return {
        connected: true,
        latency: endTime - startTime,
      };
    } catch (error) {
      return {
        connected: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

/**
 * 综合服务类 - 整合所有服务
 */
export class WisdomSQLService {
  // 导出所有服务
  static readonly Project = ProjectService;
  static readonly Analysis = AnalysisService;
  static readonly ERModel = ERModelService;
  static readonly SQL = SQLService;
  static readonly Python = PythonCodeService;
  static readonly Chat = ChatService;
  static readonly System = SystemService;

  /**
   * 一键生成完整项目 - 从需求到代码
   */
  static async generateProjectFromRequirement(
    userRequirement: string,
    projectName?: string
  ): Promise<{
    project: Project;
    analysis: GenerationResponse;
    erModel: ERModel;
    databaseSchema: DatabaseSchema;
    pythonCode: PythonCodeResponse;
  }> {
    try {
      // 1. 分析需求
      const analysis = await this.Analysis.analyzeRequirement({
        user_input: userRequirement,
      });

      if (!analysis.success || !analysis.data) {
        throw new Error('需求分析失败');
      }

      // 2. 生成 E-R 模型
      const erModel = await this.ERModel.generateERModel(
        analysis.data.entities,
        analysis.data.relationships,
        projectName || '智能生成项目'
      );

      // 3. 生成 SQL
      const databaseSchema = await this.SQL.generateSQLFromERModel(erModel);

      // 4. 生成 Python 代码
      const pythonCode = await this.Python.generatePythonCode(databaseSchema, {
        framework: 'fastapi',
        orm: 'sqlalchemy',
        include_crud: true,
        include_api_docs: true,
        output_format: 'module_structure',
      });

      // 5. 创建项目
      const project = await this.Project.createProject({
        name: projectName || '智能生成项目',
        description: `基于需求: ${userRequirement}`,
        requirements: userRequirement,
        database_schema: databaseSchema,
        er_model: erModel,
        status: 'active',
      });

      return {
        project,
        analysis,
        erModel,
        databaseSchema,
        pythonCode,
      };
    } catch (error) {
      console.error('项目生成失败:', error);
      throw error;
    }
  }

  /**
   * 批量操作 - 批量创建项目
   */
  static async batchCreateProjects(
    requirements: string[]
  ): Promise<{ results: any[]; errors: any[] }> {
    const results = [];
    const errors = [];

    for (let i = 0; i < requirements.length; i++) {
      try {
        const result = await this.generateProjectFromRequirement(
          requirements[i],
          `项目 ${i + 1}`
        );
        results.push(result);
      } catch (error) {
        errors.push({
          requirement: requirements[i],
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return { results, errors };
  }
}

export default WisdomSQLService;