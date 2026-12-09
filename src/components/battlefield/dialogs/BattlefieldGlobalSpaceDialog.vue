<template>
  <!-- 全球总览（顶栏「全球空间」）：多战场地图 + 卡片列表 -->
  <el-dialog
    :model-value="visible"
    class="bf-global-overview-dialog"
    width="960px"
    :show-close="false"
    align-center
    destroy-on-close
    @update:model-value="emit('update:visible', $event)"
    @opened="onOpened"
  >
    <template #header>
      <div class="bf-global-overview__head">
        <span class="bf-global-overview__title">全球总览</span>
        <el-button class="bf-global-overview__close" text @click="close">关闭</el-button>
      </div>
    </template>

    <BattlefieldGlobalOverviewMap
      v-if="mapReady"
      :key="mapRenderKey"
      :battlefields="store.battlefields"
    />

    <p class="bf-global-overview__map-hint">
      离线瓦片 public/offline_tiles · 全球边界 public/world.geojson（与态势监控一致）
    </p>

    <div class="bf-global-overview__cards">
      <article v-for="bf in store.battlefields" :key="bf.id" class="bf-global-card">
        <h3 class="bf-global-card__title">{{ bf.name }}</h3>
        <p class="bf-global-card__desc">{{ bf.overviewDescription }}</p>
        <div class="bf-global-card__tags">
          <el-tag size="small" effect="dark" :type="statusTagType(bf)">
            {{ statusLabel(bf) }}
          </el-tag>
          <el-tag size="small" effect="dark">{{ bf.themes.length }} 个主题</el-tag>
        </div>
        <div class="bf-global-card__actions">
          <el-button size="small" @click="onManage(bf.id)">管理战场</el-button>
          <el-button size="small" type="primary" @click="onViewSituation(bf.id)">查看态势</el-button>
        </div>
      </article>
    </div>

    <template #footer>
      <el-button @click="close">完成</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
/**
 * 全球总览弹窗：数据来自 battlefieldStore；管理战场选中左侧项，查看态势跳转态势监控。
 */
import { ref } from "vue";
import { useBattlefieldStore } from "@/store/modules/battlefieldStore";
import BattlefieldGlobalOverviewMap from "@/components/battlefield/BattlefieldGlobalOverviewMap.vue";
import type { Battlefield } from "@/types/battlefieldManagement";

defineProps<{ visible: boolean }>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  "manage-battlefield": [battlefieldId: string];
  "view-situation": [battlefieldId: string];
}>();

const store = useBattlefieldStore();
const mapReady = ref(false);
const mapRenderKey = ref(0);

function onOpened() {
  mapRenderKey.value += 1;
  mapReady.value = true;
}

function close() {
  mapReady.value = false;
  emit("update:visible", false);
}

function statusLabel(bf: Battlefield): string {
  return bf.publishStatus === "published" && !bf.hasPendingChanges ? "案例运行中" : "草稿";
}

function statusTagType(bf: Battlefield): "success" | "info" {
  return bf.publishStatus === "published" && !bf.hasPendingChanges ? "success" : "info";
}

function onManage(id: string) {
  emit("manage-battlefield", id);
  close();
}

function onViewSituation(id: string) {
  emit("view-situation", id);
  close();
}
</script>

<style scoped lang="scss">
@use "../battlefieldTokens.scss" as *;

.bf-global-overview__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bf-global-overview__title {
  font-size: 15px;
  font-weight: 700;
  color: $bf-text;
}

.bf-global-overview__close {
  color: $bf-text-muted !important;
}

.bf-global-overview__map-hint {
  margin: 8px 0 16px;
  font-size: 11px;
  color: $bf-text-muted;
}

.bf-global-overview__cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.bf-global-card {
  display: flex;
  flex-direction: column;
  min-height: 168px;
  padding: 12px 14px;
  background: $bf-panel-elevated;
  border: 1px solid $bf-border;
  border-radius: 10px;
}

.bf-global-card__title {
  margin: 0 0 6px;
  font-size: 0.95rem;
  color: $bf-text;
}

.bf-global-card__desc {
  flex: 1;
  margin: 0 0 10px;
  font-size: 0.8rem;
  line-height: 1.5;
  color: $bf-text-muted;
}

.bf-global-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.bf-global-card__actions {
  display: flex;
  gap: 8px;
  justify-content: flex-start;
}

@media (max-width: 860px) {
  .bf-global-overview__cards {
    grid-template-columns: 1fr;
  }
}
</style>