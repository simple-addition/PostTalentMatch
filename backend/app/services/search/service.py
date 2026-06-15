import json
import asyncio
import time
from datetime import datetime
from sqlalchemy.orm import Session
import uuid

from app.models.task import Task


class SearchService:
    """搜索服务 - 核心编排器"""
    
    async def execute(self, db: Session, task_id: str):
        """执行搜索任务"""
        from app.services.search.orchestrator import SearchOrchestrator
        from app.services.ai_engine import AIPolicyEngine
        from app.services.verification import CrossVerifier
        from app.services.report import ReportGenerator
        
        task = db.query(Task).filter(Task.id == task_id).first()
        if not task:
            return
        
        task.status = "searching"
        task.logs = []
        db.commit()
        
        try:
            ai_engine = AIPolicyEngine()
            orchestrator = SearchOrchestrator()
            verifier = CrossVerifier()
            reporter = ReportGenerator()
            
            # 步骤1: 解析搜索意图
            _add_log(task, "正在解析搜索意图...")
            intent = ai_engine.parse_intent(task)
            _add_log(task, f"搜索意图解析完成")
            
            # 步骤2: 启动自适应搜索
            _add_log(task, "启动多渠道数据采集...")
            candidates, logs = await orchestrator.search(
                task=task, intent=intent, ai_engine=ai_engine,
                max_time=task.timeout * 60, top_n=task.top_n
            )
            
            task.logs = logs
            task.progress = 60
            
            # 步骤3: 交叉验证
            _add_log(task, "进行中交叉验证...")
            verified = verifier.verify(candidates)
            task.progress = 80
            
            # 步骤4: 排序 & 收敛
            _add_log(task, "排序收敛，生成最终排名...")
            ranked = sorted(verified, key=lambda x: x.get('confidence', 0), reverse=True)
            ranked = ranked[:task.top_n]
            
            task.candidates = ranked
            task.progress = 100
            task.status = "completed"
            task.tasks = reporter.generate_tasks(ranked, task)
            db.commit()
            
        except Exception as e:
            task.status = "failed"
            task.status_msg = str(e)
            _add_log(task, f"搜索失败: {str(e)}")
            db.commit()
    
    async def get_status(self, db: Session, task_id: str) -> dict:
        task = db.query(Task).filter(Task.id == task_id).first()
        return {
            "id": task.id,
            "status": task.status,
            "progress": task.progress,
            "status_msg": task.status_msg,
            "logs": task.logs,
            "candidates": task.candidates,
            "tasks": task.tasks
        }


def _add_log(task: Task, msg: str):
    if task.logs is None:
        task.logs = []
    task.logs.append({
        "time": datetime.now().strftime("%H:%M:%S"),
        "msg": msg
    })

