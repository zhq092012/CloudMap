<template>
  <el-dialog
    :model-value="visible"
    :title="`参数详情 — ${label}`"
    width="480px"
    @update:model-value="emit('update:visible', $event)"
  >
    <el-descriptions :column="1" border size="small">
      <el-descriptions-item v-for="row in rows" :key="row.key" :label="row.key">
        {{ row.value }}
      </el-descriptions-item>
    </el-descriptions>
    <p class="bf-dialog-hint">Mock 键值，后期对接配置详情 API。</p>
    <template #footer>
      <el-button type="primary" @click="emit('update:visible', false)">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  visible: boolean;
  label: string;
}>();

const emit = defineEmits<{ "update:visible": [v: boolean] }>();

const rows = computed(() => [
  { key: "名称", value: props.label },
  { key: "接入协议", value: "待对接" },
  { key: "刷新间隔", value: "60min" },
  { key: "备注", value: "配置 v1 占位详情" },
]);
</script>

<style scoped>
.bf-dialog-hint {
  margin: 12px 0 0;
  font-size: 12px;
  color: #9ca3af;
}
</style>