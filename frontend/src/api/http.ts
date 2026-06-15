import axios from "axios"
import { ElMessage } from "element-plus"

const api = axios.create({
  baseURL: "/api",
  timeout: 120000,
  headers: { "Content-Type": "application/json" },
})

api.interceptors.request.use((config) => {
  console.log('[API]', config.method?.toUpperCase(), config.url)
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg = err.response?.data?.detail || err.response?.data?.error || err.message || '请求失败'
    ElMessage.error(msg)
    return Promise.reject(err)
  }
)

export default api