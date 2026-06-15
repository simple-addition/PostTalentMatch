import axios from 'axios'
import { message } from 'antd'

const api = axios.create({
  baseURL: '/api',
  timeout: 120000,
  headers: { 'Content-Type': 'application/json' }
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg = err.response?.data?.error || err.message || '请求失败'
    message.error(msg)
    return Promise.reject(err)
  }
)

// ====== 设置相关 ======
export const getDefaultUrls = () => api.get('/settings/default-urls/list').then(r => r.data)
export const saveDefaultUrls = (urls: any[]) => api.put('/settings/default-urls', { urls }).then(r => r.data)
export const addDefaultUrl = (url: string, type: string) => api.post('/settings/default-urls/add', { url, type }).then(r => r.data)
export const deleteDefaultUrl = (index: number) => api.delete(`/settings/default-urls/${index}`).then(r => r.data)
export const clearDefaultUrls = () => api.delete('/settings/default-urls').then(r => r.data)

// ====== 任务相关 ======
export const createTask = (query: string, tempUrls: string[]) =>
  api.post('/tasks', { query, tempUrls }).then(r => r.data)

export const getTasks = () => api.get('/tasks').then(r => r.data)
export const getTask = (taskId: string) => api.get(`/tasks/${taskId}`).then(r => r.data)
export const deleteTask = (taskId: string) => api.delete(`/tasks/${taskId}`).then(r => r.data)
export const retryNode = (taskId: string, nodeId: string) =>
  api.post(`/tasks/${taskId}/retry/${nodeId}`).then(r => r.data)

export const uploadResume = (taskId: string, file: File) => {
  const formData = new FormData()
  formData.append('file', file)
  return api.post(`/tasks/${taskId}/upload-resume`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000
  }).then(r => r.data)
}

// ====== 分析相关 (SSE) ======
export const startAnalysis = (taskId: string, callbacks: {
  onNodeStatus?: (nodeId: string, status: string) => void
  onNodeComplete?: (data: any) => void
  onProgress?: (progress: number) => void
  onComplete?: (overallScore: number) => void
  onError?: (error: string) => void
}) => {
  const token = localStorage.getItem('auth_token') || ''
  const url = `${window.location.protocol}//${window.location.hostname}:8000/api/analyze/start/${taskId}`
  
  const eventSource = new EventSource(url)
  
  eventSource.addEventListener('node_status', (event) => {
    const data = JSON.parse(event.data)
    callbacks.onNodeStatus?.(data.node_id, data.status)
  })
  
  eventSource.addEventListener('node_complete', (event) => {
    const data = JSON.parse(event.data)
    callbacks.onNodeComplete?.(data)
  })
  
  eventSource.addEventListener('progress', (event) => {
    const data = JSON.parse(event.data)
    callbacks.onProgress?.(data.progress)
  })
  
  eventSource.addEventListener('complete', (event) => {
    const data = JSON.parse(event.data)
    callbacks.onComplete?.(data.overall_score)
    eventSource.close()
  })
  
  eventSource.onerror = (err) => {
    callbacks.onError?.('SSE连接断开')
    eventSource.close()
  }
  
  return eventSource
}

export default api
