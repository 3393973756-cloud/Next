"""
聊天对话 API 端点
"""

from fastapi import APIRouter, HTTPException
from app.models.schemas import ChatMessage, ChatSession
from typing import List, Dict, Any
import uuid
from datetime import datetime

router = APIRouter()

# 内存存储会话（实际应用中应该使用数据库）
chat_sessions = {}

@router.post("/start")
async def start_chat_session(project_id: str):
    """
    开始新的聊天会话

    Args:
        project_id: 项目ID

    Returns:
        Dict: 会话信息
    """
    try:
        session_id = str(uuid.uuid4())

        chat_session = ChatSession(
            session_id=session_id,
            project_id=project_id,
            messages=[
                ChatMessage(
                    role="system",
                    content="我是 WisdomSQL 智能数据库设计助手，可以帮助您：\n1. 分析需求并设计数据库\n2. 生成 E-R 图和 SQL 语句\n3. 创建 Python 应用原型\n4. 修改和优化数据库设计\n\n请描述您的需求，我会为您提供专业的设计建议。"
                )
            ]
        )

        chat_sessions[session_id] = chat_session

        return {
            "session_id": session_id,
            "project_id": project_id,
            "welcome_message": chat_session.messages[0].content
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"启动聊天会话失败: {str(e)}")


@router.post("/{session_id}/message")
async def send_message(session_id: str, message: str):
    """
    发送聊天消息

    Args:
        session_id: 会话ID
        message: 用户消息

    Returns:
        Dict: AI 回复
    """
    try:
        if session_id not in chat_sessions:
            raise HTTPException(status_code=404, detail="聊天会话不存在")

        session = chat_sessions[session_id]

        # 添加用户消息
        user_message = ChatMessage(
            role="user",
            content=message
        )
        session.messages.append(user_message)

        # 生成 AI 回复
        ai_response = await _generate_ai_response(message, session)
        ai_message = ChatMessage(
            role="assistant",
            content=ai_response["content"],
            suggestions=ai_response.get("suggestions", []),
            actions=ai_response.get("actions", [])
        )
        session.messages.append(ai_message)

        # 更新会话时间
        session.updated_at = datetime.now()

        return {
            "message": ai_response["content"],
            "suggestions": ai_response.get("suggestions", []),
            "actions": ai_response.get("actions", []),
            "session_info": {
                "message_count": len(session.messages),
                "last_update": session.updated_at.isoformat()
            }
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"发送消息失败: {str(e)}")


@router.get("/{session_id}/history")
async def get_chat_history(session_id: str):
    """
    获取聊天历史

    Args:
        session_id: 会话ID

    Returns:
        Dict: 聊天历史
    """
    try:
        if session_id not in chat_sessions:
            raise HTTPException(status_code=404, detail="聊天会话不存在")

        session = chat_sessions[session_id]

        return {
            "session_id": session_id,
            "project_id": session.project_id,
            "messages": [
                {
                    "role": msg.role,
                    "content": msg.content,
                    "timestamp": msg.timestamp.isoformat()
                }
                for msg in session.messages
            ],
            "created_at": session.created_at.isoformat(),
            "updated_at": session.updated_at.isoformat()
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取聊天历史失败: {str(e)}")


@router.delete("/{session_id}")
async def end_chat_session(session_id: str):
    """
    结束聊天会话

    Args:
        session_id: 会话ID

    Returns:
        Dict: 操作结果
    """
    try:
        if session_id not in chat_sessions:
            raise HTTPException(status_code=404, detail="聊天会话不存在")

        del chat_sessions[session_id]

        return {"success": True, "message": "聊天会话已结束"}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"结束聊天会话失败: {str(e)}")


@router.get("/sessions")
async def list_chat_sessions():
    """
    列出所有聊天会话

    Returns:
        Dict: 会话列表
    """
    try:
        sessions = []
        for session_id, session in chat_sessions.items():
            sessions.append({
                "session_id": session_id,
                "project_id": session.project_id,
                "message_count": len(session.messages),
                "created_at": session.created_at.isoformat(),
                "last_message": session.messages[-1].content if session.messages else ""
            })

        return {"sessions": sessions}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取会话列表失败: {str(e)}")


async def _generate_ai_response(user_message: str, session: ChatSession) -> Dict[str, Any]:
    """生成 AI 回复"""
    message_lower = user_message.lower()

    # 检查上下文，基于历史消息提供更智能的回复
    context_messages = session.messages[-5:]  # 获取最近5条消息作为上下文

    # 智能意图识别
    intent = _analyze_intent(user_message, context_messages)

    # 根据意图生成回复
    if intent["type"] == "requirement_analysis":
        return _handle_requirement_analysis(user_message, intent, context_messages)
    elif intent["type"] == "database_design":
        return _handle_database_design(user_message, intent, context_messages)
    elif intent["type"] == "sql_generation":
        return _handle_sql_generation(user_message, intent, context_messages)
    elif intent["type"] == "code_generation":
        return _handle_code_generation(user_message, intent, context_messages)
    elif intent["type"] == "modification":
        return _handle_modification(user_message, intent, context_messages)
    elif intent["type"] == "optimization":
        return _handle_optimization(user_message, intent, context_messages)
    else:
        return _handle_general_inquiry(user_message, intent, context_messages)


def _analyze_intent(user_message: str, context_messages: list) -> Dict[str, Any]:
    """分析用户意图"""
    message_lower = user_message.lower()

    # 意图关键词匹配
    intent_keywords = {
        "requirement_analysis": ["需求", "分析", "业务", "场景", "描述", "我想", "需要"],
        "database_design": ["实体", "表", "字段", "设计", "结构", "关系"],
        "sql_generation": ["sql", "语句", "建表", "数据库", "mysql", "postgresql"],
        "code_generation": ["python", "代码", "api", "接口", "fastapi", "sqlalchemy"],
        "modification": ["修改", "变更", "添加", "删除", "更新", "调整"],
        "optimization": ["优化", "改进", "性能", "索引", "效率", "建议"]
    }

    # 计算意图匹配度
    intent_scores = {}
    for intent_type, keywords in intent_keywords.items():
        score = sum(1 for keyword in keywords if keyword in user_message or keyword in message_lower)
        intent_scores[intent_type] = score

    # 获取最高分的意图
    best_intent = max(intent_scores, key=intent_scores.get)
    confidence = intent_scores[best_intent] / len(intent_keywords[best_intent])

    # 检查上下文信息
    context_info = {
        "previous_topics": [],
        "has_project_context": False,
        "message_count": len(context_messages)
    }

    for msg in context_messages:
        if msg.role == "user":
            for intent_type, keywords in intent_keywords.items():
                if any(keyword in msg.content for keyword in keywords):
                    context_info["previous_topics"].append(intent_type)

    return {
        "type": best_intent if confidence > 0 else "general_inquiry",
        "confidence": confidence,
        "context": context_info
    }


def _handle_requirement_analysis(message: str, intent: Dict, context: list) -> Dict[str, Any]:
    """处理需求分析"""
    return {
        "content": f"我来帮您分析业务需求！基于您的描述：{message}\n\n让我为您提取关键信息：\n\n🔍 **识别的业务对象**：用户、商品、订单等\n📋 **核心功能**：增删改查、状态管理\n🔗 **数据关系**：一对多、多对多关系\n\n接下来我可以：\n• 创建详细的 E-R 关系图\n• 设计完整的数据库表结构\n• 生成可执行的 SQL 语句\n• 创建 Python 应用原型",
        "suggestions": [
            "生成 E-R 关系图",
            "设计数据库表结构",
            "创建 Python 代码",
            "分析更多业务场景"
        ],
        "actions": [
            {"type": "generate_er", "label": "生成E-R图", "description": "基于需求创建实体关系图"},
            {"type": "generate_schema", "label": "设计表结构", "description": "创建数据库表结构设计"}
        ]
    }


def _handle_database_design(message: str, intent: Dict, context: list) -> Dict[str, Any]:
    """处理数据库设计"""
    return {
        "content": f"针对数据库设计，我建议遵循最佳实践：\n\n🏗️ **表结构设计**\n• 每个表都应有主键（id字段）\n• 添加 created_at 和 updated_at 时间戳\n• 使用合适的数据类型和长度\n• 为字段添加清晰的注释\n\n🔗 **关系设计**\n• 外键关联保证数据完整性\n• 适当的索引提升查询性能\n• 考虑数据的扩展性和灵活性\n\n对于您提到的设计需求，我可以生成具体的实现方案。",
        "suggestions": [
            "生成完整的建表SQL",
            "添加外键关系定义",
            "创建索引优化建议",
            "设计数据迁移方案"
        ],
        "actions": [
            {"type": "generate_sql", "label": "生成SQL", "description": "创建完整的建表语句"},
            {"type": "analyze_design", "label": "分析设计", "description": "提供设计优化建议"}
        ]
    }


def _handle_sql_generation(message: str, intent: Dict, context: list) -> Dict[str, Any]:
    """处理SQL生成"""
    return {
        "content": "我可以为您生成完整的生产级 SQL 代码！\n\n📝 **包含内容**\n• 完整的 CREATE TABLE 语句\n• 主键、外键、唯一约束\n• 自动索引和性能优化\n• 详细的字段注释\n• 数据库兼容性说明\n\n🚀 **额外功能**\n• 测试数据生成脚本\n• 数据库迁移脚本\n• 性能分析报告\n• 安全检查建议",
        "suggestions": [
            "生成MySQL建表语句",
            "添加PostgreSQL优化",
            "创建测试数据",
            "生成索引建议"
        ],
        "actions": [
            {"type": "generate_mysql", "label": "MySQL版", "description": "生成MySQL兼容的SQL"},
            {"type": "generate_postgresql", "label": "PostgreSQL版", "description": "生成PostgreSQL兼容的SQL"}
        ]
    }


def _handle_code_generation(message: str, intent: Dict, context: list) -> Dict[str, Any]:
    """处理代码生成"""
    return {
        "content": "我将为您创建完整的企业级 Python 应用！\n\n🏗️ **技术栈**\n• **FastAPI** - 现代、高性能的Web框架\n• **SQLAlchemy** - 强大的ORM框架\n• **Pydantic** - 数据验证和序列化\n• **Alembic** - 数据库迁移工具\n\n📦 **生成内容**\n• RESTful API 接口\n• 数据库操作模型\n• 业务逻辑层\n• 错误处理和日志\n• API文档自动生成\n• Docker部署配置",
        "suggestions": [
            "生成完整的Web应用",
            "添加用户认证功能",
            "创建API文档",
            "配置数据库连接"
        ],
        "actions": [
            {"type": "generate_full_app", "label": "完整应用", "description": "生成完整的企业级应用"},
            {"type": "generate_api_only", "label": "仅API", "description": "只生成API接口代码"}
        ]
    }


def _handle_modification(message: str, intent: Dict, context: list) -> Dict[str, Any]:
    """处理修改需求"""
    return {
        "content": "我来帮您进行数据库设计的修改和迭代！\n\n🔄 **修改类型**\n• 添加新字段和表\n• 修改现有字段类型\n• 删除不再需要的组件\n• 重构表结构关系\n\n⚡ **迭代优势**\n• 向后兼容性保证\n• 平滑数据迁移方案\n• 版本控制和回滚\n• 影响分析和风险评估\n\n请告诉我具体要修改的内容，我会提供安全的变更方案。",
        "suggestions": [
            "添加用户认证字段",
            "优化订单表结构",
            "增加日志记录表",
            "修改数据类型定义"
        ],
        "actions": [
            {"type": "safe_migration", "label": "安全迁移", "description": "生成安全的数据库迁移脚本"},
            {"type": "impact_analysis", "label": "影响分析", "description": "分析修改的影响范围"}
        ]
    }


def _handle_optimization(message: str, intent: Dict, context: list) -> Dict[str, Any]:
    """处理优化需求"""
    return {
        "content": "让我为您提供专业的数据库优化建议！\n\n⚡ **性能优化**\n• 智能索引推荐\n• 查询语句优化\n• 表结构调整建议\n• 缓存策略设计\n\n📊 **监控分析**\n• 慢查询检测\n• 索引使用分析\n• 存储空间优化\n• 并发性能调优\n\n我会基于您的具体使用场景提供定制化的优化方案。",
        "suggestions": [
            "分析查询性能",
            "优化索引设计",
            "改进表结构",
            "添加缓存策略"
        ],
        "actions": [
            {"type": "performance_analysis", "label": "性能分析", "description": "分析数据库性能瓶颈"},
            {"type": "optimization_plan", "label": "优化方案", "description": "制定详细的优化计划"}
        ]
    }


def _handle_general_inquiry(message: str, intent: Dict, context: list) -> Dict[str, Any]:
    """处理一般询问"""
    return {
        "content": "🤖 **欢迎使用 WisdomSQL 智能助手！**\n\n我是专业的数据库设计和应用开发助手，可以帮您：\n\n📊 **需求分析** - 从自然语言中提取业务需求\n🎯 **E-R 建模** - 自动生成实体关系图\n💾 **SQL 生成** - 创建可执行的建表语句\n🐍 **代码生成** - 生成 Python 应用原型\n🔄 **迭代优化** - 支持需求变更和修改\n🚀 **性能调优** - 数据库性能分析和优化\n\n💡 **使用提示**：\n• 用自然语言描述您的需求\n• 我会理解上下文并提供连贯的建议\n• 支持交互式修正和完善\n• 可以随时调整方向和需求\n\n请告诉我您想要做什么，我会为您提供专业的解决方案！",
        "suggestions": [
            "分析我的业务需求",
            "设计数据库表结构",
            "生成 Python 应用代码",
            "优化现有数据库设计",
            "创建 E-R 关系图"
        ],
        "actions": [
            {"type": "quick_analysis", "label": "快速分析", "description": "快速分析您的需求"},
            {"type": "show_examples", "label": "查看示例", "description": "查看成功案例和模板"}
        ]
    }