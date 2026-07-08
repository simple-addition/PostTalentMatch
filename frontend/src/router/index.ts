import { createRouter, createWebHistory } from "vue-router"
import SearchPage from "../views/SearchPage.vue"
import ResultPage from "../views/ResultPage.vue"
import TasksPage from "../views/TasksPage.vue"
import HomePage from "../views/HomePage.vue"
import HRScreeningPage from "../views/HRScreeningPage.vue"
import HRResultPage from "../views/HRResultPage.vue"
import SettingsPage from "../views/SettingsPage.vue"

const routes = [
  { path: "/", name: "Home", component: HomePage },
  { path: "/search", name: "Search", component: SearchPage },
  { path: "/result/:id", name: "Result", component: ResultPage },
  { path: "/tasks", name: "Tasks", component: TasksPage },
  { path: "/hr-screening", name: "HRScreening", component: HRScreeningPage },
  { path: "/hr-result/:id", name: "HRResult", component: HRResultPage },
  { path: "/config", name: "Config", component: SettingsPage },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router