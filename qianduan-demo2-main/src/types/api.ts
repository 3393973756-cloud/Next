/**
 * API 类型定义
 * 与 WisdomSQL 后端系统的数据类型对应
 */

// 基础类型
export interface BaseEntity {
  id: string;
  created_at: string;
  updated_at: string;
}

// 项目相关类型
export interface Project extends BaseEntity {
  name: string;
  description?: string;
  status: 'active' | 'completed' | 'archived';
  requirements?: string;
  database_schema?: DatabaseSchema;
  er_model?: ERModel;
}

// 需求分析相关类型
export interface UserRequest {
  user_input: string;
  context?: string;
  requirements?: string;
}

export interface GenerationResponse {
  success: boolean;
  data?: {
    entities: Entity[];
    relationships: Relationship[];
    requirements: string;
    analysis: string;
  };
  message?: string;
  error?: string;
}

export interface Entity {
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean' | 'text';
  description?: string;
  constraints?: string[];
  attributes?: Attribute[];
}

export interface Attribute {
  name: string;
  type: string;
  description?: string;
  required?: boolean;
  unique?: boolean;
  primary_key?: boolean;
}

export interface Relationship {
  source: string;
  target: string;
  type: 'one-to-one' | 'one-to-many' | 'many-to-many';
  description?: string;
  source_cardinality?: string;
  target_cardinality?: string;
}

// E-R 模型相关类型
export interface ERModel {
  name: string;
  entities: Entity[];
  relationships: Relationship[];
  description?: string;
  mermaid_code?: string;
  diagram_url?: string;
}

// SQL 生成相关类型
export interface TableSchema {
  name: string;
  columns: ColumnSchema[];
  primary_key: string[];
  foreign_keys: ForeignKeySchema[];
  indexes: IndexSchema[];
}

export interface ColumnSchema {
  name: string;
  type: string;
  nullable: boolean;
  default_value?: any;
  description?: string;
  constraints?: string[];
}

export interface ForeignKeySchema {
  name: string;
  column: string;
  references_table: string;
  references_column: string;
  on_delete?: 'CASCADE' | 'SET NULL' | 'RESTRICT' | 'NO ACTION';
  on_update?: 'CASCADE' | 'SET NULL' | 'RESTRICT' | 'NO ACTION';
}

export interface IndexSchema {
  name: string;
  columns: string[];
  unique: boolean;
  type?: 'BTREE' | 'HASH' | 'FULLTEXT';
}

export interface DatabaseSchema {
  name: string;
  tables: TableSchema[];
  sql_statements: string[];
  description?: string;
}

// Python 代码生成相关类型
export interface PythonCodeOptions {
  framework?: 'fastapi' | 'flask' | 'django';
  orm?: 'sqlalchemy' | 'django-orm' | 'peewee';
  include_crud?: boolean;
  include_auth?: boolean;
  include_api_docs?: boolean;
  output_format?: 'single_file' | 'module_structure';
}

export interface PythonCodeResponse {
  files: CodeFile[];
  requirements: string[];
  setup_instructions: string;
  dependencies: string[];
}

export interface CodeFile {
  path: string;
  content: string;
  type: 'model' | 'api' | 'crud' | 'main' | 'config' | 'util';
}

// 聊天对话相关类型
export interface ChatSession {
  id: string;
  project_id?: string;
  title: string;
  created_at: string;
  updated_at: string;
  messages: ChatMessage[];
  status: 'active' | 'archived';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  metadata?: any;
}

export interface ChatRequest {
  message: string;
  session_id: string;
  context?: {
    project_id?: string;
    current_step?: string;
    previous_context?: any;
  };
}

export interface ChatResponse {
  message: string;
  session_id: string;
  suggestions?: string[];
  actions?: ChatAction[];
}

export interface ChatAction {
  type: 'generate_sql' | 'modify_er_model' | 'create_project' | 'analyze_requirement';
  label: string;
  description: string;
  parameters?: any;
}

// 通用 API 响应类型
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

export interface ApiError {
  detail?: string;
  message?: string;
  code?: string;
  field?: string;
}

// 请求状态类型
export type RequestState = 'idle' | 'loading' | 'success' | 'error';

// 功能特性标志
export interface FeatureFlags {
  enable_ai_analysis: boolean;
  enable_real_time_validation: boolean;
  enable_auto_save: boolean;
  enable_advanced_features: boolean;
}