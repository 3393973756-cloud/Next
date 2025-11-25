/**
 * WisdomSQL 智能控制面板
 * 在 3D 场景中集成 WisdomSQL 功能的控制界面
 */

import React, { useState, useEffect } from 'react';
import { Brain, Database, Code, MessageSquare, Settings, Play, Save, RefreshCw } from 'lucide-react';
import {
  useSystemConnection,
  useGenerateProjectFromRequirement,
  useIntelligentSuggestions
} from '../hooks/useWisdomSQL';
import WisdomSQLService from '../services/wisdomsqlService';

interface WisdomControlPanelProps {
  isVisible: boolean;
  onClose: () => void;
  onProjectGenerated?: (projectData: any) => void;
}

interface ProjectStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  status: 'pending' | 'processing' | 'completed' | 'error';
  result?: any;
  error?: string;
}

export const WisdomControlPanel: React.FC<WisdomControlPanelProps> = ({
  isVisible,
  onClose,
  onProjectGenerated,
}) => {
  const [activeTab, setActiveTab] = useState<'generate' | 'chat' | 'settings'>('generate');
  const [userRequirement, setUserRequirement] = useState('');
  const [projectName, setProjectName] = useState('');
  const [currentStep, setCurrentStep] = useState('');
  const [steps, setSteps] = useState<ProjectStep[]>([]);

  // 使用自定义 Hooks
  const { connected, checking, checkConnection, latency } = useSystemConnection();
  const { generateProject, loading, error, data } = useGenerateProjectFromRequirement();
  const { suggestions, getSuggestions } = useIntelligentSuggestions();

  // 初始化步骤
  useEffect(() => {
    setSteps([
      {
        id: 'analysis',
        title: '需求分析',
        description: 'AI 分析用户需求，提取实体和关系',
        icon: <Brain className="w-5 h-5" />,
        status: 'pending',
      },
      {
        id: 'er-model',
        title: 'E-R 模型设计',
        description: '生成实体关系模型',
        icon: <Database className="w-5 h-5" />,
        status: 'pending',
      },
      {
        id: 'sql-generation',
        title: 'SQL 语句生成',
        description: '生成数据库建表语句',
        icon: <Database className="w-5 h-5" />,
        status: 'pending',
      },
      {
        id: 'code-generation',
        title: 'Python 代码生成',
        description: '生成完整的应用代码',
        icon: <Code className="w-5 h-5" />,
        status: 'pending',
      },
    ]);
  }, []);

  // 更新步骤状态
  const updateStepStatus = (stepId: string, status: ProjectStep['status'], result?: any, error?: string) => {
    setSteps(prev => prev.map(step =>
      step.id === stepId ? { ...step, status, result, error } : step
    ));
  };

  // 生成项目
  const handleGenerateProject = async () => {
    if (!userRequirement.trim()) {
      alert('请输入项目需求');
      return;
    }

    try {
      // 重置所有步骤状态
      steps.forEach(step => updateStepStatus(step.id, 'pending'));

      // 1. 需求分析
      setCurrentStep('analysis');
      updateStepStatus('analysis', 'processing');

      const analysis = await WisdomSQLService.Analysis.analyzeRequirement({
        user_input: userRequirement,
      });

      if (!analysis.success) {
        throw new Error('需求分析失败');
      }
      updateStepStatus('analysis', 'completed', analysis.data);

      // 2. E-R 模型生成
      setCurrentStep('er-model');
      updateStepStatus('er-model', 'processing');

      const erModel = await WisdomSQLService.ERModel.generateERModel(
        analysis.data!.entities,
        analysis.data!.relationships,
        projectName || '智能生成项目'
      );
      updateStepStatus('er-model', 'completed', erModel);

      // 3. SQL 生成
      setCurrentStep('sql-generation');
      updateStepStatus('sql-generation', 'processing');

      const databaseSchema = await WisdomSQLService.SQL.generateSQLFromERModel(erModel);
      updateStepStatus('sql-generation', 'completed', databaseSchema);

      // 4. Python 代码生成
      setCurrentStep('code-generation');
      updateStepStatus('code-generation', 'processing');

      const pythonCode = await WisdomSQLService.Python.generatePythonCode(databaseSchema, {
        framework: 'fastapi',
        orm: 'sqlalchemy',
        include_crud: true,
        include_api_docs: true,
        output_format: 'module_structure',
      });
      updateStepStatus('code-generation', 'completed', pythonCode);

      // 5. 创建项目记录
      const project = await WisdomSQLService.Project.createProject({
        name: projectName || '智能生成项目',
        description: `基于需求: ${userRequirement}`,
        requirements: userRequirement,
        database_schema: databaseSchema,
        er_model: erModel,
        status: 'active',
      });

      const result = {
        project,
        analysis,
        erModel,
        databaseSchema,
        pythonCode,
      };

      // 调用回调函数
      onProjectGenerated?.(result);
      setCurrentStep('');

    } catch (error) {
      console.error('项目生成失败:', error);
      if (currentStep) {
        updateStepStatus(currentStep, 'error', undefined, error instanceof Error ? error.message : 'Unknown error');
      }
    }
  };

  // 获取智能建议
  const handleGetSuggestions = async () => {
    await getSuggestions({
      currentStep: 'requirement',
      userInput: userRequirement,
    });
  };

  if (!isVisible) return null;

  return (
    <div className="fixed top-4 right-4 w-96 bg-black/80 backdrop-blur-md rounded-xl shadow-2xl border border-cyan-500/20 z-50">
      {/* 头部 */}
      <div className="flex items-center justify-between p-4 border-b border-cyan-500/20">
        <h2 className="text-xl font-bold text-cyan-400 flex items-center gap-2">
          <Brain className="w-6 h-6" />
          WisdomSQL 智能助手
        </h2>
        <div className="flex items-center gap-2">
          {/* 连接状态指示器 */}
          <div className="flex items-center gap-1">
            <div className={`w-2 h-2 rounded-full ${
              connected ? 'bg-green-500' : 'bg-red-500'
            } ${checking ? 'animate-pulse' : ''}`} />
            <span className="text-xs text-gray-400">
              {connected ? `已连接 (${latency}ms)` : '未连接'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            ×
          </button>
        </div>
      </div>

      {/* 标签页 */}
      <div className="flex border-b border-cyan-500/20">
        {[
          { id: 'generate', label: '智能生成', icon: <Play className="w-4 h-4" /> },
          { id: 'chat', label: 'AI 对话', icon: <MessageSquare className="w-4 h-4" /> },
          { id: 'settings', label: '设置', icon: <Settings className="w-4 h-4" /> },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-1 px-3 py-2 text-sm transition-colors ${
              activeTab === tab.id
                ? 'bg-cyan-500/20 text-cyan-400 border-b-2 border-cyan-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* 内容区域 */}
      <div className="max-h-96 overflow-y-auto">
        {activeTab === 'generate' && (
          <div className="p-4 space-y-4">
            {/* 输入区域 */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                项目名称
              </label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="输入项目名称（可选）"
                className="w-full px-3 py-2 bg-black/40 border border-cyan-500/20 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                需求描述 *
              </label>
              <textarea
                value={userRequirement}
                onChange={(e) => setUserRequirement(e.target.value)}
                placeholder="详细描述您的项目需求，例如：我需要创建一个学生管理系统，包含学生信息、课程信息、成绩管理等功能..."
                rows={4}
                className="w-full px-3 py-2 bg-black/40 border border-cyan-500/20 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-none"
              />
              <button
                onClick={handleGetSuggestions}
                className="mt-2 text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                💡 获取智能建议
              </button>
            </div>

            {/* 智能建议 */}
            {suggestions.length > 0 && (
              <div className="p-3 bg-cyan-500/10 rounded-lg border border-cyan-500/20">
                <h4 className="text-sm font-medium text-cyan-400 mb-2">💡 智能建议</h4>
                <ul className="text-xs text-gray-300 space-y-1">
                  {suggestions.map((suggestion, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-cyan-400">•</span>
                      {suggestion}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 生成按钮 */}
            <button
              onClick={handleGenerateProject}
              disabled={loading || !connected}
              className="w-full py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg font-medium hover:from-cyan-600 hover:to-blue-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  正在生成...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  开始生成项目
                </>
              )}
            </button>

            {/* 进度步骤 */}
            {steps.some(step => step.status !== 'pending') && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-300">生成进度</h4>
                {steps.map(step => (
                  <div key={step.id} className="flex items-center gap-3 p-2 bg-black/40 rounded-lg">
                    <div className={`p-1 rounded ${
                      step.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                      step.status === 'processing' ? 'bg-blue-500/20 text-blue-400' :
                      step.status === 'error' ? 'bg-red-500/20 text-red-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {step.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-white truncate">{step.title}</p>
                        {step.status === 'processing' && (
                          <RefreshCw className="w-3 h-3 animate-spin text-blue-400" />
                        )}
                        {step.status === 'completed' && (
                          <span className="text-xs text-green-400">✓</span>
                        )}
                        {step.status === 'error' && (
                          <span className="text-xs text-red-400">✗</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 truncate">{step.description}</p>
                      {step.error && (
                        <p className="text-xs text-red-400 mt-1">{step.error}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="p-4">
            <div className="text-center text-gray-400 py-8">
              <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">AI 对话功能开发中...</p>
              <p className="text-xs mt-1">即将支持与 AI 助手实时对话</p>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-300">API 连接状态</span>
              <button
                onClick={checkConnection}
                className="text-xs px-2 py-1 bg-cyan-500/20 text-cyan-400 rounded hover:bg-cyan-500/30 transition-colors"
              >
                重新检查
              </button>
            </div>

            <div className="text-xs text-gray-400 space-y-1">
              <p>服务地址: {import.meta.env.VITE_API_BASE_URL}</p>
              <p>版本: {import.meta.env.VITE_API_VERSION}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WisdomControlPanel;