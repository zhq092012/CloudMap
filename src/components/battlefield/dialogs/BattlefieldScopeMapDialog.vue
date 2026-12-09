<template>
  <el-dialog
    :model-value="visible"
    class="bf-scope-map-dialog"
    width="840px"
    :show-close="false"
    :close-on-click-modal="false"
    destroy-on-close
    align-center
    @update:model-value="emit('update:visible', $event)"
  >
    <template #header>
      <div class="bf-scope-map-dlg__head">
        <div>
          <h2 class="bf-scope-map-dlg__title">地图上的关注范围</h2>
          <p class="bf-scope-map-dlg__subtitle">先在地图核对区域，再按需调整边界。</p>
        </div>
        <el-button class="bf-scope-map-dlg__collapse" text @click="close">收起编辑</el-button>
      </div>
    </template>

    <BattlefieldScopeMap v-if="visible" :bbox="draftBbox" :interactive="true" />

    <div class="bf-scope-map-dlg__banner" role="note">
      战场、主题、检测区与地图视口分别管理。此处仅编辑「战场关注区」；拖动缩放地图不会自动保存边界。
    </div>

    <el-form label-position="top" class="bf-scope-map-dlg__form">
      <el-form-item label="范围名称">
        <el-input v-model="displayLabel" placeholder="中东关注区 · 模板草案，非官方边界" />
      </el-form-item>
      <el-form-item label="模板">
        <el-select v-model="templatePresetId" class="bf-scope-map-dlg__full">
          <el-option
            v-for="p in scopePresets"
            :key="p.id"
            :label="p.label"
            :value="p.id"
          />
        </el-select>
      </el-form-item>
      <el-button link type="primary" class="bf-scope-map-dlg__apply" @click="applySelectedTemplate">
        应用所选区域模板
      </el-button>

      <details class="bf-scope-map-dlg__advanced" open>
        <summary>高级边界编辑 · GeoJSON</summary>
        <p class="bf-scope-map-dlg__wgs">WGS84 区域边界</p>
        <el-input
          v-model="geoJsonText"
          type="textarea"
          :rows="10"
          class="bf-scope-map-dlg__geo"
          spellcheck="false"
        />
        <div class="bf-scope-map-dlg__geo-actions">
          <el-button type="primary" size="small" @click="validateAndSaveDraft">
            校验并保存区域草案
          </el-button>
          <el-button link type="primary" size="small" @click="showRectangle = true">
            以矩形界定范围
          </el-button>
        </div>
      </details>
    </el-form>

    <div class="bf-scope-map-dlg__foot-note" role="note">
      区域变更先保存草案。核对变更后发布；历史任务和已生成结果不随边界重写。
    </div>

    <BattlefieldScopeRectangleDialog
      v-model:visible="showRectangle"
      :bbox="draftBbox"
      @save="onRectangleSaved"
    />
  </el-dialog>
</template>

<script setup lang="ts">
/**
 * 调整战场关注范围：地图预览 + 模板 + GeoJSON / 矩形子弹窗（Mock 写回 store scope）。
 */
import { reactive, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import BattlefieldScopeMap from "@/components/battlefield/BattlefieldScopeMap.vue";
import BattlefieldScopeRectangleDialog from "@/components/battlefield/dialogs/BattlefieldScopeRectangleDialog.vue";
import type { BattlefieldScope, BattlefieldScopeBBox } from "@/types/battlefieldManagement";
import { BATTLEFIELD_SCOPE_PRESETS, getScopePresetById } from "@/utils/battlefieldCreateWizard";
import {
  bboxToPolygonGeoJson,
  extractBboxFromBoundaryGeo,
  formatBoundaryGeoJsonText,
  parseBoundaryGeoJsonText,
} from "@/utils/battlefieldScopeGeo";

const props = defineProps<{
  visible: boolean;
  scope: BattlefieldScope | undefined;
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  submit: [scope: BattlefieldScope];
}>();

const scopePresets = BATTLEFIELD_SCOPE_PRESETS;
const draftBbox = reactive<BattlefieldScopeBBox>({
  south: 12,
  west: 24,
  north: 42,
  east: 65,
});
const displayLabel = ref("");
const templatePresetId = ref(scopePresets[0].id);
const geoJsonText = ref("");
const showRectangle = ref(false);

function defaultDisplayLabel(presetLabel: string): string {
  return `${presetLabel} · 模板草案，非官方边界`;
}

function syncGeoJsonFromBbox(bbox: BattlefieldScopeBBox) {
  geoJsonText.value = formatBoundaryGeoJsonText(bboxToPolygonGeoJson(bbox));
}

function hydrateFromScope(scope: BattlefieldScope) {
  Object.assign(draftBbox, scope.bbox);
  templatePresetId.value = scope.templatePresetId ?? scopePresets[0].id;
  const preset = getScopePresetById(templatePresetId.value);
  displayLabel.value =
    scope.displayLabel ?? defaultDisplayLabel(preset.label);
  if (scope.boundaryGeoJson?.trim()) {
    geoJsonText.value = scope.boundaryGeoJson.endsWith("\n")
      ? scope.boundaryGeoJson
      : `${scope.boundaryGeoJson}\n`;
  } else {
    syncGeoJsonFromBbox(scope.bbox);
  }
}

watch(
  () => props.visible,
  (open) => {
    if (!open || !props.scope) return;
    hydrateFromScope(props.scope);
    showRectangle.value = false;
  },
);

function close() {
  emit("update:visible", false);
}

function applySelectedTemplate() {
  const preset = getScopePresetById(templatePresetId.value);
  Object.assign(draftBbox, preset.bbox);
  displayLabel.value = defaultDisplayLabel(preset.label);
  syncGeoJsonFromBbox(draftBbox);
  ElMessage.success(`已应用模板：${preset.label}`);
}

function onRectangleSaved(bbox: BattlefieldScopeBBox) {
  Object.assign(draftBbox, bbox);
  syncGeoJsonFromBbox(bbox);
}

function validateAndSaveDraft() {
  let bbox: BattlefieldScopeBBox;
  let boundaryGeoJson: string;
  try {
    const geo = parseBoundaryGeoJsonText(geoJsonText.value);
    bbox = extractBboxFromBoundaryGeo(geo);
    boundaryGeoJson = geoJsonText.value.trim();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    ElMessage.error(msg);
    return;
  }
  Object.assign(draftBbox, bbox);
  const scope: BattlefieldScope = {
    crs: "WGS84",
    bbox: { ...bbox },
    displayLabel: displayLabel.value.trim(),
    templatePresetId: templatePresetId.value,
    boundaryGeoJson,
  };
  emit("submit", scope);
  emit("update:visible", false);
  ElMessage.success("已保存区域草案（Mock）");
}
</script>

<style scoped lang="scss">
@use "../battlefieldTokens.scss" as *;

.bf-scope-map-dlg__head {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  justify-content: space-between;
}

.bf-scope-map-dlg__title {
  margin: 0 0 4px;
  font-size: 1.05rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-scope-map-dlg__subtitle {
  margin: 0;
  font-size: 0.8rem;
  color: $bf-text-muted;
}

.bf-scope-map-dlg__collapse {
  flex-shrink: 0;
  color: $bf-text-muted !important;
}

.bf-scope-map-dlg__banner {
  padding: 10px 12px;
  margin: 12px 0;
  font-size: 0.78rem;
  line-height: 1.55;
  color: $bf-text-muted;
  background: rgba(37, 99, 235, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.28);
  border-radius: 6px;
}

.bf-scope-map-dlg__full {
  width: 100%;
}

.bf-scope-map-dlg__apply {
  margin: -4px 0 12px;
}

.bf-scope-map-dlg__advanced {
  margin-top: 8px;
  border-top: 1px solid $bf-border;

  summary {
    padding: 12px 0 8px;
    font-size: 0.85rem;
    color: $bf-text;
    cursor: pointer;
  }
}

.bf-scope-map-dlg__wgs {
  margin: 0 0 8px;
  font-size: 0.75rem;
  color: $bf-text-muted;
}

.bf-scope-map-dlg__geo :deep(textarea) {
  font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
  font-size: 0.78rem;
  line-height: 1.45;
}

.bf-scope-map-dlg__geo-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  margin-top: 10px;
}

.bf-scope-map-dlg__foot-note {
  padding: 10px 12px;
  margin-top: 16px;
  font-size: 0.78rem;
  line-height: 1.55;
  color: $bf-text-muted;
  background: rgba(37, 99, 235, 0.08);
  border: 1px solid rgba(59, 130, 246, 0.25);
  border-radius: 6px;
}

:deep(.bf-scope-map) {
  height: 240px;
}
</style>