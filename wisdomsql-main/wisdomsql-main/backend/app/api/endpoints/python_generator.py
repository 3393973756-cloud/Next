"""
Python 代码生成器 API 端点
"""

from fastapi import APIRouter, HTTPException
from app.models.schemas import DatabaseSchema
from typing import Dict, Any
from pydantic import BaseModel

router = APIRouter()

class PythonGenerateRequest(BaseModel):
    database_schema: DatabaseSchema
    options: Dict[str, Any] = None

@router.post("/generate")
async def generate_python_code(request: PythonGenerateRequest):
    """
    生成 Python 应用代码

    Args:
        request: Python生成请求对象

    Returns:
        Dict: 生成的 Python 代码
    """
    try:
        database_schema = request.database_schema
        options = request.options or {
            "include_models": True,
            "include_api": True,
            "include_crud": True,
            "include_web_ui": True,
            "framework": "fastapi"
        }

        generated_code = {}

        # 生成 SQLAlchemy 模型
        if options.get("include_models", True):
            generated_code["models"] = _generate_sqlalchemy_models(database_schema)

        # 生成 FastAPI 路由
        if options.get("include_api", True):
            generated_code["api"] = _generate_fastapi_routes(database_schema)

        # 生成 CRUD 操作
        if options.get("include_crud", True):
            generated_code["crud"] = _generate_crud_operations(database_schema)

        # 生成 Web UI
        if options.get("include_web_ui", True):
            generated_code["web_ui"] = _generate_web_ui(database_schema)

        # 生成入口文件
        generated_code["main"] = _generate_main_file(database_schema)

        # 生成依赖文件
        generated_code["requirements"] = _generate_requirements()

        return {
            "success": True,
            "code": generated_code,
            "structure": _get_project_structure(options),
            "instructions": _get_run_instructions()
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Python 代码生成失败: {str(e)}")


def _generate_sqlalchemy_models(schema: DatabaseSchema) -> str:
    """生成 SQLAlchemy 模型代码"""
    models_code = '''from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey, DECIMAL
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from datetime import datetime

Base = declarative_base()

'''

    for table in schema.tables:
        class_name = _to_pascal_case(table.name)
        models_code += f"class {class_name}(Base):\n"
        models_code += f'    __tablename__ = "{table.name}"\n\n'

        for column in table.columns:
            col_type = _map_sql_type_to_sqlalchemy(column.data_type)
            col_name = column.name

            models_code += f"    {col_name} = Column({col_type}"

            if not column.nullable:
                models_code += ", nullable=False"

            if column.primary_key:
                models_code += ", primary_key=True"

            if column.default:
                models_code += f', default="{column.default}"'

            models_code += ")\n"

        models_code += "\n"

    return models_code


def _generate_fastapi_routes(schema: DatabaseSchema) -> str:
    """生成 FastAPI 路由代码"""
    routes_code = '''from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import *

router = APIRouter()

'''

    for table in schema.tables:
        class_name = _to_pascal_case(table.name)
        table_name = table.name

        routes_code += f"""@router.get("/{table_name}/", response_model=List[dict])
async def list_{table_name}(db: Session = Depends(get_db)):
    items = db.query({class_name}).all()
    return [item.__dict__ for item in items]

@router.get("/{table_name}/{{item_id}}")
async def get_{table_name}(item_id: int, db: Session = Depends(get_db)):
    item = db.query({class_name}).filter({class_name}.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="{table_name}不存在")
    return item

@router.post("/{table_name}/")
async def create_{table_name}(item_data: dict, db: Session = Depends(get_db)):
    item = {class_name}(**item_data)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item

@router.put("/{table_name}/{{item_id}}")
async def update_{table_name}(item_id: int, item_data: dict, db: Session = Depends(get_db)):
    item = db.query({class_name}).filter({class_name}.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="{table_name}不存在")

    for key, value in item_data.items():
        setattr(item, key, value)

    db.commit()
    return item

@router.delete("/{table_name}/{{item_id}}")
async def delete_{table_name}(item_id: int, db: Session = Depends(get_db)):
    item = db.query({class_name}).filter({class_name}.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="{table_name}不存在")

    db.delete(item)
    db.commit()
    return {{"message": "删除成功"}}

"""

    return routes_code


def _generate_crud_operations(schema: DatabaseSchema) -> str:
    """生成 CRUD 操作代码"""
    crud_code = '''from sqlalchemy.orm import Session
from app.models import *

class CRUDOperations:
    @staticmethod
    def get_all(db: Session, model_class):
        return db.query(model_class).all()

    @staticmethod
    def get_by_id(db: Session, model_class, item_id: int):
        return db.query(model_class).filter(model_class.id == item_id).first()

    @staticmethod
    def create(db: Session, model_class, item_data: dict):
        item = model_class(**item_data)
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    @staticmethod
    def update(db: Session, model_class, item_id: int, item_data: dict):
        item = db.query(model_class).filter(model_class.id == item_id).first()
        if item:
            for key, value in item_data.items():
                setattr(item, key, value)
            db.commit()
        return item

    @staticmethod
    def delete(db: Session, model_class, item_id: int):
        item = db.query(model_class).filter(model_class.id == item_id).first()
        if item:
            db.delete(item)
            db.commit()
        return item

'''

    return crud_code


def _generate_web_ui(schema: DatabaseSchema) -> str:
    """生成 Web UI 代码"""
    ui_code = '''from fastapi import FastAPI, Request
from fastapi.templating import Jinja2Templates

app = FastAPI(title="生成的数据库管理应用")
templates = Jinja2Templates(directory="templates")

@app.get("/")
async def home(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})

'''

    return ui_code


def _generate_main_file(schema: DatabaseSchema) -> str:
    """生成主程序文件"""
    main_code = '''from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.api import router

Base.metadata.create_all(bind=engine)

app = FastAPI(title="生成的数据库管理应用")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api/v1")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
'''

    return main_code


def _generate_requirements() -> str:
    """生成 requirements.txt"""
    return '''fastapi==0.104.1
uvicorn[standard]==0.24.0
sqlalchemy==2.0.23
pymysql==1.1.0
python-multipart==0.0.6
jinja2==3.1.2
pydantic==2.5.0
'''


def _get_project_structure(options: Dict[str, Any]) -> Dict[str, Any]:
    """获取项目结构"""
    return {
        "main.py": "应用入口文件",
        "requirements.txt": "依赖包列表",
        "app/": {
            "__init__.py": "包初始化文件",
            "database.py": "数据库连接配置",
            "models.py": "SQLAlchemy 模型定义",
            "api/": {
                "__init__.py": "API 包初始化",
                "routes.py": "API 路由定义"
            },
            "templates/": {
                "index.html": "首页模板"
            }
        }
    }


def _get_run_instructions() -> list[str]:
    """获取运行说明"""
    return [
        "1. 安装依赖：pip install -r requirements.txt",
        "2. 配置数据库连接信息",
        "3. 运行应用：python main.py",
        "4. 访问 http://localhost:8000 查看应用"
    ]


def _to_pascal_case(snake_str: str) -> str:
    """转换为 PascalCase"""
    return ''.join(word.capitalize() for word in snake_str.split('_'))


def _map_sql_type_to_sqlalchemy(data_type) -> str:
    """映射 SQL 类型到 SQLAlchemy 类型"""
    type_mapping = {
        "INT": "Integer",
        "BIGINT": "BigInteger",
        "VARCHAR": "String",
        "TEXT": "Text",
        "DECIMAL": "DECIMAL",
        "DATE": "Date",
        "DATETIME": "DateTime",
        "BOOLEAN": "Boolean",
        "JSON": "JSON"
    }

    return type_mapping.get(data_type.value if hasattr(data_type, 'value') else str(data_type), "String")