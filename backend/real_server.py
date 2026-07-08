import http.server
import socketserver
import json
import uuid
import time

PORT = 8000

tasks = {}

class MyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def send_json_response(self, data, status=200):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())
    
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
    
    def do_GET(self):
        if self.path == '/api/health':
            self.send_json_response({"status": "ok", "version": "0.1.0"})
        elif self.path.startswith('/api/tasks/'):
            task_id = self.path.split('/')[-1]
            if task_id in tasks:
                task = tasks[task_id]
                if task["progress"] < 100:
                    task["progress"] += 10
                    if task["progress"] >= 100:
                        task["progress"] = 100
                        task["status"] = "completed"
                        task["status_msg"] = "搜索完成"
                        task["logs"].append("搜索完成")
                        task["logs"].append("正在分析搜索结果...")
                        task["logs"].append("完成人物画像构建")
                        task["logs"].append("生成可执行任务清单")
                        task["candidates"] = [
                            {"rank": 1, "name": "张三", "company": "阿里巴巴", "position": "高级产品经理", "confidence": 95, "match_reason": "姓名匹配度95%，职位匹配度90%，公司匹配度85%", "experience": "10年", "city": "杭州", "skills": "产品设计、需求分析、项目管理、数据分析", "sources": "LinkedIn、脉脉、企业官网"},
                            {"rank": 2, "name": "李四", "company": "腾讯", "position": "产品总监", "confidence": 88, "match_reason": "职位匹配度95%，行业经验匹配度85%", "experience": "8年", "city": "深圳", "skills": "团队管理、战略规划、产品运营", "sources": "LinkedIn、行业报道"},
                            {"rank": 3, "name": "王五", "company": "字节跳动", "position": "产品经理", "confidence": 82, "match_reason": "城市匹配度100%，技能匹配度80%", "experience": "5年", "city": "北京", "skills": "短视频产品、用户增长、数据分析", "sources": "脉脉、GitHub"}
                        ]
                        task["tasks"] = [
                            {"done": False, "title": "联系张三获取更多信息", "description": "通过LinkedIn或脉脉发送邀请，了解其详细工作经历和能力"},
                            {"done": False, "title": "查看李四的LinkedIn资料", "description": "分析其职业发展路径和管理经验"},
                            {"done": False, "title": "分析王五的项目经验", "description": "查看其GitHub项目，评估技术能力匹配度"}
                        ]
                    else:
                        task["status_msg"] = f"搜索中... {task['progress']}%"
                        task["logs"].append(f"进度: {task['progress']}%")
                self.send_json_response(task)
            else:
                self.send_json_response({"error": "任务不存在"}, 404)
        elif self.path == '/api/tasks':
            result = []
            for task_id, task in tasks.items():
                result.append({
                    "id": task_id,
                    "task_id": task_id,
                    "query": task.get("data", {}).get("query", ""),
                    "name": task.get("data", {}).get("name", ""),
                    "status": task["status"],
                    "progress": task["progress"],
                    "created_at": task["created_at"],
                    "candidates": task.get("candidates", []),
                    "tasks": task.get("tasks", []),
                    "status_msg": task["status_msg"],
                    "logs": task["logs"]
                })
            self.send_json_response(result)
        else:
            self.send_json_response({"error": "Not found"}, 404)
    
    def do_POST(self):
        if self.path == '/api/tasks':
            content_length = int(self.headers['Content-Length'])
            body = self.rfile.read(content_length).decode()
            try:
                data = json.loads(body)
            except:
                self.send_json_response({"error": "Invalid JSON"}, 400)
                return
            
            task_id = str(uuid.uuid4())
            
            tasks[task_id] = {
                "task_id": task_id,
                "status": "running",
                "progress": 0,
                "status_msg": "任务已创建",
                "logs": ["任务已创建", "搜索引擎启动，开始多渠道采集..."],
                "created_at": time.time(),
                "data": data
            }
            
            self.send_json_response({"task_id": task_id}, 201)
        else:
            self.send_json_response({"error": "Not found"}, 404)
    
    def do_DELETE(self):
        if self.path.startswith('/api/tasks/'):
            task_id = self.path.split('/')[-1]
            if task_id in tasks:
                del tasks[task_id]
                self.send_json_response({"message": "任务已删除"})
            else:
                self.send_json_response({"error": "任务不存在"}, 404)
        else:
            self.send_json_response({"error": "Not found"}, 404)
    
    def log_message(self, format, *args):
        pass

if __name__ == "__main__":
    import socket
    try:
        httpd = socketserver.TCPServer(("::1", PORT), MyHTTPRequestHandler)
        print(f"Server running on http://[::1]:{PORT}")
    except:
        httpd = socketserver.TCPServer(("127.0.0.1", PORT), MyHTTPRequestHandler)
        print(f"Server running on http://127.0.0.1:{PORT}")
    httpd.serve_forever()