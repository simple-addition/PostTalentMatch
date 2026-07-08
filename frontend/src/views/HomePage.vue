<template>
  <div style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);padding:24px">
    <div style="text-align:center;margin-bottom:48px">
      <h1 style="font-size:42px;color:#fff;font-weight:700;margin-bottom:12px;text-shadow:0 2px 10px rgba(0,0,0,0.3)">🔍 求职者全维度深度评估系统</h1>
      <p style="font-size:18px;color:rgba(255,255,255,0.85)">AI 驱动的职位与简历智能匹配分析平台</p>
    </div>
    <div style="display:flex;gap:32px;flex-wrap:wrap;justify-content:center;max-width:900px">
      <div @click=".push('/search')" style="width:380px;padding:40px 32px;background:#fff;border-radius:20px;cursor:pointer;box-shadow:0 10px 40px rgba(0,0,0,0.15);transition:all 0.3s ease;text-align:center" @mouseenter=".target.style.transform='translateY(-8px)'" @mouseleave=".target.style.transform='translateY(0)'">
        <div style="font-size:64px;margin-bottom:16px">🎯</div>
        <h2 style="font-size:24px;color:#303133;margin-bottom:12px">狩头公司岗位简历评估</h2>
        <p style="font-size:14px;color:#909399;line-height:1.8;text-align:left">适合狩头顾问使用，支持全网信息采集与 18 项多维度深度分析。包含企业研判、岗位拆解、简历诊断、面试筹备全流程。</p>
        <div style="margin-top:24px;padding:10px 24px;background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;border-radius:30px;display:inline-block;font-size:15px;font-weight:600">进入全维度分析 →</div>
      </div>
      <div @click=".push('/hr-screening')" style="width:380px;padding:40px 32px;background:#fff;border-radius:20px;cursor:pointer;box-shadow:0 10px 40px rgba(0,0,0,0.15);transition:all 0.3s ease;text-align:center" @mouseenter=".target.style.transform='translateY(-8px)'" @mouseleave=".target.style.transform='translateY(0)'">
        <div style="font-size:64px;margin-bottom:16px">🧑‍💼</div>
        <h2 style="font-size:24px;color:#303133;margin-bottom:12px">公司人事简历筛选</h2>
        <p style="font-size:14px;color:#909399;line-height:1.8;text-align:left">适合 HR / 招聘主管使用，支持一次性上传最多 100 份简历，系统自动对照岗位要求进行匹配度评估排序，筛选出前 15 名候选人。</p>
        <div style="margin-top:24px;padding:10px 24px;background:linear-gradient(135deg,#43e97b,#38f9d7);color:#fff;border-radius:30px;display:inline-block;font-size:15px;font-weight:600">进入简历筛选 →</div>
      </div>
    </div>
    <div style="margin-top:48px;display:flex;gap:16px;align-items:center">
      <el-button @click=".push('/config')" size="large" style="background:rgba(255,255,255,0.2);color:#fff;border:1px solid rgba(255,255,255,0.3);font-size:16px;padding:12px 32px;border-radius:30px;backdrop-filter:blur(10px)">⚙️ 全局配置</el-button>
      <el-select v-model="currentLang" size="large" style="width:150px" @change="switchLang">
        <el-option label="中文 (简体)" value="zh-CN" />
        <el-option label="English" value="en" />
      </el-select>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLang } from "../lang"
const { t, currentLang, switchLang } = useLang()
</script>
