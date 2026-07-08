import asyncio
import time
from app.services.search.cycl_detector import is_dead_loop
from app.services.search.plugins import get_plugin


class SearchOrchestrator:
    """搜索编排器 - 多源数据采集 + 死循环检测 + 分支切换"""
    
    def __init__(self):
        self.searched_queries = set()  # 已查询集合
        self.max_depth = 5  # 最大搜索深度
        self.branch_timeout = 600  # 单分支超时（秒）
    
    async def search(self, task, intent: dict, ai_engine, max_time: int, top_n: int) -> tuple:
        """
        执行自适应搜索
        返回: (candidates, logs)
        """
        candidates = []
        logs = []
        start_time = time.time()
        
        # 搜索状态
        state = {
            "known_candidates": candidates,
            "sources_used": [],
            "latest_findings": [],
            "depth": 0,
            "queries_executed": 0
        }
        
        # 初始查询关键词
        current_queries = self._get_initial_queries(intent)
        
        while time.time() - start_time < max_time:
            if len(candidates) >= top_n:
                logs.append({"time": self._fmt_time(), "msg": f"已达到目标数量 {top_n}，停止搜索"})
                break
            
            if not current_queries:
                logs.append({"time": self._fmt_time(), "msg": "没有更多查询关键词，搜索完成"})
                break
            
            # AI决策下一步
            decision = ai_engine.decide_next_search(task, state)
            
            queries = decision.get("next_queries", current_queries)
            priority_sources = decision.get("priority_sources", [])
            
            logs.append({"time": self._fmt_time(), "msg": f"AI决策: {decision.get('reason', decision.get('action', ''))}"})
            
            # 并行执行搜索
            found = await self._execute_search_round(
                queries[:5],  # 每轮最多5个查询
                priority_sources,
                state,
                logs,
                task.timeout
            )
            
            candidates.extend(found)
            state["known_candidates"] = candidates
            state["queries_executed"] += len(queries)
            
            # 去重
            candidates = self._dedup(candidates)
            
            # 更新下一轮查询
            if len(candidates) >= top_n:
                current_queries = []
            else:
                current_queries = []  # 由AI决策生成
            
            # 更新进度
            elapsed = int(time.time() - start_time)
            state["depth"] += 1
            
        return candidates[:top_n], logs
    
    def _get_initial_queries(self, intent: dict) -> list:
        """获取初始搜索关键词"""
        queries = []
        if intent.get("name"):
            queries.append(intent["name"])
        if intent.get("company"):
            queries.append(intent["company"])
        if intent.get("position"):
            queries.append(intent["position"])
        if intent.get("city"):
            queries.append(intent["city"])
        queries.extend(intent.get("keywords", []))
        
        # 组合查询
        if intent.get("name") and intent.get("company"):
            queries.append(f"{intent['name']} {intent['company']}")
        if intent.get("name") and intent.get("position"):
            queries.append(f"{intent['name']} {intent['position']}")
            
        return queries
    
    async def _execute_search_round(self, queries: list, priority_sources: list, 
                                     state: dict, logs: list, max_branch_time: int) -> list:
        """执行一轮搜索"""
        new_candidates = []
        
        for query in queries:
            if time.time() - state.get("_round_start", time.time()) > max_branch_time:
                logs.append({"time": self._fmt_time(), "msg": f"分支超时，停止搜索: {query}"})
                break
            
            # 死循环检测
            if is_dead_loop(query, self.searched_queries):
                logs.append({"time": self._fmt_time(), "msg": f"死循环检测: 跳过重复查询 [{query[:50]}]"})
                continue
            
            self.searched_queries.add(hashlib.md5(query.encode()).hexdigest())
            
            logs.append({"time": self._fmt_time(), "msg": f"搜索中: {query[:80]}"})
            
            # 按优先级选择数据源
            sources = priority_sources or ["all"]
            for source in sources:
                try:
                    plugin = get_plugin(source)
                    if plugin:
                        results = await plugin.search(query)
                        if results:
                            state["sources_used"].append(source)
                            new_candidates.extend(results)
                            logs.append({"time": self._fmt_time(), "msg": f"  → {source}: 找到 {len(results)} 条结果"})
                            state["latest_findings"].append({
                                "source": source,
                                "query": query,
                                "count": len(results)
                            })
                            break  # 找到结果就停止
                except Exception as e:
                    logs.append({"time": self._fmt_time(), "msg": f"  → {source} 失败: {str(e)[:50]}"})
        
        return new_candidates
    
    def _dedup(self, candidates: list) -> list:
        """候选人去重"""
        seen = set()
        unique = []
        for c in candidates:
            key = c.get("name", "") + c.get("company", "")
            if key not in seen:
                seen.add(key)
                unique.append(c)
        return unique
    
    def _fmt_time(self) -> str:
        from datetime import datetime
        return datetime.now().strftime("%H:%M:%S")

