from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
from sqlalchemy.orm import Session
import uuid

from app.database import get_db
from app.models.task import Task
from app.services.search import SearchService

router = APIRouter(prefix="/tasks", tags=["tasks"])


class CreateTaskSimple(BaseModel):
    mode: str = "simple"
    query: str = Field(..., description="自然语言搜索线索")
    depth: str = "standard"
    top_n: int = Field(3, ge=1, le=20)
    timeout: int = Field(30, ge=5, le=120)


class CreateTaskStructured(BaseModel):
    mode: str = "structured"
    name: Optional[str] = None
    company: Optional[str] = None
    position: Optional[str] = None
    city: Optional[str] = None
    years: Optional[str] = None
    keywords: Optional[str] = None
    depth: str = "standard"
    top_n: int = Field(3, ge=1, le=20)
    timeout: int = Field(30, ge=5, le=120)


@router.post("")
def create_task(payload: CreateTaskSimple | CreateTaskStructured, db: Session = Depends(get_db)):
    task_id = str(uuid.uuid4())[:8]
    
    # 构建任务
    if hasattr(payload, 'query') and payload.query:
        task = Task(
            id=task_id,
            query=payload.query,
            depth=payload.depth,
            top_n=payload.top_n,
            timeout=payload.timeout,
            status="pending",
            logs=[]
        )
    else:
        task = Task(
            id=task_id,
            name=payload.name,
            company=payload.company,
            position=payload.position,
            city=payload.city,
            years=payload.years,
            keywords=payload.keywords,
            depth=payload.depth,
            top_n=payload.top_n,
            timeout=payload.timeout,
            status="pending",
            logs=[]
        )
    
    db.add(task)
    db.commit()
    db.refresh(task)
    
    # 异步启动搜索
    from fastapi import BackgroundTasks
    # 注意：实际项目中需要更好的异步任务管理（Celery/RQ）
    # 这里简化为返回task_id，前端轮询
    
    return {"task_id": task_id, "status": "pending"}


@router.get("")
def list_tasks(db: Session = Depends(get_db)):
    tasks = db.query(Task).order_by(Task.created_at.desc()).all()
    return tasks


@router.get("/{task_id}")
def get_task(task_id: str, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    return task

