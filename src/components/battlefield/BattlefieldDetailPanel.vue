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
        <el-button type="primary" size="small" @click="emit('publish')">查看修改并发布</el-button>
        <el-button size="small" type="danger" plain @click="emit('delete-battlefield')">
          删除战场
        </el-button>
      </div>
    </div>

    <div class="bf-detail__stats">
      <span>长期主题: {{ battlefield.themes.length }}项</span>
      <span>资料状态: {{ battlefield.dataStatusLabel }}</span>
      <span>巡检配置: {{ battlefield.patrolConfigLabel }}</span>
    </div>

    <div class="bf-detail__theme-toolbar">
      <el-input
        v-model="themeKeyword"
        clearable
        class="bf-detail__theme-search"
        placeholder="搜索主题、参与方或关注内容"
      >
        <template #prefix>
          <span class="bf-detail__search-icon" aria-hidden="true">⌕</span>
        </template>
      </el-input>
      <el-select
        v-model="themeStatusFilter"
        clearable
        placeholder="全部状态"
        class="bf-detail__theme-filter"
      >
        <el-option label="进行中" value="active" />
        <el-option label="已归档" value="archived" />
      </el-select>
      <span class="bf-detail__theme-count">共 {{ themeTotalCount }} 个主题</span>
    </div>

    <el-table
      :data="filteredThemes"
      size="small"
      border
      class="bf-detail__table cm-dark-table"
      :empty-text="emptyThemeText"
    >
      <el-table-column label="主题事件 / 关注内容" min-width="240">
        <template #default="{ row }">
          <div class="bf-theme-cell">
            <div class="bf-theme-cell__title-row">
              <span class="bf-theme-cell__name">{{ row.name }}</span>
              <el-tag size="small" effect="plain" class="bf-theme-cell__kind">
                {{ themeKindLabel(row.themeKind) }}
              </el-tag>
            </div>
            <p v-if="row.purpose" class="bf-theme-cell__purpose">
              {{ row.purpose }}
            </p>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="状态 / 阶段" width="120">
        <template #default="{ row }">
          <div class="bf-theme-status-cell">
            <span
              class="bf-theme-status-cell__badge"
              :class="{ 'bf-theme-status-cell__badge--archived': row.status === 'archived' }"
            >
              {{ themeStatusBadge(row) }}
            </span>
            <span class="bf-theme-status-cell__phase">{{ themePhaseLabel(row.phase) }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="参与方" min-width="100">
        <template #default="{ row }">
          {{ themeParticipants(row.participants) }}
        </template>
      </el-table-column>
      <el-table-column label="资料状态" width="110">
        <template #default="{ row }">
          {{ themeDataStatus(row) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="300" fixed="right">
        <template #default="{ row }">
          <div class="bf-theme-actions">
            <el-button
              type="primary"
              size="small"
              @click="emit('view-situation', row.id)"
            >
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
              type="primary"
              size="small"
              :disabled="row.status === 'archived'"
              @click="emit('archive-theme', row.id)"
            >
              归档
            </el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <div class="bf-detail__theme-foot">
      <span>显示 {{ filteredThemes.length }}/{{ themeTotalCount }} 个主题</span>
      <span class="bf-detail__theme-foot-note">后续事实持续归入原主题</span>
    </div>

    <div class="bf-detail__bottom">
      <div class="bf-detail__panel">
        <div class="bf-detail__panel-head">
          <span>战场范围</span>
          <span class="bf-detail__crs">WGS84</span>
          <el-button link type="primary" size="small" @click="emit('adjust-scope')">调整范围</el-button>
        </div>
        <BattlefieldScopeMap :bbox="store.selectedScope?.bbox ?? null" />
      </div>
      <div class="bf-detail__panel bf-detail__panel--focus-strategy">
        <BattlefieldFocusStrategyPanel />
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
import BattlefieldFocusStrategyPanel from "@/components/battlefield/BattlefieldFocusStrategyPanel.vue";
import type {
  LongTermTheme,
  LongTermThemeKind,
  LongTermThemePhase,
  LongTermThemeStatus,
} from "@/types/battlefieldManagement";
import {
  formatThemeDataStatusLabel,
  formatThemeParticipants,
  formatThemeStatusBadge,
  LONG_TERM_THEME_KIND_LABELS,
  LONG_TERM_THEME_PHASE_LABELS,
} from "@/utils/battlefieldDisplay";

const emit = defineEmits<{
  "open-config-v1": [];
  "edit-battlefield": [];
  publish: [];
  "adjust-scope": [];
  "view-situation": [themeId: string];
  "edit-theme": [themeId: string];
  "progress-theme": [themeId: string];
  "archive-theme": [themeId: string];
  "delete-battlefield": [];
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
 * 计算当前战场主题总数（未过滤）。
 * 返回 number。
 */
const themeTotalCount = computed(() => store.selectedThemes.length);

/**
 * 计算主题表过滤结果（关键词匹配名称、参与方、目的与关注词）。
 * 返回 LongTermTheme[]。
 */
const filteredThemes = computed(() => {
  const list = store.selectedThemes;
  const q = themeKeyword.value.trim().toLowerCase();
  const st = themeStatusFilter.value;
  return list.filter((t) => {
    if (st && t.status !== st) return false;
    if (!q) return true;
    const haystack = [
      t.name,
      t.participants,
      t.purpose,
      ...t.keyFocus,
      ...t.relatedKeywords,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
});

/**
 * 计算主题表空状态文案。
 * 返回 string。
 */
const emptyThemeText = computed(() => {
  if (themeKeyword.value.trim() || themeStatusFilter.value) {
    return "没有匹配的主题";
  }
  return "暂无长期主题";
});

function themeKindLabel(kind: LongTermThemeKind): string {
  return LONG_TERM_THEME_KIND_LABELS[kind];
}

function themePhaseLabel(phase: LongTermThemePhase): string {
  return LONG_TERM_THEME_PHASE_LABELS[phase];
}

function themeStatusBadge(row: LongTermTheme): string {
  return formatThemeStatusBadge(row.status, row.initialStatusLabel);
}

function themeParticipants(participants: string): string {
  return formatThemeParticipants(participants);
}

function themeDataStatus(row: LongTermTheme): string {
  const bfLabel = battlefield.value?.dataStatusLabel ?? "";
  return formatThemeDataStatusLabel(row.phase, bfLabel);
}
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
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-bottom: 10px;
}

.bf-detail__theme-search {
  flex: 1;
  min-width: 200px;
  max-width: 360px;
}

.bf-detail__search-icon {
  font-size: 14px;
  color: $bf-text-muted;
}

.bf-detail__theme-filter {
  width: 128px;
}

.bf-detail__theme-count {
  margin-left: auto;
  font-size: 0.8rem;
  color: $bf-text-muted;
}

.bf-detail__table {
  margin-bottom: 8px;
}

.bf-theme-cell__title-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.bf-theme-cell__name {
  font-weight: 600;
  color: $bf-text;
}

.bf-theme-cell__kind {
  color: $bf-text-muted !important;
  background: transparent !important;
  border-color: $bf-border !important;
}

.bf-theme-cell__purpose {
  margin: 6px 0 0;
  font-size: 0.78rem;
  line-height: 1.45;
  color: $bf-text-muted;
}

.bf-theme-status-cell__badge {
  display: inline-block;
  padding: 2px 8px;
  font-size: 0.75rem;
  color: #111827;
  background: #f3f4f6;
  border-radius: 4px;
}

.bf-theme-status-cell__badge--archived {
  color: #e5e7eb;
  background: #374151;
}

.bf-theme-status-cell__phase {
  display: block;
  margin-top: 6px;
  font-size: 0.78rem;
  color: $bf-text-muted;
}

.bf-theme-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
}

.bf-detail__theme-foot {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  font-size: 0.78rem;
  color: $bf-text-muted;
}

.bf-detail__theme-foot-note {
  margin-left: auto;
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

.bf-detail__panel--focus-strategy {
  display: flex;
  flex-direction: column;
  min-height: 220px;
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