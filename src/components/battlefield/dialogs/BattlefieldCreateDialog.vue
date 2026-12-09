<template>
  <el-dialog
    :model-value="visible"
    title="新建战场"
    width="480px"
    :close-on-click-modal="false"
    @update:model-value="emit('update:visible', $event)"
  >
    <el-form label-position="top">
      <el-form-item label="战场名称" required>
        <el-input v-model="form.name" placeholder="例如：中东战场" />
      </el-form-item>
      <el-form-item label="负责人">
        <el-input v-model="form.owner" placeholder="区域管理员" />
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

const props = defineProps<{ visible: boolean }>();
const emit = defineEmits<{
  "update:visible": [v: boolean];
  submit: [payload: { name: string; owner?: string }];
}>();

const form = reactive({ name: "", owner: "" });

watch(
  () => props.visible,
  (v) => {
    if (v) {
      form.name = "";
      form.owner = "";
    }
  },
);

function submit() {
  emit("submit", { name: form.name, owner: form.owner || undefined });
  emit("update:visible", false);
}
</script>