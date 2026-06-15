import os

# 数据库
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./deep_search.db")

# AI
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_BASE_URL = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")

# 应用
APP_NAME = "Deep Search"
DEBUG = os.getenv("DEBUG", "false").lower() == "true"
SECRET_KEY = os.getenv("SECRET_KEY", "change-me-in-production")

