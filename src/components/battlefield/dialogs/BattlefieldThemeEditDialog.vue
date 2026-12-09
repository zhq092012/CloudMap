<template>
  <el-dialog
    :model-value="visible"
    title="编辑长期主题"
    width="480px"
    @update:model-value="emit('update:visible', $event)"
  >
    <el-form label-position="top">
      <el-form-item label="主题名称" required>
        <el-input v-model="form.name" />
      </el-form-item>
      <el-form-item label="参与方">
        <el-input v-model="form.participants" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="emit('update:visible', false)">取消</el-button>
      <el-button type="primary" :disabled="!form.name.trim()" @click="submit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, watch } from "vue";
import type { LongTermTheme } from "@/types/battlefieldManagement";

const props = defineProps<{
  visible: boolean;
  theme: LongTermTheme | null;
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  submit: [payload: { name: string; participants: string }];
}>();

const form = reactive({ name: "", participants: "" });

watch(
  () => props.visible,
  (v) => {
    if (!v || !props.theme) return;
    form.name = props.theme.name;
    form.participants = props.theme.participants;
  },
);

function submit() {
  emit("submit", { name: form.name.trim(), participants: form.participants.trim() });
  emit("update:visible", false);
}
</script>