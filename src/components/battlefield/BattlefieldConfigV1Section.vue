<template>
  <!-- 配置 v1 长页：分析与数据配置（数据来自 store getter，由父级 v-if 控制显隐） -->
  <section ref="sectionRoot" class="bf-config-v1">
    <h2 class="bf-config-v1__title">分析与数据配置</h2>

    <h3 class="bf-config-v1__sub">分析能力</h3>
    <div class="bf-config-v1__cap-grid">
      <div
        v-for="cap in config?.capabilities ?? []"
        :key="cap.id"
        class="bf-config-v1__cap-card"
        :class="{ 'is-on': cap.enabled }"
      >
        <span>{{ cap.name }}</span>
        <el-switch
          :model-value="cap.enabled"
          @change="(v: boolean) => toggleCapability(cap.id, v)"
        />
      </div>
    </div>

    <h3 class="bf-config-v1__sub">数据来源与版本记录</h3>
    <el-table
      :data="config?.dataSources ?? []"
      size="small"
      stripe
      border
      class="bf-config-v1__table cm-dark-table"
    >
      <el-table-column prop="name" label="数据来源" min-width="160" />
      <el-table-column label="启用" width="100" align="center">
        <template #default="{ row }">
          <el-switch
            :model-value="row.active"
            @change="(v: boolean) => toggleDataSource(row.id, v)"
          />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="100" align="center">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="emit('param-detail', row.name)">
            详情
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-table
      :data="config?.versionRecords ?? []"
      size="small"
      stripe
      border
      class="bf-config-v1__table cm-dark-table"
    >
      <el-table-column prop="version" label="版本" width="80" />
      <el-table-column prop="description" label="说明" min-width="180" />
      <el-table-column prop="operator" label="操作人" width="120" />
      <el-table-column prop="operatedAt" label="时间" width="160" />
    </el-table>
  </section>
</template>

<script setup lang="ts">
/**
 * 配置 v1：展示并编辑当前战场 analysisDataConfig（写回 battlefieldStore）。
 */
import { computed, ref } from "vue";
import { useBattlefieldStore } from "@/store/modules/battlefieldStore";
import type { AnalysisDataConfig } from "@/types/battlefieldManagement";

const emit = defineEmits<{
  "param-detail": [label: string];
}>();

const sectionRoot = ref<HTMLElement | null>(null);
const store = useBattlefieldStore();

/**
 * 计算当前战场的分析与数据配置。
 * 返回 AnalysisDataConfig | undefined。
 */
const config = computed(() => store.selectedAnalysisDataConfig);

function persistConfig(next: AnalysisDataConfig) {
  const id = store.selectedBattlefieldId;
  if (!id) return;
  store.updateAnalysisDataConfig(id, next);
}

function toggleCapability(capId: string, enabled: boolean) {
  const c = config.value;
  const bfId = store.selectedBattlefieldId;
  if (!c || !bfId) return;
  const next: AnalysisDataConfig = structuredClone(c);
  const item = next.capabilities.find((x) => x.id === capId);
  if (!item) return;
  item.enabled = enabled;
  persistConfig(next);
}

function toggleDataSource(dsId: string, active: boolean) {
  const c = config.value;
  if (!c || !store.selectedBattlefieldId) return;
  const next: AnalysisDataConfig = structuredClone(c);
  const item = next.dataSources.find((x) => x.id === dsId);
  if (!item) return;
  item.active = active;
  persistConfig(next);
}

defineExpose({ sectionRoot });
</script>

<style scoped lang="scss">
@use "./battlefieldTokens.scss" as *;

.bf-config-v1 {
  padding: 16px;
  margin-top: 20px;
  background: $bf-panel-elevated;
  border: 1px solid $bf-border;
  border-radius: 10px;
}

.bf-config-v1__title {
  margin: 0 0 12px;
  font-size: 1.05rem;
  color: $bf-text;
}

.bf-config-v1__sub {
  margin: 16px 0 8px;
  font-size: 0.92rem;
  color: $bf-text-muted;
}

.bf-config-v1__cap-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 10px;
}

.bf-config-v1__cap-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  font-size: 0.85rem;
  color: $bf-text-muted;
  border: 1px solid $bf-border;
  border-radius: 8px;

  &.is-on {
    color: $bf-text;
    border-color: $bf-border-strong;
  }
}

.bf-config-v1__table {
  margin-bottom: 12px;
}
</style>