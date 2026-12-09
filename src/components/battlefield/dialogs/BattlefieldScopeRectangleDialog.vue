<template>
  <el-dialog
    :model-value="visible"
    class="bf-scope-rect-dialog"
    width="480px"
    :show-close="false"
    :close-on-click-modal="false"
    append-to-body
    align-center
    @update:model-value="emit('update:visible', $event)"
  >
    <template #header>
      <div class="bf-scope-rect__head">
        <span class="bf-scope-rect__title">矩形关注范围草案</span>
        <el-button class="bf-scope-rect__close" text @click="close">关闭</el-button>
      </div>
    </template>

    <div class="bf-scope-rect__banner" role="note">
      经纬度按 WGS84 填写。跨 180° 经线请使用 MultiPolygon 分区导入；这里不以一条跨全球矩形代替。
    </div>

    <div class="bf-scope-rect__grid">
      <el-form-item label="西界经度">
        <el-input-number v-model="draft.west" :step="0.1" controls-position="right" class="bf-scope-rect__num" />
      </el-form-item>
      <el-form-item label="南界纬度">
        <el-input-number v-model="draft.south" :step="0.1" controls-position="right" class="bf-scope-rect__num" />
      </el-form-item>
      <el-form-item label="东界经度">
        <el-input-number v-model="draft.east" :step="0.1" controls-position="right" class="bf-scope-rect__num" />
      </el-form-item>
      <el-form-item label="北界纬度">
        <el-input-number v-model="draft.north" :step="0.1" controls-position="right" class="bf-scope-rect__num" />
      </el-form-item>
    </div>

    <template #footer>
      <el-button @click="close">取消</el-button>
      <el-button type="primary" @click="save">保存区域草案</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
/**
 * 矩形关注范围：四至经纬度编辑（子弹窗，回写主范围弹窗草稿）。
 */
import { reactive, watch } from "vue";
import { ElMessage } from "element-plus";
import type { BattlefieldScopeBBox } from "@/types/battlefieldManagement";
import { isValidScopeBBox } from "@/utils/leafletOfflineMap";

const props = defineProps<{
  visible: boolean;
  bbox: BattlefieldScopeBBox;
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  save: [bbox: BattlefieldScopeBBox];
}>();

const draft = reactive<BattlefieldScopeBBox>({
  south: 0,
  west: 0,
  north: 1,
  east: 1,
});

/**
 * 监听打开时灌入矩形草稿。
 */
watch(
  () => props.visible,
  (open) => {
    if (!open) return;
    draft.south = props.bbox.south;
    draft.west = props.bbox.west;
    draft.north = props.bbox.north;
    draft.east = props.bbox.east;
  },
);

function close() {
  emit("update:visible", false);
}

function save() {
  const next: BattlefieldScopeBBox = {
    south: draft.south,
    west: draft.west,
    north: draft.north,
    east: draft.east,
  };
  if (!isValidScopeBBox(next)) {
    ElMessage.error("矩形范围无效：请确认南界小于北界、西界小于东界且均为有限数值");
    return;
  }
  emit("save", next);
  emit("update:visible", false);
}
</script>

<style scoped lang="scss">
@use "../battlefieldTokens.scss" as *;

.bf-scope-rect__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bf-scope-rect__title {
  font-size: 1rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-scope-rect__close {
  color: $bf-text-muted !important;
}

.bf-scope-rect__banner {
  padding: 10px 12px 10px 14px;
  margin-bottom: 16px;
  font-size: 0.78rem;
  line-height: 1.55;
  color: $bf-text-muted;
  background: rgba(37, 99, 235, 0.1);
  border-left: 3px solid $bf-accent;
  border-radius: 4px;
}

.bf-scope-rect__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 16px;
}

.bf-scope-rect__num {
  width: 100%;
}
</style>