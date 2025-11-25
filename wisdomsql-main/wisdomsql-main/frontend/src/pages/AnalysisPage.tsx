import React, { useState } from 'react';
import {
  Card,
  Typography,
  Input,
  Button,
  Space,
  Alert,
  Spin,
  Row,
  Col,
  message,
  Tabs,
  Tag,
  Divider
} from 'antd';
import {
  RobotOutlined,
  CheckCircleOutlined,
  CodeOutlined,
  EyeOutlined,
  MessageOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import styles from './AnalysisPage.module.scss';

const { Title, Paragraph } = Typography;
const { TextArea } = Input;

interface Entity {
  name: string;
  description: string;
  attributes: Array<{
    name: string;
    type: string;
    description: string;
    primary_key?: boolean;
  }>;
}

interface AnalysisResult {
  entities: Entity[];
  relationships: Array<{
    source_entity: string;
    target_entity: string;
    relationship_type: string;
    description: string;
  }>;
  business_rules: string[];
  constraints: string[];
}

const AnalysisPage: React.FC = () => {
  const navigate = useNavigate();
  const [userInput, setUserInput] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [sqlResult, setSqlResult] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('1');

  // 示例需求模板
  const requirementTemplates = [
    {
      name: '电商系统',
      content: '我需要设计一个电商系统，包含用户注册登录、商品展示、购物车、订单管理功能。用户可以浏览商品、加入购物车、下单购买，管理员可以管理商品和订单。'
    },
    {
      name: '博客系统',
      content: '需要一个博客系统，支持用户注册、文章发布、评论功能。文章可以有分类和标签，用户可以关注喜欢的作者，查看个人主页。'
    },
    {
      name: '学生管理系统',
      content: '设计一个学生管理系统，包括学生信息、课程管理、成绩录入、教师信息。学生可以选课、查看成绩，教师可以录入成绩、管理课程。'
    }
  ];

  const handleAnalyze = async () => {
    if (!userInput.trim()) {
      message.error('请输入需求描述');
      return;
    }

    setAnalyzing(true);

    try {
      const response = await fetch('/api/v1/analysis/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          request_type: 'create_database',
          user_input: userInput.trim()
        })
      });

      const result = await response.json();

      if (result.success) {
        // 处理不同的返回格式
        let analysisData = null;
        if (result.data && result.data.analysis_result) {
          analysisData = result.data.analysis_result;
        } else if (result.analysis_result) {
          analysisData = result.analysis_result;
        } else {
          // 创建模拟数据作为备选
          analysisData = {
            entities: [],
            relationships: [],
            business_rules: result.suggestions || [],
            constraints: []
          };
        }

        setAnalysisResult(analysisData);
        message.success('需求分析完成！');

        // 自动生成 SQL（如果有分析数据）
        if (analysisData.entities && analysisData.entities.length > 0) {
          setTimeout(() => {
            generateSQL(analysisData);
          }, 1000);
        }
      } else {
        message.error(result.message || '分析失败');
      }
    } catch (error) {
      console.error('分析失败:', error);
      message.error('分析失败，请检查网络连接');
    } finally {
      setAnalyzing(false);
    }
  };

  const generateSQL = async (analysisData: AnalysisResult) => {
    try {
      const response = await fetch('/api/v1/sql/generate-from-er', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: '数据库设计',
          description: '基于需求分析生成的数据库',
          entities: analysisData.entities,
          relationships: analysisData.relationships
        })
      });

      const result = await response.json();

      if (result.sql_statements) {
        setSqlResult(result);
        message.success('SQL 生成完成！');
      }
    } catch (error) {
      console.error('SQL 生成失败:', error);
      message.error('SQL 生成失败');
    }
  };

  const handleGenerateER = () => {
    navigate('/er-model', { state: { analysisResult } });
  };

  return (
    <div className={styles.analysisPage}>
      <div className={styles.container}>
        {/* 页面标题 */}
        <div className={styles.header}>
          <Title level={2}>
            🧠 智能需求分析
          </Title>
          <Paragraph style={{ fontSize: 16 }}>
            输入您的业务需求，AI 将自动分析并提取实体、关系和业务规则，生成完整的数据库设计方案
          </Paragraph>
        </div>

        {/* 快速模板 */}
        <Card className={styles.templateCard} title="🚀 快速开始模板">
          <Space wrap>
            {requirementTemplates.map((template, index) => (
              <Button
                key={index}
                onClick={() => setUserInput(template.content)}
                type="default"
                size="small"
              >
                {template.name}
              </Button>
            ))}
          </Space>
        </Card>

        {/* 输入区域 */}
        <Card className={styles.inputCard} title="📝 请详细描述您的需求">
          <TextArea
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="例如：我需要设计一个电商系统，包含用户注册登录、商品展示、购物车、订单管理功能。用户可以浏览商品、加入购物车、下单购买，管理员可以管理商品和订单。"
            rows={6}
            style={{ marginBottom: 16 }}
          />
          <Space size="middle">
            <Button
              type="primary"
              size="large"
              icon={<RobotOutlined />}
              loading={analyzing}
              onClick={handleAnalyze}
            >
              开始分析
            </Button>
            <Button
              size="large"
              onClick={() => {
                setUserInput('');
                setAnalysisResult(null);
                setSqlResult(null);
              }}
            >
              清空
            </Button>
          </Space>
        </Card>

        {/* 分析进度 */}
        {analyzing && (
          <Card className={styles.progressCard}>
            <div className={styles.progressContent}>
              <Spin size="large" />
              <div className={styles.progressText}>
                <Title level={4}>正在分析您的需求...</Title>
                <Paragraph>识别实体、关系和业务规则中...</Paragraph>
              </div>
            </div>
          </Card>
        )}

        {/* 分析结果 */}
        {analysisResult && (
          <div className={styles.results}>
            <Alert
              message="🎉 分析完成！"
              description="已成功从您的需求中提取出实体、关系和业务规则，并生成了 SQL 建表语句"
              type="success"
              showIcon
              className={styles.successAlert}
            />

            <Card className={styles.resultsCard}>
              <Tabs activeKey={activeTab} onChange={setActiveTab}>
                <Tabs.TabPane tab="📊 实体关系" key="1">
                  <Row gutter={[24, 24]}>
                    {/* 实体分析 */}
                    <Col xs={24} lg={12}>
                      <Card title="识别的实体" size="small">
                        {analysisResult.entities.map((entity, index) => (
                          <div key={index} className={styles.entityItem}>
                            <Title level={5}>{entity.name}</Title>
                            <Paragraph type="secondary">{entity.description}</Paragraph>
                            <div className={styles.attributes}>
                              {entity.attributes.map((attr, attrIndex) => (
                                <Tag key={attrIndex} color={attr.primary_key ? 'gold' : 'blue'}>
                                  {attr.name}: {attr.type}
                                  {attr.primary_key && ' ⭐'}
                                </Tag>
                              ))}
                            </div>
                          </div>
                        ))}
                      </Card>
                    </Col>

                    {/* 关系分析 */}
                    <Col xs={24} lg={12}>
                      <Card title="实体关系" size="small">
                        {analysisResult.relationships.map((rel, index) => (
                          <div key={index} className={styles.relationshipItem}>
                            <Space>
                              <Tag color="blue">{rel.source_entity}</Tag>
                              <span>{rel.relationship_type === 'one-to-many' ? '1→N' : '1→1'}</span>
                              <Tag color="green">{rel.target_entity}</Tag>
                            </Space>
                            <div className={styles.relationshipDesc}>
                              {rel.description}
                            </div>
                          </div>
                        ))}

                        {/* 业务规则 */}
                        {analysisResult.business_rules && analysisResult.business_rules.length > 0 && (
                          <>
                            <Divider />
                            <Title level={5}>业务规则</Title>
                            <div className={styles.rulesList}>
                              {analysisResult.business_rules.map((rule, index) => (
                                <Tag key={index} color="orange" style={{ marginBottom: 8 }}>
                                  {rule}
                                </Tag>
                              ))}
                            </div>
                          </>
                        )}
                      </Card>
                    </Col>
                  </Row>
                </Tabs.TabPane>

                <Tabs.TabPane tab="💾 SQL 代码" key="2">
                  {sqlResult && sqlResult.sql_statements ? (
                    <div className={styles.sqlResult}>
                      <div className={styles.sqlHeader}>
                        <Title level={4}>生成的 SQL 建表语句</Title>
                        <Space>
                          <Button
                            icon={<EyeOutlined />}
                            onClick={() => setActiveTab('3')}
                          >
                            查看 E-R 图
                          </Button>
                          <Button
                            icon={<MessageOutlined />}
                            onClick={() => navigate('/chat')}
                          >
                            AI 优化
                          </Button>
                        </Space>
                      </div>
                      <pre className={styles.sqlCode}>
                        {sqlResult.sql_statements.join('\n\n')}
                      </pre>
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '50px' }}>
                      <Spin size="large" />
                      <div style={{ marginTop: 16 }}>正在生成 SQL 语句...</div>
                    </div>
                  )}
                </Tabs.TabPane>

                <Tabs.TabPane tab="🎨 E-R 图" key="3" disabled={!sqlResult}>
                  <div style={{ textAlign: 'center', padding: '50px' }}>
                    <EyeOutlined style={{ fontSize: 48, color: '#1890ff', marginBottom: 16 }} />
                    <Title level={4}>点击下方按钮查看交互式 E-R 图</Title>
                    <Button
                      type="primary"
                      size="large"
                      icon={<EyeOutlined />}
                      onClick={handleGenerateER}
                    >
                      查看 E-R 图
                    </Button>
                  </div>
                </Tabs.TabPane>
              </Tabs>
            </Card>

            {/* 操作按钮 */}
            <Card className={styles.actionsCard}>
              <div className={styles.actionsContent}>
                <Title level={4}>🎯 完整工作流</Title>
                <Space size="large" wrap>
                  <Button
                    type="primary"
                    size="large"
                    icon={<EyeOutlined />}
                    onClick={handleGenerateER}
                  >
                    查看 E-R 图
                  </Button>
                  <Button
                    size="large"
                    icon={<CodeOutlined />}
                    onClick={() => navigate('/python')}
                  >
                    生成 Python 代码
                  </Button>
                  <Button
                    size="large"
                    icon={<MessageOutlined />}
                    onClick={() => navigate('/chat')}
                  >
                    AI 对话优化
                  </Button>
                </Space>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalysisPage;