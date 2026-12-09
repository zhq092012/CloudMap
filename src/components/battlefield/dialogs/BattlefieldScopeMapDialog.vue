<template>
  <el-dialog
    :model-value="visible"
    title="调整战场范围"
    width="640px"
    @update:model-value="emit('update:visible', $event)"
  >
    <p class="bf-dialog-hint">WGS84 外接矩形（首期 Mock 编辑数值；后期支持地图框选）。</p>
    <BattlefieldScopeMap :bbox="draftBbox" :interactive="true" />
    <el-form label-position="top" class="bf-bbox-form">
      <div class="bf-bbox-row">
        <el-form-item label="南">
          <el-input-number v-model="draftBbox.south" :step="0.1" controls-position="right" />
        </el-form-item>
        <el-form-item label="西">
          <el-input-number v-model="draftBbox.west" :step="0.1" controls-position="right" />
        </el-form-item>
        <el-form-item label="北">
          <el-input-number v-model="draftBbox.north" :step="0.1" controls-position="right" />
        </el-form-item>
        <el-form-item label="东">
          <el-input-number v-model="draftBbox.east" :step="0.1" controls-position="right" />
        </el-form-item>
      </div>
    </el-form>
    <template #footer>
      <el-button @click="emit('update:visible', false)">取消</el-button>
      <el-button type="primary" @click="submit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, watch } from "vue";
import BattlefieldScopeMap from "@/components/battlefield/BattlefieldScopeMap.vue";
import type { BattlefieldScope, BattlefieldScopeBBox } from "@/types/battlefieldManagement";

const props = defineProps<{
  visible: boolean;
  scope: BattlefieldScope | undefined;
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  submit: [scope: BattlefieldScope];
}>();

const draftBbox = reactive<BattlefieldScopeBBox>({
  south: 0,
  west: 0,
  north: 1,
  east: 1,
});

watch(
  () => props.visible,
  (v) => {
    if (!v || !props.scope) return;
    Object.assign(draftBbox, props.scope.bbox);
  },
);

function submit() {
  emit("submit", { crs: "WGS84", bbox: { ...draftBbox } });
  emit("update:visible", false);
}
</script>

<style scoped>
.bf-dialog-hint {
  margin: 0 0 8px;
  font-size: 12px;
  color: #9ca3af;
}
.bf-bbox-form {
  margin-top: 12px;
}
.bf-bbox-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
</style>