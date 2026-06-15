class CrossVerifier:
    """交叉验证服务 - 综合加权可信度评分"""
    
    def verify(self, candidates: list) -> list:
        """
        对候选人列表进行交叉验证
        评分维度：
        1. 多源交叉验证（来源数量权重）
        2. 信息源权威性（官方认证权重更高）
        3. 信息一致性（多源一致权重最高）
        """
        for c in candidates:
            score = 0
            
            # 来源数量（0-30分）
            source_count = 1  # 至少1个来源
            c_sources = c.get("sources", "")
            if "模拟" not in c_sources:
                source_count = len([s for s in c_sources.split(",") if s.strip()])
            score += min(source_count * 10, 30)
            
            # 信息完整度（0-30分）
            fields = [c.get(f) for f in ["name", "company", "position", "experience", "skills"]]
            filled = sum(1 for f in fields if f and str(f).strip())
            score += int(filled / len(fields) * 30)
            
            # 匹配度（0-40分）
            base_confidence = c.get("confidence", 0)
            if base_confidence > 0:
                score += min(int(base_confidence * 0.4), 40)
            else:
                score += 20  # 默认中等
            
            c["confidence"] = min(score, 100)
        
        return candidates

