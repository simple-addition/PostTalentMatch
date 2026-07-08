from sqlalchemy import Column, Integer, String, Text, DateTime, JSON, Float
from sqlalchemy.sql import func
from app.database import Base

class Task(Base):
    __tablename__ = "tasks"

    id = Column(String(36), primary_key=True)
    query = Column(Text, nullable=True)  # 自然语言查询
    name = Column(String(200), nullable=True)  # 结构化：姓名
    company = Column(String(500), nullable=True)  # 公司
    position = Column(String(500), nullable=True)  # 岗位
    city = Column(String(200), nullable=True)  # 城市
    years = Column(String(50), nullable=True)  # 年限
    keywords = Column(Text, nullable=True)  # 补充关键词
    depth = Column(String(20), default="standard")  # shallow/standard/deep
    top_n = Column(Integer, default=3)  # 目标数量
    timeout = Column(Integer, default=30)  # 超时分钟
    status = Column(String(20), default="pending")  # pending/searching/completed/failed
    progress = Column(Integer, default=0)
    status_msg = Column(Text, nullable=True)
    logs = Column(JSON, default=list)  # 搜索日志
    candidates = Column(JSON, default=list)  # 候选人员列表
    tasks = Column(JSON, default=list)  # 可执行任务清单
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

