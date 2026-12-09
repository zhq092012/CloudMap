<template>
  <el-dialog
    :model-value="visible"
    title="全球空间"
    width="560px"
    @update:model-value="emit('update:visible', $event)"
  >
    <p>全球空间视图占位。后期对接全球战场总览与空间切换接口。</p>
    <template #footer>
      <el-button type="primary" @click="emit('update:visible', false)">知道了</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
defineProps<{ visible: boolean }>();
const emit = defineEmits<{ "update:visible": [v: boolean] }>();
</script>