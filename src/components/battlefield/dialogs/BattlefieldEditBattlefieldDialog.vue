<template>
  <el-dialog
    :model-value="visible"
    title="编辑战场"
    width="520px"
    :close-on-click-modal="false"
    @update:model-value="emit('update:visible', $event)"
  >
    <el-form label-position="top">
      <el-form-item label="战场名称" required>
        <el-input v-model="form.name" />
      </el-form-item>
      <el-form-item label="负责人">
        <el-input v-model="form.owner" />
      </el-form-item>
      <el-form-item label="资料状态">
        <el-input v-model="form.dataStatusLabel" />
      </el-form-item>
      <el-form-item label="巡检配置摘要">
        <el-input v-model="form.patrolConfigLabel" />
      </el-form-item>
      <el-form-item label="关注内容（逗号分隔）">
        <el-input v-model="form.focusTags" type="textarea" :rows="2" />
      </el-form-item>
    </el-form>
    <p class="bf-dialog-hint">后期对接接口后可在此扩展更多战场级字段。</p>
    <template #footer>
      <el-button @click="emit('update:visible', false)">取消</el-button>
      <el-button type="primary" :disabled="!form.name.trim()" @click="submit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, watch } from "vue";
import type { Battlefield } from "@/types/battlefieldManagement";

const props = defineProps<{
  visible: boolean;
  battlefield: Battlefield | undefined;
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  submit: [payload: {
    name: string;
    owner: string;
    dataStatusLabel: string;
    patrolConfigLabel: string;
    focusTags: string[];
  }];
}>();

const form = reactive({
  name: "",
  owner: "",
  dataStatusLabel: "",
  patrolConfigLabel: "",
  focusTags: "",
});

watch(
  () => props.visible,
  (v) => {
    if (!v || !props.battlefield) return;
    const b = props.battlefield;
    form.name = b.name;
    form.owner = b.owner;
    form.dataStatusLabel = b.dataStatusLabel;
    form.patrolConfigLabel = b.patrolConfigLabel;
    form.focusTags = b.focusContent.keywords.join(", ");
  },
);

function submit() {
  emit("submit", {
    name: form.name.trim(),
    owner: form.owner.trim(),
    dataStatusLabel: form.dataStatusLabel.trim(),
    patrolConfigLabel: form.patrolConfigLabel.trim(),
    focusTags: form.focusTags
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean),
  });
  emit("update:visible", false);
}
</script>

<style scoped>
.bf-dialog-hint {
  margin: 0;
  font-size: 12px;
  color: #9ca3af;
}
</style>