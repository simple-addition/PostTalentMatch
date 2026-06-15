import sys
import asyncio

try:
    from uvicorn.main import main
    sys.exit(main())
except ImportError as e:
    print(f"Import error: {e}")
    sys.exit(1)