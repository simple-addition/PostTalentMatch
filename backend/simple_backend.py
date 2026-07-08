from http.server import HTTPServer, BaseHTTPRequestHandler
import json
import uuid
import time

# 模拟任务存储
tasks = {}

class Handler(BaseHTTPRequestHandler):
    def send_json(self, data, status=200):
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
            self.send_json({"status": "ok", "version": "0.1.0"})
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
                    else:
                        task["status_msg"] = f"搜索中... {task['progress']}%"
                        task["logs"].append(f"进度: {task['progress']}%")
                self.send_json(task)
            else:
                self.send_json({"error": "任务不存在"}, 404)
        elif self.path == '/api/tasks':
            self.send_json(list(tasks.values()))
        else:
            self.send_json({"error": "Not found"}, 404)
    
    def do_POST(self):
        if self.path == '/api/tasks':
            content_length = int(self.headers['Content-Length'])
            body = self.rfile.read(content_length).decode()
            data = json.loads(body)
            task_id = str(uuid.uuid4())
            
            tasks[task_id] = {
                "task_id": task_id,
                "status": "running",
                "progress": 0,
                "status_msg": "任务已创建",
                "logs": ["任务已创建"],
                "created_at": time.time(),
                "data": data
            }
            
            self.send_json({"task_id": task_id}, 201)
        else:
            self.send_json({"error": "Not found"}, 404)
    
    def do_DELETE(self):
        if self.path.startswith('/api/tasks/'):
            task_id = self.path.split('/')[-1]
            if task_id in tasks:
                del tasks[task_id]
                self.send_json({"message": "任务已删除"})
            else:
                self.send_json({"error": "任务不存在"}, 404)
        else:
            self.send_json({"error": "Not found"}, 404)
    
    def log_message(self, format, *args):
        pass

def run():
    server = HTTPServer(('127.0.0.1', 8000), Handler)
    print('Server running on http://127.0.0.1:8000')
    server.serve_forever()

if __name__ == '__main__':
    run()