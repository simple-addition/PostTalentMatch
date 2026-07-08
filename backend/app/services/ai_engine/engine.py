import json
import hashlib
from app.config import OPENAI_API_KEY, OPENAI_BASE_URL


class AIPolicyEngine:
    """AI决策引擎 - 搜索策略决定（方案C：规则+大模型API结合）"""
    
    def __init__(self):
        self.api_key = OPENAI_API_KEY
        self.base_url = OPENAI_BASE_URL
    
    def parse_intent(self, task) -> dict:
        """解析搜索意图"""
        # 规则引擎：结构化搜索直接解析
        if task.name or task.company:
            return {
                "type": "structured",
                "name": task.name,
                "company": task.company,
                "position": task.position,
                "city": task.city,
                "years": task.years,
                "keywords": task.keywords,
                "search_targets": ["招聘平台", "社交平台", "企业信息"]
            }
        
        # 自然语言搜索：调用AI分析
        if self.api_key:
            return self._ai_parse(task.query)
        
        # 无API时降级为简单规则解析
        return {
            "type": "natural_language",
            "query": task.query,
            "search_targets": self._rule_extract_targets(task.query),
            "keywords": self._rule_extract_keywords(task.query)
        }
    
    def _ai_parse(self, query: str) -> dict:
        """调用大模型解析搜索意图"""
        prompt = f"""你是一个深度搜索策略引擎。分析以下搜索线索，提取关键信息：

搜索线索: {query}

请返回JSON格式：
{{
  "name": "提取的姓名或null",
  "company": "提取的公司名或null",
  "position": "提取的岗位或null",
  "city": "提取的城市或null",
  "keywords": ["提取的关键词列表"],
  "search_targets": ["建议的数据源列表，如：招聘平台/社交平台/企业信息/公开网页"],
  "expansion_hints": ["拓展搜索的建议方向"]
}}

只返回JSON，不要其他内容。"""
        
        try:
            from openai import OpenAI
            client = OpenAI(api_key=self.api_key, base_url=self.base_url)
            response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.1
            )
            return json.loads(response.choices[0].message.content)
        except Exception as e:
            # 降级为规则引擎
            return {
                "type": "degraded",
                "query": query,
                "search_targets": self._rule_extract_targets(query),
                "keywords": self._rule_extract_keywords(query)
            }
    
    def decide_next_search(self, task, current_state: dict) -> dict:
        """决定下一步搜索策略"""
        # 规则引擎：简单场景
        if self._is_simple_case(current_state):
            return self._rule_decide(current_state)
        
        # 复杂场景：调大模型API
        if self.api_key:
            return self._ai_decide(task, current_state)
        
        # 降级
        return self._rule_decide(current_state)
    
    def _is_simple_case(self, state: dict) -> bool:
        """判断是否为简单场景"""
        return len(state.get("known_candidates", [])) >= 1
    
    def _rule_decide(self, state: dict) -> dict:
        """规则引擎决定下一步"""
        known = state.get("known_candidates", [])
        sources_used = state.get("sources_used", [])
        
        # 如果已有候选人，优先交叉验证
        if len(known) > 0:
            return {
                "action": "verify_and_expand",
                "description": "已有候选人，进行交叉验证和拓展搜索",
                "next_queries": self._generate_verify_queries(known),
                "priority_sources": [s for s in ["社交平台", "企业信息"] if s not in sources_used]
            }
        
        # 否则继续初始搜索
        return {
            "action": "continue_search",
            "description": "继续多渠道搜索",
            "next_queries": self._generate_search_queries(state.get("keywords", [])),
            "priority_sources": [s for s in ["招聘平台", "社交平台"] if s not in sources_used]
        }
    
    def _ai_decide(self, task, state: dict) -> dict:
        """调用大模型决定下一步搜索策略"""
        prompt = f"""当前搜索状态：
任务: {task.query or task.name or '结构化搜索'}
已有候选人: {len(state.get('known_candidates', []))}人
已搜索源: {state.get('sources_used', [])}
最近发现: {state.get('latest_findings', [])[-5:] if state.get('latest_findings') else '无'}

请决定下一步搜索策略，返回JSON：
{{
  "action": "continue_search | verify_and_expand | expand_related | stop",
  "next_queries": ["下一步搜索关键词列表"],
  "priority_sources": ["优先数据源列表"],
  "reason": "决策理由"
}}

只返回JSON。"""
        
        try:
            from openai import OpenAI
            client = OpenAI(api_key=self.api_key, base_url=self.base_url)
            response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.1
            )
            return json.loads(response.choices[0].message.content)
        except Exception:
            return self._rule_decide(state)
    
    def _rule_extract_targets(self, query: str) -> list:
        """规则提取目标数据源"""
        targets = ["公开网页"]
        if any(kw in query for kw in ["猎头", "招聘", "候选人", "人选"]):
            targets.insert(0, "招聘平台")
        if any(kw in query for kw in ["公司", "企业", "商业"]):
            targets.append("企业信息")
        return list(set(targets))
    
    def _rule_extract_keywords(self, query: str) -> list:
        """规则提取关键词"""
        # 简化版：按空格和常见分隔符分割
        import re
        tokens = re.split(r'[\s,，、;；]+', query)
        return [t.strip() for t in tokens if len(t.strip()) > 1]
    
    def _generate_verify_queries(self, candidates: list) -> list:
        """生成验证查询"""
        queries = []
        for c in candidates[:3]:
            name = c.get('name', '')
            company = c.get('company', '')
            if name and company:
                queries.append(f"{name} {company} 履历")
                queries.append(f"{name} {company} 背景")
        return queries[:10]
    
    def _generate_search_queries(self, keywords: list) -> list:
        """生成搜索查询"""
        queries = []
        for kw in keywords[:5]:
            queries.append(kw)
        return queries[:10]

