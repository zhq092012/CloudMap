<template>
  <!-- 主区：当前选中战场详情（store getters）+ 主题表 + 底栏范围/关注/策略 -->
  <div v-if="battlefield" class="bf-detail">
    <div class="bf-detail__head">
      <div class="bf-detail__head-left">
        <h2 class="bf-detail__name">{{ battlefield.name }}</h2>
        <el-tag
          size="small"
          effect="dark"
          :type="battlefield.publishStatus === 'draft' ? 'warning' : 'success'"
        >
          {{ battlefield.publishStatus === "draft" ? "草稿" : "已发布" }}
        </el-tag>
        <span class="bf-detail__meta">负责人: {{ battlefield.owner }}</span>
        <span class="bf-detail__meta">版本: {{ battlefield.versionLabel }}</span>
        <el-tag v-if="battlefield.hasPendingChanges" size="small" type="warning" effect="dark">
          有待发布修改
        </el-tag>
      </div>
      <div class="bf-detail__head-actions">
        <el-button size="small" type="default" @click="emit('open-config-v1')">配置 v1</el-button>
        <el-button size="small" type="default" @click="emit('edit-battlefield')">编辑战场</el-button>
        <el-button type="primary" size="small" @click="emit('publish')">全量发布并应用</el-button>
      </div>
    </div>

    <div class="bf-detail__stats">
      <span>长期主题: {{ battlefield.themes.length }}项</span>
      <span>资料状态: {{ battlefield.dataStatusLabel }}</span>
      <span>巡检配置: {{ battlefield.patrolConfigLabel }}</span>
    </div>

    <div class="bf-detail__theme-toolbar">
      <el-input v-model="themeKeyword" clearable placeholder="搜索主题" style="max-width: 200px" />
      <el-select v-model="themeStatusFilter" clearable placeholder="状态" style="width: 120px">
        <el-option label="进行中" value="active" />
        <el-option label="已归档" value="archived" />
      </el-select>
    </div>

    <el-table
      :data="filteredThemes"
      size="small"
      stripe
      border
      class="bf-detail__table cm-dark-table"
    >
      <el-table-column prop="name" label="长期主题事件" min-width="160" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag size="small" effect="dark" :type="row.status === 'archived' ? 'info' : 'success'">
            {{ row.status === "archived" ? "已归档" : "进行中" }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="participants" label="参与方" min-width="140" />
      <el-table-column label="操作" width="280" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="emit('view-situation', row.id)">
            查看态势
          </el-button>
          <el-button link type="primary" size="small" @click="emit('edit-theme', row.id)">
            编辑
          </el-button>
          <el-button link type="primary" size="small" @click="emit('progress-theme', row.id)">
            进展
          </el-button>
          <el-button
            link
            type="warning"
            size="small"
            :disabled="row.status === 'archived'"
            @click="emit('archive-theme', row.id)"
          >
            归档
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="bf-detail__bottom">
      <div class="bf-detail__panel">
        <div class="bf-detail__panel-head">
          <span>战场范围</span>
          <span class="bf-detail__crs">WGS84</span>
          <el-button link type="primary" size="small" @click="emit('adjust-scope')">调整</el-button>
        </div>
        <BattlefieldScopeMap :bbox="store.selectedScope?.bbox ?? null" />
      </div>
      <div class="bf-detail__panel bf-detail__panel--stack">
        <div>
          <h4 class="bf-detail__panel-title">关注内容</h4>
          <div class="bf-detail__tags">
            <el-tag
              v-for="tag in store.selectedFocusContent"
              :key="tag"
              size="small"
              effect="dark"
              class="bf-tag"
            >
              {{ tag }}
            </el-tag>
          </div>
        </div>
        <div>
          <h4 class="bf-detail__panel-title">运行策略</h4>
          <ul v-if="store.selectedOperationalStrategy" class="bf-detail__kv">
            <li>监控窗口：{{ store.selectedOperationalStrategy.monitoringWindow }}</li>
            <li>更新频率：{{ store.selectedOperationalStrategy.updateFrequency }}</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
  <div v-else class="bf-detail__empty">请从左侧选择战场</div>
</template>

<script setup lang="ts">
/**
 * 战场详情主区：战场级按钮与主题表（主题仅四操作）；底栏 Leaflet 范围与关注/策略展示。
 */
import { computed, ref } from "vue";
import { useBattlefieldStore } from "@/store/modules/battlefieldStore";
import BattlefieldScopeMap from "@/components/battlefield/BattlefieldScopeMap.vue";
import type { LongTermThemeStatus } from "@/types/battlefieldManagement";

const emit = defineEmits<{
  "open-config-v1": [];
  "edit-battlefield": [];
  publish: [];
  "adjust-scope": [];
  "view-situation": [themeId: string];
  "edit-theme": [themeId: string];
  "progress-theme": [themeId: string];
  "archive-theme": [themeId: string];
}>();

const store = useBattlefieldStore();
const themeKeyword = ref("");
const themeStatusFilter = ref<LongTermThemeStatus | "">("");

/**
 * 计算当前选中战场。
 * 返回 Battlefield | undefined。
 */
const battlefield = computed(() => store.selectedBattlefield);

/**
 * 计算主题表过滤结果。
 * 返回 LongTermTheme[]。
 */
const filteredThemes = computed(() => {
  const list = store.selectedThemes;
  const q = themeKeyword.value.trim().toLowerCase();
  const st = themeStatusFilter.value;
  return list.filter((t) => {
    if (st && t.status !== st) return false;
    if (q && !t.name.toLowerCase().includes(q)) return false;
    return true;
  });
});
</script>

<style scoped lang="scss">
@use "./battlefieldTokens.scss" as *;

.bf-detail__head {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 12px;
}

.bf-detail__head-left {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.bf-detail__name {
  margin: 0;
  font-size: 1.2rem;
  color: $bf-text;
}

.bf-detail__meta {
  font-size: 0.82rem;
  color: $bf-text-muted;
}

.bf-detail__head-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.bf-detail__stats {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  padding: 10px 12px;
  margin-bottom: 12px;
  font-size: 0.85rem;
  color: $bf-text-muted;
  background: $bf-panel-elevated;
  border: 1px solid $bf-border;
  border-radius: 8px;
}

.bf-detail__theme-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.bf-detail__table {
  margin-bottom: 16px;
}

.bf-detail__bottom {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.bf-detail__panel {
  padding: 12px;
  background: $bf-panel-elevated;
  border: 1px solid $bf-border;
  border-radius: 10px;
}

.bf-detail__panel--stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.bf-detail__panel-head {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 0.9rem;
  color: $bf-text;
}

.bf-detail__crs {
  margin-right: auto;
  margin-left: 8px;
  font-size: 0.78rem;
  color: $bf-text-muted;
}

.bf-detail__panel-title {
  margin: 0 0 8px;
  font-size: 0.9rem;
  color: $bf-text;
}

.bf-detail__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.bf-tag {
  border-color: $bf-border;
}

.bf-detail__kv {
  padding-left: 18px;
  margin: 0;
  font-size: 0.85rem;
  color: $bf-text-muted;
}

.bf-detail__empty {
  padding: 48px;
  color: $bf-text-muted;
  text-align: center;
}

@media (max-width: 960px) {
  .bf-detail__bottom {
    grid-template-columns: 1fr;
  }
}
</style>