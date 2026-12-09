<template>
  <!-- 配置 v1 长页：分析能力与人工确认 + 数据来源与动态本体 + 配置记录 -->
  <section ref="sectionRoot" class="bf-config-v1">
    <header class="bf-config-v1__header">
      <div>
        <h2 class="bf-config-v1__title">分析与数据配置</h2>
        <p class="bf-config-v1__tabs-hint">分析能力、数据来源与版本记录</p>
      </div>
      <el-tag size="small" effect="dark" type="info">配置 v1</el-tag>
    </header>

  <!-- —— 图 1：分析能力与人工确认 —— -->
    <div class="bf-config-v1__block">
      <h3 class="bf-config-v1__block-title">分析能力与人工确认</h3>
      <div class="bf-config-v1__banner" role="note">
        此处配置分析流程；COA 方案与行动闭环仍在深度分析中。必需核验节点与人工确认出口不可移除。
      </div>

      <div class="bf-config-v1__pipeline-wrap">
        <div class="bf-config-v1__pipeline">
          <template v-for="(node, index) in workflowNodes" :key="node.id">
            <button
              type="button"
              class="bf-config-v1__node"
              :class="{
                'bf-config-v1__node--active': selectedNodeId === node.id,
                'bf-config-v1__node--off': node.kind === 'configurable' && !node.enabled,
              }"
              @click="selectNode(node.id)"
            >
              <span class="bf-config-v1__node-name">{{ node.agentName }}</span>
              <span class="bf-config-v1__node-sub">{{ node.subtitle }}</span>
              <span
                class="bf-config-v1__node-badge"
                :class="
                  node.kind === 'essential'
                    ? 'bf-config-v1__node-badge--essential'
                    : 'bf-config-v1__node-badge--optional'
                "
              >
                {{ node.kind === "essential" ? "必需节点" : "可配置节点" }}
              </span>
            </button>
            <span v-if="index < workflowNodes.length - 1" class="bf-config-v1__arrow" aria-hidden="true">→</span>
          </template>
        </div>
      </div>

      <div class="bf-config-v1__node-detail">
        <h4 class="bf-config-v1__detail-title">点击节点查看分工</h4>
        <p class="bf-config-v1__detail-hint">
          各节点展示读取信息、调用能力、交付结果与失败去向。
        </p>
        <dl v-if="selectedNodeDetail" class="bf-config-v1__detail-dl">
          <div><dt>读取</dt><dd>{{ selectedNodeDetail.reads }}</dd></div>
          <div><dt>调用</dt><dd>{{ selectedNodeDetail.invokes }}</dd></div>
          <div><dt>交付</dt><dd>{{ selectedNodeDetail.delivers }}</dd></div>
          <div><dt>失败去向</dt><dd>{{ selectedNodeDetail.failure }}</dd></div>
        </dl>
      </div>

      <div class="bf-config-v1__flow-config">
        <h4 class="bf-config-v1__flow-title">流程配置</h4>
        <label class="bf-config-v1__check">
          <input
            type="checkbox"
            :checked="isNodeEnabled('graph-retrieval')"
            @change="toggleConfigurableNode('graph-retrieval', ($event.target as HTMLInputElement).checked)"
          />
          <span>图谱关联与反证</span>
        </label>
        <label class="bf-config-v1__check">
          <input
            type="checkbox"
            :checked="isNodeEnabled('merge-results')"
            @change="toggleConfigurableNode('merge-results', ($event.target as HTMLInputElement).checked)"
          />
          <span>合并重复候选</span>
        </label>
        <div class="bf-config-v1__flow-actions">
          <el-button type="primary" size="small" @click="saveWorkflowDraft">保存流程草案</el-button>
          <el-button link type="primary" size="small" @click="emit('check-focus-rules')">检验关注规则</el-button>
        </div>
        <p class="bf-config-v1__flow-foot">
          基线不足 → 信息缺口；来源冲突 → 待复核；图谱无返回 → 未获得反证。不会自动升级为高威胁。
        </p>
      </div>
    </div>

    <hr class="bf-config-v1__divider" />

    <!-- —— 图 2：数据来源与动态本体 —— -->
    <div class="bf-config-v1__block">
      <h3 class="bf-config-v1__block-title">数据来源与动态本体</h3>
      <dl class="bf-config-v1__ontology">
        <div v-for="row in ontologyRows" :key="row.label" class="bf-config-v1__ontology-row">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
      </dl>
    </div>

    <hr class="bf-config-v1__divider" />

    <div class="bf-config-v1__block">
      <h3 class="bf-config-v1__block-title bf-config-v1__block-title--accent">配置记录</h3>
      <p class="bf-config-v1__record-hint">每次发布保留可回退的版本。</p>

      <h4 class="bf-config-v1__sub-title">当前配置与发布</h4>
      <p class="bf-config-v1__publish-status">{{ publishStatusLine }}</p>
      <div class="bf-config-v1__publish-actions">
        <el-button link type="primary" size="small" @click="emit('check-focus-rules')">检验关注规则</el-button>
        <el-button type="primary" size="small" @click="emit('preview-publish')">查看修改并发布</el-button>
        <el-button link type="primary" size="small" @click="emitStub('导出配置包')">导出配置包</el-button>
      </div>
      <div class="bf-config-v1__publish-actions bf-config-v1__publish-actions--secondary">
        <el-button link type="primary" size="small" @click="emitStub('暂停新调度')">暂停新调度</el-button>
        <el-button link type="primary" size="small" @click="emitStub('归档战场')">归档战场</el-button>
      </div>

      <h4 class="bf-config-v1__sub-title">历史版本</h4>
      <template v-if="historyVersions.length > 0">
        <ul class="bf-config-v1__history-list">
          <li v-for="rec in historyVersions" :key="`${rec.version}-${rec.operatedAt}`">
            <strong>{{ rec.version }}</strong>
            · {{ rec.description }}
            <span class="bf-config-v1__history-meta">{{ rec.operator }} · {{ rec.operatedAt }}</span>
          </li>
        </ul>
      </template>
      <p v-else class="bf-config-v1__history-empty">
        首次发布前暂无历史版本。回滚生成新草案，确认发布后生效。
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
/**
 * 配置 v1 长页：分析协同流程、本体说明与发布记录（Mock 写回 analysisDataConfig.workflowNodes）。
 */
import { computed, ref } from "vue";
import { ElMessage } from "element-plus";
import { ANALYSIS_WORKFLOW_NODE_DETAILS } from "@/mock/battlefieldAnalysisConfig";
import { cloneAnalysisDataConfig } from "@/store/modules/battlefieldStore";
import { useBattlefieldStore } from "@/store/modules/battlefieldStore";
import type { AnalysisDataConfig } from "@/types/battlefieldManagement";

const emit = defineEmits<{
  "param-detail": [label: string];
  "preview-publish": [];
  "check-focus-rules": [];
}>();

const sectionRoot = ref<HTMLElement | null>(null);
const store = useBattlefieldStore();
const selectedNodeId = ref<string>("verify-data");

/**
 * 计算当前战场对象。
 */
const battlefield = computed(() => store.selectedBattlefield);

/**
 * 计算当前分析与数据配置。
 * 返回 AnalysisDataConfig | undefined。
 */
const config = computed(() => store.selectedAnalysisDataConfig);

/**
 * 计算流程节点列表。
 * 返回 AnalysisWorkflowNode[]。
 */
const workflowNodes = computed(() => config.value?.workflowNodes ?? []);

/**
 * 计算本体展示行。
 */
const ontologyRows = computed(() => config.value?.ontologyRows ?? []);

/**
 * 计算选中节点的分工说明。
 */
const selectedNodeDetail = computed(() => {
  const id = selectedNodeId.value;
  return id ? ANALYSIS_WORKFLOW_NODE_DETAILS[id] : undefined;
});

/**
 * 计算发布状态一行文案。
 * 返回 string。
 */
const publishStatusLine = computed(() => {
  const bf = battlefield.value;
  if (!bf) return "";
  const draftHint = bf.hasPendingChanges ? "已有未发布草案" : "无未发布草案";
  const last =
    bf.publishStatus === "published" && config.value?.versionRecords[0]?.operatedAt
      ? config.value.versionRecords[0].operatedAt
      : "--";
  return `当前版本 ${bf.versionLabel}，${draftHint}，最近发布 ${last}`;
});

/**
 * 计算可展示的历史版本列表。
 */
const historyVersions = computed(() => config.value?.versionRecords ?? []);

function persistConfig(next: AnalysisDataConfig) {
  const id = store.selectedBattlefieldId;
  if (!id) return;
  store.updateAnalysisDataConfig(id, next);
}

function isNodeEnabled(nodeId: string): boolean {
  const node = workflowNodes.value.find((n) => n.id === nodeId);
  return node?.enabled ?? false;
}

function toggleConfigurableNode(nodeId: string, enabled: boolean) {
  const c = config.value;
  if (!c) return;
  const next = cloneAnalysisDataConfig(c);
  const node = next.workflowNodes.find((n) => n.id === nodeId);
  if (!node || node.kind !== "configurable") return;
  node.enabled = enabled;
  persistConfig(next);
}

function selectNode(nodeId: string) {
  selectedNodeId.value = nodeId;
}

function saveWorkflowDraft() {
  const bfId = store.selectedBattlefieldId;
  if (!bfId || !config.value) return;
  const idx = store.battlefields.findIndex((b) => b.id === bfId);
  if (idx >= 0) {
    store.battlefields[idx].hasPendingChanges = true;
  }
  ElMessage.success("已保存流程草案（Mock）");
}

function emitStub(action: string) {
  ElMessage.info(`${action}：后期对接接口`);
}

defineExpose({ sectionRoot });
</script>

<style scoped lang="scss">
@use "./battlefieldTokens.scss" as *;

.bf-config-v1 {
  padding: 16px 18px 20px;
  margin-top: 20px;
  background: $bf-panel-elevated;
  border: 1px solid $bf-border;
  border-radius: 10px;
}

.bf-config-v1__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 16px;
}

.bf-config-v1__title {
  margin: 0 0 4px;
  font-size: 1.05rem;
  color: $bf-text;
}

.bf-config-v1__tabs-hint {
  margin: 0;
  font-size: 0.78rem;
  color: $bf-text-muted;
}

.bf-config-v1__block-title {
  margin: 0 0 10px;
  font-size: 0.95rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-config-v1__block-title--accent {
  color: $bf-warning;
}

.bf-config-v1__banner {
  padding: 10px 12px;
  margin-bottom: 14px;
  font-size: 0.78rem;
  line-height: 1.55;
  color: $bf-text-muted;
  background: rgba(37, 99, 235, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.28);
  border-radius: 6px;
}

.bf-config-v1__pipeline-wrap {
  overflow-x: auto;
  margin-bottom: 14px;
}

.bf-config-v1__pipeline {
  display: flex;
  flex-wrap: nowrap;
  gap: 6px;
  align-items: stretch;
  min-width: min-content;
  padding-bottom: 4px;
}

.bf-config-v1__node {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 118px;
  min-height: 92px;
  padding: 8px;
  text-align: left;
  cursor: pointer;
  background: $bf-panel;
  border: 1px solid $bf-border;
  border-radius: 8px;
  transition: border-color 0.15s;

  &--active {
    border-color: $bf-border-strong;
  }

  &--off {
    opacity: 0.45;
  }
}

.bf-config-v1__node-name {
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1.35;
  color: $bf-text;
}

.bf-config-v1__node-sub {
  flex: 1;
  font-size: 0.65rem;
  line-height: 1.35;
  color: $bf-text-muted;
}

.bf-config-v1__node-badge {
  align-self: flex-start;
  padding: 1px 6px;
  font-size: 0.6rem;
  border-radius: 4px;

  &--essential {
    color: #93c5fd;
    background: rgba(59, 130, 246, 0.15);
  }

  &--optional {
    color: #fcd34d;
    background: rgba(245, 158, 11, 0.12);
  }
}

.bf-config-v1__arrow {
  align-self: center;
  font-size: 0.85rem;
  color: $bf-text-muted;
}

.bf-config-v1__node-detail {
  padding: 12px;
  margin-bottom: 14px;
  background: $bf-panel;
  border: 1px solid $bf-border;
  border-radius: 8px;
}

.bf-config-v1__detail-title {
  margin: 0 0 4px;
  font-size: 0.85rem;
  color: $bf-text;
}

.bf-config-v1__detail-hint {
  margin: 0 0 10px;
  font-size: 0.72rem;
  color: $bf-text-muted;
}

.bf-config-v1__detail-dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 16px;
  margin: 0;
  font-size: 0.78rem;

  dt {
    margin: 0 0 2px;
    color: $bf-text-muted;
  }

  dd {
    margin: 0;
    line-height: 1.45;
    color: $bf-text;
  }
}

.bf-config-v1__flow-config {
  padding-top: 4px;
}

.bf-config-v1__flow-title {
  margin: 0 0 8px;
  font-size: 0.85rem;
  color: $bf-text;
}

.bf-config-v1__check {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
  font-size: 0.82rem;
  color: $bf-text;
  cursor: pointer;
}

.bf-config-v1__flow-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  margin-top: 10px;
}

.bf-config-v1__flow-foot {
  margin: 12px 0 0;
  font-size: 0.72rem;
  line-height: 1.5;
  color: $bf-text-muted;
}

.bf-config-v1__divider {
  height: 0;
  margin: 18px 0;
  border: 0;
  border-top: 1px solid $bf-border;
}

.bf-config-v1__ontology {
  margin: 0;
}

.bf-config-v1__ontology-row {
  display: grid;
  grid-template-columns: 100px 1fr;
  gap: 12px;
  padding: 10px 0;
  font-size: 0.82rem;
  border-bottom: 1px solid rgba(26, 58, 99, 0.6);

  &:last-child {
    border-bottom: 0;
  }

  dt {
    margin: 0;
    color: $bf-text-muted;
  }

  dd {
    margin: 0;
    line-height: 1.45;
    color: $bf-text;
  }
}

.bf-config-v1__record-hint {
  margin: 0 0 14px;
  font-size: 0.78rem;
  color: $bf-text-muted;
}

.bf-config-v1__sub-title {
  margin: 0 0 8px;
  font-size: 0.88rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-config-v1__publish-status {
  margin: 0 0 12px;
  font-size: 0.82rem;
  color: $bf-text-muted;
}

.bf-config-v1__publish-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-bottom: 8px;

  &--secondary {
    margin-bottom: 18px;
  }
}

.bf-config-v1__history-list {
  padding-left: 18px;
  margin: 0;
  font-size: 0.8rem;
  line-height: 1.6;
  color: $bf-text;
}

.bf-config-v1__history-meta {
  display: block;
  font-size: 0.72rem;
  color: $bf-text-muted;
}

.bf-config-v1__history-empty {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.55;
  color: $bf-text-muted;
}
</style>