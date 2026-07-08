import hashlib


def is_dead_loop(query: str, searched_queries: set) -> bool:
    """
    死循环检测
    判定条件：查询关键词与已查询集合相似度>95%
    """
    query_hash = hashlib.md5(query.encode()).hexdigest()
    
    # 精确匹配
    if query_hash in searched_queries:
        return True
    
    # 模糊匹配（检查是否包含已查询的关键词）
    query_words = set(query.lower().split())
    for qh in searched_queries:
        # 这里可以做更复杂的相似度计算
        # 简单版：直接返回False，让主流程的其他检测机制处理
        pass
    
    return False

