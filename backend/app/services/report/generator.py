class ReportGenerator:
    """报告生成服务"""
    
    def generate_tasks(self, candidates: list, task) -> list:
        """生成可执行任务清单"""
        tasks = []
        
        if not candidates:
            return tasks
        
        top = candidates[0]
        
        # 基础任务
        tasks.append({
            "title": f"联系候选人 {top.get('name', '未知')}",
            "description": f"通过猎聘/脉脉发送邀约消息，提及候选人曾在{top.get('company', '某公司')}的经历",
            "done": False
        })
        tasks.append({
            "title": f"核实候选人背景",
            "description": f"交叉验证{top.get('name', '未知')}的职业履历，对比{top.get('sources', '')}信息",
            "done": False
        })
        tasks.append({
            "title": "准备面试安排",
            "description": "根据候选人画像准备面试问题，重点考察匹配度最高的技能",
            "done": False
        })
        
        # 如有其他候选，建议对比
        if len(candidates) > 1:
            names = "、".join([c.get("name", "未知") for c in candidates[1:]])
            tasks.append({
                "title": f"对比其他候选人",
                "description": f"对比{names}，综合评估后确定最终联系顺序",
                "done": False
            })
        
        return tasks
    
    async def generate_pdf(self, task) -> bytes:
        """生成PDF报告（待接入WeasyPrint）"""
        # 当前返回模拟数据，后续替换为真实PDF生成
        return b"mock pdf content"

