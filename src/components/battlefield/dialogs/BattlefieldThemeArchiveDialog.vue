<template>
  <el-dialog
    :model-value="visible"
    class="bf-theme-archive-dialog"
    width="480px"
    :show-close="false"
    :close-on-click-modal="false"
    align-center
    @update:model-value="emit('update:visible', $event)"
  >
    <template #header>
      <div class="bf-theme-archive__head">
        <span class="bf-theme-archive__title">确认主题状态变更</span>
        <el-button class="bf-theme-archive__close" text @click="close">关闭</el-button>
      </div>
    </template>

    <div class="bf-theme-archive__banner" role="note">
      本次仅改变主题状态，不删除已关联事实、历史任务或证据。
    </div>
    <p v-if="theme" class="bf-theme-archive__theme-name">
      主题：{{ theme.name }}
    </p>

    <template #footer>
      <el-button @click="close">取消</el-button>
      <el-button type="primary" @click="confirm">确认变更</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
/**
 * 长期主题归档前确认：仅变更状态，不删关联数据（Mock 写 store.archiveTheme）。
 */
import type { LongTermTheme } from "@/types/battlefieldManagement";

defineProps<{
  visible: boolean;
  /** 即将归档的主题，用于展示名称 */
  theme: LongTermTheme | null;
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  confirm: [];
}>();

function close() {
  emit("update:visible", false);
}

function confirm() {
  emit("confirm");
  emit("update:visible", false);
}
</script>

<style scoped lang="scss">
@use "../battlefieldTokens.scss" as *;

.bf-theme-archive__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bf-theme-archive__title {
  font-size: 1rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-theme-archive__close {
  color: $bf-text-muted !important;
}

.bf-theme-archive__banner {
  padding: 12px 14px 12px 16px;
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.55;
  color: $bf-text-muted;
  background: rgba(37, 99, 235, 0.12);
  border: 1px solid rgba(59, 130, 246, 0.35);
  border-left: 3px solid $bf-accent;
  border-radius: 6px;
}

.bf-theme-archive__theme-name {
  margin: 14px 0 0;
  font-size: 0.85rem;
  color: $bf-text;
}
</style>