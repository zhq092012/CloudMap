<template>
  <el-dialog
    :model-value="visible"
    class="bf-theme-progress-dialog"
    title="主题进展"
    width="560px"
    :close-on-click-modal="false"
    destroy-on-close
    @update:model-value="emit('update:visible', $event)"
  >
    <p class="bf-theme-progress__hint">进展内容占位，后期对接接口与时间线组件。</p>
    <el-input
      v-model="note"
      type="textarea"
      :rows="7"
      class="bf-theme-progress__textarea"
      placeholder="填写本主题的进展说明（Mock 写入 store.progressNotes）"
    />
    <template #footer>
      <el-button @click="close">取消</el-button>
      <el-button type="primary" @click="submit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
/**
 * 长期主题进展备注编辑（Mock 写入 battlefieldStore.recordThemeProgress）。
 */
import { ref, watch } from "vue";
import type { LongTermTheme } from "@/types/battlefieldManagement";

const props = defineProps<{
  visible: boolean;
  theme: LongTermTheme | null;
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  submit: [note: string];
}>();

const note = ref("");

/**
 * 监听弹窗打开与主题 id。
 * 回调不返回清理函数。
 * 作用：打开时灌入当前主题的进展备注字符串（避免 structuredClone 响应式对象）。
 */
watch(
  () => [props.visible, props.theme?.id] as const,
  ([open, themeId]) => {
    if (!open || !themeId || !props.theme) return;
    note.value = props.theme.progressNotes;
  },
);

function close() {
  emit("update:visible", false);
}

function submit() {
  emit("submit", note.value.trim());
  emit("update:visible", false);
}
</script>

<style scoped lang="scss">
@use "../battlefieldTokens.scss" as *;

.bf-theme-progress__hint {
  margin: 0 0 12px;
  font-size: 0.8rem;
  line-height: 1.5;
  color: $bf-text-muted;
}

.bf-theme-progress__textarea :deep(textarea) {
  font-size: 0.9rem;
  line-height: 1.55;
}
</style>