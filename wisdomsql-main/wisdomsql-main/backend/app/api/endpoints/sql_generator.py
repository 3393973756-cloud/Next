"""
SQL 生成器 API 端点
"""

from fastapi import APIRouter, HTTPException
from app.models.schemas import DatabaseSchema, Table, Column, DataType, ERModel, Entity
from typing import List, Dict, Any
from app.agents.sql_generator import sql_generator

router = APIRouter()

from pydantic import BaseModel

class SQLGenerateRequest(BaseModel):
    tables: list
    db_name: str = "generated_db"

class SmartGenerateRequest(BaseModel):
    user_description: str
    db_name: str = "generated_db"

@router.post("/generate", response_model=DatabaseSchema)
async def generate_sql(request: SQLGenerateRequest):
    """
    生成 SQL 建表语句

    Args:
        request: SQL生成请求

    Returns:
        DatabaseSchema: 数据库架构
    """
    tables = request.tables
    db_name = request.db_name
    try:
        # 转换为模型对象
        model_tables = []
        for table_data in tables:
            columns = []
            for col_data in table_data.get("columns", []):
                column = Column(
                    name=col_data["name"],
                    data_type=DataType(col_data["data_type"]),
                    length=col_data.get("length"),
                    nullable=col_data.get("nullable", True),
                    primary_key=col_data.get("primary_key", False),
                    auto_increment=col_data.get("auto_increment", False),
                    default=col_data.get("default"),
                    comment=col_data.get("comment")
                )
                columns.append(column)

            table = Table(
                name=table_data["name"],
                comment=table_data.get("comment"),
                columns=columns,
                indexes=table_data.get("indexes", []),
                foreign_keys=table_data.get("foreign_keys", [])
            )
            model_tables.append(table)

        # 生成 SQL 语句
        sql_statements = _generate_sql_statements(model_tables, db_name)

        database_schema = DatabaseSchema(
            name=db_name,
            description=f"自动生成的数据库架构，包含 {len(tables)} 个表",
            tables=model_tables,
            sql_statements=sql_statements
        )

        return database_schema

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"SQL 生成失败: {str(e)}")

@router.post("/generate-from-er", response_model=DatabaseSchema)
async def generate_sql_from_er_model(er_model: ERModel, db_name: str = "generated_db"):
    """
    从 E-R 模型生成 SQL 建表语句

    Args:
        er_model: E-R 模型
        db_name: 数据库名称

    Returns:
        DatabaseSchema: 数据库架构
    """
    try:
        # 使用智能 SQL 生成器
        database_schema = sql_generator.generate_sql_from_er_model(er_model, db_name)
        return database_schema

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"从 E-R 模型生成 SQL 失败: {str(e)}")


def _generate_sql_statements(tables: List[Table], db_name: str) -> List[str]:
    """生成 SQL 语句"""
    statements = [f"-- 数据库: {db_name}\n-- 自动生成于 {datetime.now()}", ""]

    for table in tables:
        # 建表语句
        create_table_sql = f"CREATE TABLE `{table.name}` (\n"

        column_definitions = []
        primary_keys = []

        for column in table.columns:
            col_def = f"  `{column.name}` {column.data_type.value}"

            # 添加长度
            if column.length and "VARCHAR" in column.data_type.value:
                col_def += f"({column.length})"

            # 添加约束
            if not column.nullable:
                col_def += " NOT NULL"

            if column.auto_increment:
                col_def += " AUTO_INCREMENT"

            if column.default:
                col_def += f" DEFAULT {column.default}"

            if column.comment:
                col_def += f" COMMENT '{column.comment}'"

            column_definitions.append(col_def)

            if column.primary_key:
                primary_keys.append(column.name)

        # 添加主键约束
        if primary_keys:
            column_definitions.append(f"  PRIMARY KEY (`{'`, `'.join(primary_keys)}`)")

        create_table_sql += ",\n".join(column_definitions)
        create_table_sql += "\n)"

        # 添加表注释
        if table.comment:
            create_table_sql += f" COMMENT='{table.comment}'"

        create_table_sql += ";"
        statements.append(create_table_sql)
        statements.append("")

    return statements


@router.post("/optimize")
async def optimize_sql(sql_statements: List[str]):
    """
    优化 SQL 语句

    Args:
        sql_statements: SQL 语句列表

    Returns:
        Dict: 优化建议和结果
    """
    try:
        optimization_result = {
            "optimized_sql": sql_statements.copy(),
            "suggestions": [],
            "indexes": [],
            "performance_tips": []
        }

        # 分析现有 SQL
        all_sql = "\n".join(sql_statements)

        # 索引建议
        if "CREATE TABLE" in all_sql:
            optimization_result["suggestions"].append("考虑为经常查询的字段添加索引")
            optimization_result["performance_tips"].extend([
                "主键自动创建索引",
                "外键字段建议创建索引",
                "经常用于 WHERE 条件的字段建议创建索引"
            ])

        # 性能优化建议
        if "TEXT" in all_sql:
            optimization_result["performance_tips"].append("TEXT 类型字段较多，考虑分表或使用单独的内容表")

        if "VARCHAR(255)" in all_sql:
            optimization_result["suggestions"].append("部分 VARCHAR(255) 字段可能可以减少长度")

        return optimization_result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"SQL 优化失败: {str(e)}")


@router.post("/validate")
async def validate_sql(sql_statements: List[str]):
    """
    验证 SQL 语句

    Args:
        sql_statements: SQL 语句列表

    Returns:
        Dict: 验证结果
    """
    try:
        validation_result = {
            "is_valid": True,
            "errors": [],
            "warnings": []
        }

        for i, sql in enumerate(sql_statements):
            line_num = i + 1

            # 基础语法检查
            if not sql.strip():
                continue

            if not sql.strip().endswith(";"):
                validation_result["warnings"].append(f"第 {line_num} 行缺少分号")

            # 检查 CREATE TABLE 语句
            if "CREATE TABLE" in sql.upper():
                if "(" not in sql or ")" not in sql:
                    validation_result["errors"].append(f"第 {line_num} 行 CREATE TABLE 语句格式错误")

        return validation_result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"SQL 验证失败: {str(e)}")


@router.post("/analyze-and-optimize")
async def analyze_and_optimize_sql(sql_statements: List[str]):
    """
    AI 智能分析和优化 SQL 语句

    Args:
        sql_statements: SQL 语句列表

    Returns:
        Dict: 分析和优化结果
    """
    try:
        # 首先验证 SQL
        validation_result = await validate_sql(sql_statements)

        if not validation_result["is_valid"]:
            return {
                "success": False,
                "validation": validation_result,
                "analysis": None,
                "message": "SQL 语句存在语法错误，请先修复后再进行分析"
            }

        # 执行智能分析和优化
        analysis_result = sql_generator.optimize_sql(sql_statements)

        # 统计信息
        stats = {
            "total_statements": len([s for s in sql_statements if s.strip()]),
            "total_tables": len([s for s in sql_statements if "CREATE TABLE" in s.upper()]),
            "total_characters": len(" ".join(sql_statements)),
            "suggestions_count": len(analysis_result["suggestions"]),
            "indexes_suggestions": len(analysis_result["indexes"]),
            "performance_tips": len(analysis_result["performance_tips"]),
            "security_checks": len(analysis_result["security_checks"]),
            "best_practices": len(analysis_result["best_practices"])
        }

        return {
            "success": True,
            "validation": validation_result,
            "analysis": analysis_result,
            "statistics": stats,
            "message": "SQL 分析完成",
            "analyzed_at": datetime.now().isoformat()
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"SQL 分析和优化失败: {str(e)}")


@router.post("/smart-generate")
async def smart_generate_sql(request: SmartGenerateRequest):
    """
    基于自然语言描述智能生成 SQL 语句

    Args:
        request: 智能生成请求

    Returns:
        Dict: 生成的 SQL 和分析结果
    """
    user_description = request.user_description
    db_name = request.db_name
    try:
        # 这里可以集成 OpenAI API 或其他 AI 服务
        # 现在先提供一个基础的智能解析

        # 提取实体信息
        entities = extract_entities_from_description(user_description)

        # 生成表结构
        tables = generate_tables_from_entities(entities)

        # 生成 SQL
        sql_schema = sql_generator.generate_sql_from_er_model(
            ERModel(
                name="智能生成模型",
                description=user_description,
                entities=entities,
                relationships=[]
            ),
            db_name
        )

        # 分析优化
        analysis = sql_generator.optimize_sql(sql_schema.sql_statements)

        return {
            "success": True,
            "description": user_description,
            "extracted_entities": [{"name": e.name, "description": e.description} for e in entities],
            "generated_sql": sql_schema,
            "analysis": analysis,
            "message": f"基于描述成功生成 {len(tables)} 个表"
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"智能 SQL 生成失败: {str(e)}")


def extract_entities_from_description(description: str) -> List[Entity]:
    """从自然语言描述中提取实体信息"""
    entities = []

    # 优先使用英文关键词匹配，同时支持中文关键词
    keywords = {
        '用户': ['user', 'username', 'password', 'email', 'phone', '用户名', '密码', '邮箱', '手机'],
        '订单': ['order', 'order_id', 'amount', 'status', 'created_time', '订单号', '金额', '状态', '创建时间'],
        '商品': ['product', 'item', 'price', 'stock', 'description', '商品名', '价格', '库存', '描述'],
        '文章': ['article', 'post', 'title', 'content', 'author', 'publish_time', '标题', '内容', '作者', '发布时间'],
        '评论': ['comment', 'review', 'rating', 'reviewer', 'time', '评论内容', '评论者', '评分', '时间']
    }

    for entity_name, fields in keywords.items():
        # 检查描述中包含哪些关键词
        found_fields = []
        for field_name in fields:
            if field_name.lower() in description.lower():
                found_fields.append(field_name)

        if found_fields:
            attributes = []
            for field_name in found_fields:
                attributes.append({
                    'name': field_name,
                    'type': infer_field_type(field_name),
                    'description': f'{entity_name}的{field_name}',
                    'required': field_name in ['username', 'order_id', 'product', 'title']
                })

            entities.append(Entity(
                name=entity_name,
                description=f'{entity_name}信息表',
                attributes=attributes,
                primary_key='id'
            ))

    return entities


def generate_tables_from_entities(entities: List[Entity]) -> List[Table]:
    """从实体生成表结构"""
    tables = []

    for entity in entities:
        table = Table(
            name=entity.name,
            comment=entity.description,
            columns=sql_generator._entity_to_columns(entity),
            indexes=[],
            foreign_keys=[]
        )
        tables.append(table)

    return tables


def infer_field_type(field_name: str) -> str:
    """推断字段类型"""
    field_lower = field_name.lower()

    if '时间' in field_lower or '日期' in field_lower:
        return 'DATETIME'
    elif '价格' in field_lower or '金额' in field_lower:
        return 'DECIMAL'
    elif '库存' in field_lower or '数量' in field_lower:
        return 'INT'
    elif '密码' in field_lower:
        return 'VARCHAR'
    elif '邮箱' in field_lower:
        return 'VARCHAR'
    elif '手机' in field_lower:
        return 'VARCHAR'
    elif '内容' in field_lower or '描述' in field_lower:
        return 'TEXT'
    else:
        return 'VARCHAR'


from datetime import datetime