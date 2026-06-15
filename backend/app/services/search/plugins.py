import hashlib


# 注册的数据源插件（可热插拔）
_plugins = {}


def register_plugin(name, plugin_cls):
    """注册数据源插件"""
    _plugins[name] = plugin_cls


def get_plugin(name: str):
    """获取数据源插件"""
    if name == "all":
        return list(_plugins.values())
    return _plugins.get(name)


def list_plugins():
    """列出所有已注册插件"""
    return list(_plugins.keys())


# ==================== 模拟数据源插件 ====================

class BasePlugin:
    """数据源插件基类"""
    name = ""
    description = ""
    
    async def search(self, query: str) -> list:
        """执行搜索，返回候选人列表"""
        raise NotImplementedError


class MockPlugin(BasePlugin):
    """模拟插件 - 用于开发测试"""
    name = "mock"
    description = "模拟数据源（开发用）"
    
    async def search(self, query: str) -> list:
        # 模拟搜索结果
        return [
            {
                "name": "张三",
                "company": "某互联网公司",
                "position": "电商运营总监",
                "experience": "8年",
                "city": "杭州",
                "skills": "电商运营, 团队管理, 数据分析",
                "sources": "模拟数据源",
                "match_reason": "匹配度高",
                "confidence": 0,  # 由交叉验证计算
                "contacts": [],
                "background": "8年电商运营经验，曾管理10人以上团队"
            },
            {
                "name": "李四",
                "company": "某电商公司",
                "position": "运营经理",
                "experience": "5年",
                "city": "杭州",
                "skills": "电商运营, 用户增长",
                "sources": "模拟数据源",
                "match_reason": "匹配度中",
                "confidence": 0,
                "contacts": [],
                "background": "5年电商运营经验"
            }
        ]


class LiepinPlugin(BasePlugin):
    """猎聘数据源插件"""
    name = "猎聘"
    description = "猎聘平台数据"
    
    async def search(self, query: str) -> list:
        # 待实现：对接猎聘API或爬虫
        return []


class MaimaiPlugin(BasePlugin):
    """脉脉数据源插件"""
    name = "脉脉"
    description = "脉脉社交平台数据"
    
    async def search(self, query: str) -> list:
        # 待实现：爬取脉脉公开信息
        return []


class QccPlugin(BasePlugin):
    """企查查数据源插件"""
    name = "企查查"
    description = "企业信息数据"
    
    async def search(self, query: str) -> list:
        # 待实现：企查查API
        return []


# 注册默认插件
register_plugin("mock", MockPlugin)
register_plugin("猎聘", LiepinPlugin)
register_plugin("脉脉", MaimaiPlugin)
register_plugin("企查查", QccPlugin)

