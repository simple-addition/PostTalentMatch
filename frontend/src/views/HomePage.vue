﻿﻿﻿﻿﻿<template>
  <div class="home-page">
    <div class="home-header">
      <h1 class="home-title">职位与简历智能匹配分析平台</h1>
      <p class="home-subtitle">AI 驱动的深度评估系统</p>
      <div class="home-lang-bar">
        <el-select v-model="currentLang" size="small" style="width:130px" @change="switchLang">
          <el-option label="中文 (简体)" value="zh-CN" />
          <el-option label="English" value="en" />
        </el-select>
        <el-button @click="$router.push('/config')" size="small" class="cfg-btn">⚙️ 全局配置</el-button>
      </div>
    </div>
    <div class="home-cards">
      <div class="home-card" @click="$router.push('/search')">
        <div class="card-icon-wrap blue">
          <svg class="card-icon" viewBox="0 0 24 24" fill="none" stroke="#1890ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="3"/>
  <circle cx="12" cy="12" r="8"/>
  <circle cx="12" cy="12" r="11"/>
  <line x1="12" y1="1" x2="12" y2="4"/>
  <line x1="12" y1="20" x2="12" y2="23"/>
  <line x1="1" y1="12" x2="4" y2="12"/>
  <line x1="20" y1="12" x2="23" y2="12"/>
</svg>
        </div>
        <h2 class="card-title">狩头公司岗位简历评估</h2>
        <p class="card-desc">适合狩头顾问使用，支持全网信息采集与 18 项多维度深度分析。包含企业研判、岗位拆解、简历诊断、面试筹备全流程。</p>
        <div class="card-action blue-bg">进入全维度分析 →</div>
      </div>
      <div class="home-card" @click="$router.push('/hr-screening')">
        <div class="card-icon-wrap green">
          <svg class="card-icon" viewBox="0 0 24 24" fill="none" stroke="#52c41a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
  <circle cx="8.5" cy="7" r="4"/>
  <polyline points="17 11 19 13 23 9"/>
</svg>
        </div>
        <h2 class="card-title">公司人事简历筛选</h2>
        <p class="card-desc">适合 HR / 招聘主管使用，支持一次性上传最多 100 份简历，系统自动对照岗位要求进行匹配度评估排序，筛选出前 15 名候选人。</p>
        <div class="card-action green-bg">进入简历筛选 →</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLang } from "../lang"
const { t, currentLang, switchLang } = useLang()
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #f0f2f5;
  padding: 24px;
}
.home-header {
  text-align: center;
  margin-bottom: 56px;
}
.home-title {
  font-size: 32px;
  color: #1a1a2e;
  font-weight: 700;
  margin: 0 0 8px;
  letter-spacing: 1px;
}
.home-subtitle {
  font-size: 16px;
  color: #8c8c8c;
  margin: 0 0 24px;
}
.home-lang-bar {
  display: flex;
  gap: 12px;
  justify-content: center;
  align-items: center;
}
.cfg-btn {
  background: #fff !important;
  border: 1px solid #d9d9d9 !important;
  color: #595959 !important;
  border-radius: 6px !important;
  padding: 5px 16px !important;
}
.home-cards {
  display: flex;
  gap: 40px;
  justify-content: center;
  max-width: 800px;
  width: 100%;
}
.home-card {
  flex: 1;
  max-width: 360px;
  background: #fff;
  border-radius: 16px;
  padding: 40px 32px;
  cursor: pointer;
  transition: all 0.25s ease;
  box-shadow: 0 2px 12px rgba(0,0,0,0.06);
  text-align: center;
}
.home-card:hover {
  box-shadow: 0 8px 32px rgba(0,0,0,0.10);
  transform: translateY(-4px);
}
.card-icon-wrap {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
}
.card-icon-wrap.blue { background: #e6f7ff; }
.card-icon-wrap.green { background: #f6ffed; }
.card-icon { width: 36px; height: 36px; }
.card-title {
  font-size: 20px;
  color: #262626;
  font-weight: 600;
  margin: 0 0 12px;
}
.card-desc {
  font-size: 13px;
  color: #8c8c8c;
  line-height: 1.8;
  text-align: left;
  margin: 0 0 24px;
}
.card-action {
  display: inline-block;
  padding: 8px 28px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
  color: #fff;
}
.blue-bg { background: linear-gradient(135deg, #1890ff, #36cfc9); }
.green-bg { background: linear-gradient(135deg, #52c41a, #73d13d); }
</style>
