<template>
  <el-dialog
    :model-value="visible"
    title="主题进展"
    width="520px"
    @update:model-value="emit('update:visible', $event)"
  >
    <p class="bf-dialog-hint">进展内容占位，后期对接接口与时间线组件。</p>
    <el-input v-model="note" type="textarea" :rows="4" placeholder="填写进展备注（Mock 写入 store）" />
    <template #footer>
      <el-button @click="emit('update:visible', false)">取消</el-button>
      <el-button type="primary" @click="submit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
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

watch(
  () => props.visible,
  (v) => {
    if (v && props.theme) note.value = props.theme.progressNotes;
  },
);

function submit() {
  emit("submit", note.value);
  emit("update:visible", false);
}
</script>

<style scoped>
.bf-dialog-hint {
  margin: 0 0 8px;
  font-size: 12px;
  color: #9ca3af;
}
</style>