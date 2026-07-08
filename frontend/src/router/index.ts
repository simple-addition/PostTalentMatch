import { createRouter, createWebHistory } from "vue-router"
import SearchPage from "../views/SearchPage.vue"
import ResultPage from "../views/ResultPage.vue"
import TasksPage from "../views/TasksPage.vue"
import SettingsPage from "../views/SettingsPage.vue"

const routes = [
  { path: "/", redirect: "/search" },
  { path: "/search", name: "Search", component: SearchPage },
  { path: "/result/:id", name: "Result", component: ResultPage },
  { path: "/tasks", name: "Tasks", component: TasksPage },
  { path: "/config", name: "Config", component: SettingsPage },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router