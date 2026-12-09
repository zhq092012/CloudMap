<template>
  <el-dialog
    :model-value="visible"
    :title="title"
    width="420px"
    @update:model-value="emit('update:visible', $event)"
  >
    <p>{{ message }}</p>
    <template #footer>
      <el-button @click="emit('update:visible', false)">取消</el-button>
      <el-button type="primary" @click="confirm">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
defineProps<{
  visible: boolean;
  title: string;
  message: string;
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  confirm: [];
}>();

function confirm() {
  emit("confirm");
  emit("update:visible", false);
}
</script>