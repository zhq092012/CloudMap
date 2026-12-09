<template>
  <!-- 战场管理页顶栏：标题 + 全球空间 / 新建战场 -->
  <header class="bf-page-header">
    <div class="bf-page-header__titles">
      <h1 class="bf-page-header__title">战场管理</h1>
      <p class="bf-page-header__subtitle">管理关注区域与长期主题</p>
    </div>
    <div class="bf-page-header__actions">
      <el-button class="bf-header-btn-secondary" @click="emit('global-space')">全球空间</el-button>
      <el-button type="primary" @click="emit('create')">新建战场</el-button>
    </div>
  </header>
</template>

<script setup lang="ts">
/** 战场管理页顶栏；战场级操作由父页面接弹窗或 store。 */
const emit = defineEmits<{
  "global-space": [];
  create: [];
}>();
</script>

<style scoped lang="scss">
@use "./battlefieldTokens.scss" as *;

.bf-page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 16px;
}

.bf-page-header__title {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-page-header__subtitle {
  margin: 4px 0 0;
  font-size: 0.88rem;
  color: $bf-text-muted;
}

.bf-page-header__actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

/* 顶栏次级按钮：兜底暗色（防止全局样式未命中） */
.bf-page-header__actions :deep(.bf-header-btn-secondary.el-button) {
  color: #cbd5e1 !important;
  background-color: #1a2332 !important;
  border-color: #2d3a4d !important;
}

.bf-page-header__actions :deep(.bf-header-btn-secondary.el-button:hover) {
  color: #93c5fd !important;
  background-color: rgba(59, 130, 246, 0.14) !important;
  border-color: rgba(59, 130, 246, 0.45) !important;
}
</style>