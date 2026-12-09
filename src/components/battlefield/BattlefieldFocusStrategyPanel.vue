<template>
  <!-- 关注内容 + 运行策略（上下分区）；编辑/调整时局部展开表单 -->
  <div class="bf-focus-strategy">
    <!-- ---------- 关注内容 ---------- -->
    <section class="bf-block">
      <div class="bf-block__head">
        <h4 class="bf-block__title">关注内容</h4>
        <el-button
          v-if="!focusEditing"
          size="small"
          class="bf-block__action"
          @click="startFocusEdit"
        >
          编辑
        </el-button>
        <el-button v-else text size="small" class="bf-block__collapse" @click="focusEditing = false">
          收起编辑
        </el-button>
      </div>

      <p v-if="!focusEditing" class="bf-block__hint">相关材料将持续归入下方主题</p>

      <template v-if="!focusEditing">
        <div class="bf-block__tags">
          <el-tag
            v-for="tag in focus.keywords"
            :key="tag"
            size="small"
            effect="dark"
            class="bf-tag"
          >
            {{ tag }}
          </el-tag>
        </div>
      </template>

      <div v-else class="bf-block__editor">
        <label class="bf-field-label">关注词（每行一个）</label>
        <el-input v-model="focusDraft.keywordsText" type="textarea" :rows="5" />
        <label class="bf-field-label">排除内容（每行一个）</label>
        <el-input v-model="focusDraft.excludesText" type="textarea" :rows="3" />
        <div class="bf-editor-actions">
          <el-button text size="small" @click="onSuggestConcepts">建议关联概念</el-button>
          <el-button size="small" type="primary" @click="saveFocus">保存关注内容</el-button>
          <el-button text size="small" @click="onCheckMatch">检查匹配</el-button>
        </div>
      </div>
    </section>

  <hr class="bf-divider" />

    <!-- ---------- 运行策略 ---------- -->
    <section class="bf-block">
      <div class="bf-block__head">
        <h4 class="bf-block__title">运行策略</h4>
        <el-button
          v-if="!strategyEditing"
          size="small"
          class="bf-block__action"
          @click="startStrategyEdit"
        >
          调整
        </el-button>
        <el-button
          v-else
          text
          size="small"
          class="bf-block__collapse"
          @click="strategyEditing = false"
        >
          收起编辑
        </el-button>
      </div>

      <template v-if="!strategyEditing && strategy">
        <div class="bf-metrics">
          <div class="bf-metric">
            <span class="bf-metric__label">观察窗口</span>
            <span class="bf-metric__value">
              近 <strong>{{ strategy.observationWindowHours }}</strong> 小时
            </span>
          </div>
          <div class="bf-metric">
            <span class="bf-metric__label">更新间隔</span>
            <span class="bf-metric__value">
              <strong>{{ strategy.updateIntervalMinutes }}</strong> 分钟
            </span>
          </div>
        </div>
        <p class="bf-block__footnote">{{ assistanceLabel }}</p>
      </template>

      <div v-else-if="strategyEditing" class="bf-block__editor">
        <label class="bf-field-label">观察窗口（小时）</label>
        <el-input-number
          v-model="strategyDraft.observationWindowHours"
          :min="1"
          :max="720"
          controls-position="right"
          class="bf-field-number"
        />
        <label class="bf-field-label">更新间隔（分钟）</label>
        <el-input-number
          v-model="strategyDraft.updateIntervalMinutes"
          :min="5"
          :max="1440"
          controls-position="right"
          class="bf-field-number"
        />
        <label class="bf-field-label">辅助方式</label>
        <el-select v-model="strategyDraft.assistanceMode" class="bf-field-select">
          <el-option
            v-for="opt in assistanceOptions"
            :key="opt.value"
            :label="opt.label"
            :value="opt.value"
          />
        </el-select>
        <el-button size="small" type="primary" class="bf-save-strategy" @click="saveStrategy">
          保存更新方式
        </el-button>
      </div>
    </section>

    <hr class="bf-divider" />

    <!-- ---------- 资料状态 ---------- -->
    <section class="bf-block bf-block--status">
      <div class="bf-status-head">
        <span class="bf-status-icon" aria-hidden="true">◆</span>
        <span class="bf-status-title">资料状态</span>
      </div>
      <p class="bf-status-text">{{ dataStatusText }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
/**
 * 战场级：关注内容与运行策略展示及就地编辑，读写 battlefieldStore。
 */
import { computed, reactive, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { useBattlefieldStore } from "@/store/modules/battlefieldStore";
import {
  formatAssistanceMode,
  OPERATIONAL_ASSISTANCE_LABELS,
} from "@/utils/battlefieldDisplay";
import type { FocusContent, OperationalAssistanceMode, OperationalStrategy } from "@/types/battlefieldManagement";

const store = useBattlefieldStore();

const focusEditing = ref(false);
const strategyEditing = ref(false);

const focusDraft = reactive({
  keywordsText: "",
  excludesText: "",
});

const strategyDraft = reactive<OperationalStrategy>({
  observationWindowHours: 24,
  updateIntervalMinutes: 60,
  assistanceMode: "analysis_human_confirm",
});

/**
 * 计算当前战场的关注内容。
 * 返回 FocusContent | undefined。
 */
const focus = computed((): FocusContent => {
  return store.selectedFocusContent ?? { keywords: [], excludes: [] };
});

/**
 * 计算当前战场的运行策略。
 * 返回 OperationalStrategy | undefined。
 */
const strategy = computed(() => store.selectedOperationalStrategy);

/**
 * 计算辅助方式展示文案。
 * 返回 string。
 */
const assistanceLabel = computed(() => {
  const mode = strategy.value?.assistanceMode ?? "analysis_human_confirm";
  return formatAssistanceMode(mode).replace("，", " · ");
});

/**
 * 计算资料状态说明。
 * 返回 string。
 */
const dataStatusText = computed(() => {
  const label = store.selectedBattlefield?.dataStatusLabel ?? "";
  if (label === "待接入") return "当前战场业务资料待接入";
  return label ? `当前战场业务资料：${label}` : "当前战场业务资料待接入";
});

const assistanceOptions = Object.entries(OPERATIONAL_ASSISTANCE_LABELS).map(([value, label]) => ({
  value: value as OperationalAssistanceMode,
  label,
}));

function linesToList(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function listToLines(list: string[]): string {
  return list.join("\n");
}

function startFocusEdit() {
  focusDraft.keywordsText = listToLines(focus.value.keywords);
  focusDraft.excludesText = listToLines(focus.value.excludes);
  focusEditing.value = true;
  strategyEditing.value = false;
}

/**
 * 从 store 中的运行策略摘出可编辑草稿（勿对 Pinia 响应式对象做 structuredClone）。
 */
function copyOperationalStrategyToDraft(source: OperationalStrategy) {
  strategyDraft.observationWindowHours = source.observationWindowHours;
  strategyDraft.updateIntervalMinutes = source.updateIntervalMinutes;
  strategyDraft.assistanceMode = source.assistanceMode;
}

function startStrategyEdit() {
  if (!strategy.value) return;
  copyOperationalStrategyToDraft(strategy.value);
  strategyEditing.value = true;
  focusEditing.value = false;
}

function saveFocus() {
  const id = store.selectedBattlefieldId;
  if (!id) return;
  store.updateFocusContent(id, {
    keywords: linesToList(focusDraft.keywordsText),
    excludes: linesToList(focusDraft.excludesText),
  });
  focusEditing.value = false;
  ElMessage.success("已保存关注内容（Mock）");
}

function saveStrategy() {
  const id = store.selectedBattlefieldId;
  if (!id) return;
  store.updateOperationalStrategy(id, {
    observationWindowHours: strategyDraft.observationWindowHours,
    updateIntervalMinutes: strategyDraft.updateIntervalMinutes,
    assistanceMode: strategyDraft.assistanceMode,
  });
  strategyEditing.value = false;
  ElMessage.success("已保存运行策略（Mock）");
}

function onSuggestConcepts() {
  ElMessage.info("建议关联概念：后期对接推荐接口");
}

function onCheckMatch() {
  ElMessage.info("检查匹配：后期对接匹配校验接口");
}

/**
 * 监听选中战场切换。
 * 回调不返回清理函数。
 * 作用：切换战场时收起就地编辑态，避免草稿串台。
 */
watch(
  () => store.selectedBattlefieldId,
  () => {
    focusEditing.value = false;
    strategyEditing.value = false;
  },
);
</script>

<style scoped lang="scss">
@use "./battlefieldTokens.scss" as *;

.bf-focus-strategy {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.bf-block {
  padding: 4px 0 12px;
}

.bf-block__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.bf-block__title {
  margin: 0;
  font-size: 0.92rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-block__hint {
  margin: 0 0 10px;
  font-size: 0.78rem;
  color: $bf-text-muted;
}

.bf-block__footnote {
  margin: 10px 0 0;
  font-size: 0.78rem;
  color: $bf-text-muted;
}

.bf-block__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.bf-tag {
  border-color: $bf-border;
}

.bf-divider {
  height: 0;
  margin: 4px 0 12px;
  border: 0;
  border-top: 1px solid $bf-border;
}

.bf-metrics {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 8px;
}

.bf-metric__label {
  display: block;
  margin-bottom: 4px;
  font-size: 0.75rem;
  color: $bf-text-muted;
}

.bf-metric__value {
  font-size: 0.88rem;
  color: $bf-text-muted;

  strong {
    font-size: 1.15rem;
    font-weight: 600;
    color: $bf-text;
  }
}

.bf-block__editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
}

.bf-field-label {
  font-size: 0.78rem;
  color: $bf-text-muted;
}

.bf-field-number,
.bf-field-select {
  width: 100%;
}

.bf-editor-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-top: 4px;
}

.bf-save-strategy {
  margin-top: 4px;
  align-self: flex-start;
}

.bf-block--status {
  padding-bottom: 0;
}

.bf-status-head {
  display: flex;
  gap: 6px;
  align-items: center;
  margin-bottom: 4px;
}

.bf-status-icon {
  font-size: 10px;
  color: $bf-accent;
}

.bf-status-title {
  font-size: 0.88rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-status-text {
  margin: 0;
  font-size: 0.8rem;
  color: $bf-text-muted;
}

.bf-block__collapse {
  color: $bf-text-muted !important;
}
</style>