<template>
  <el-dialog
    :model-value="visible"
    class="bf-theme-edit-dialog"
    width="920px"
    :show-close="false"
    :close-on-click-modal="false"
    destroy-on-close
    align-center
    @update:model-value="emit('update:visible', $event)"
  >
    <template #header>
      <div class="bf-theme-edit__head">
        <span class="bf-theme-edit__title">编辑长期主题</span>
        <el-button class="bf-theme-edit__close" text @click="close">关闭</el-button>
      </div>
    </template>

    <template v-if="theme && battlefield">
      <div class="bf-theme-edit__meta">
        <span class="bf-theme-edit__belongs">所属战场 {{ battlefield.name }}</span>
        <el-tag size="small" effect="dark" type="primary" class="bf-theme-edit__badge">
          长期持续跟踪
        </el-tag>
      </div>

      <div class="bf-theme-edit__layout">
        <section class="bf-theme-edit__main">
          <h3 class="bf-theme-edit__section-title">调整主题及关注内容</h3>
          <p class="bf-theme-edit__section-hint">
            基础信息与关注词可直接调整；范围、数据来源和分析流程沿用所属战场。
          </p>

          <el-form label-position="top" class="bf-theme-edit__form">
            <el-form-item label="主题名称" required>
              <el-input v-model="form.name" />
            </el-form-item>
            <el-form-item label="持续关注目的">
              <el-input v-model="form.purpose" type="textarea" :rows="3" />
            </el-form-item>
            <el-form-item label="重点关注">
              <el-input
                v-model="form.keyFocusText"
                placeholder="逗号分隔"
              />
            </el-form-item>
            <el-form-item label="关联关注词">
              <el-input
                v-model="form.relatedKeywordsText"
                type="textarea"
                :rows="2"
                placeholder="逗号分隔"
              />
            </el-form-item>

            <details class="bf-theme-edit__details" open>
              <summary class="bf-theme-edit__details-summary">详细设置</summary>
              <div class="bf-theme-edit__details-body">
                <el-form-item label="主题类型">
                  <el-select v-model="form.themeKind" class="bf-theme-edit__full">
                    <el-option
                      v-for="opt in themeKindOptions"
                      :key="opt.value"
                      :label="opt.label"
                      :value="opt.value"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="当前阶段">
                  <el-select v-model="form.phase" class="bf-theme-edit__full">
                    <el-option
                      v-for="opt in themePhaseOptions"
                      :key="opt.value"
                      :label="opt.label"
                      :value="opt.value"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="参与方">
                  <el-input v-model="form.participants" />
                </el-form-item>
                <el-form-item label="观察窗口（小时）">
                  <el-input-number
                    v-model="form.observationWindowHours"
                    :min="1"
                    :max="720"
                    controls-position="right"
                    class="bf-theme-edit__full"
                  />
                </el-form-item>
              </div>
            </details>
          </el-form>
        </section>

        <aside class="bf-theme-edit__aside">
          <h4 class="bf-theme-edit__aside-title">主题配置摘要</h4>
          <dl class="bf-theme-edit__summary">
            <div class="bf-theme-edit__summary-row">
              <dt>主题类型</dt>
              <dd>{{ summaryThemeKind }}</dd>
            </div>
            <div class="bf-theme-edit__summary-row">
              <dt>参与方</dt>
              <dd>{{ summaryParticipants }}</dd>
            </div>
            <div class="bf-theme-edit__summary-row">
              <dt>初始状态</dt>
              <dd>{{ theme.initialStatusLabel }}</dd>
            </div>
            <div class="bf-theme-edit__summary-row">
              <dt>运行策略</dt>
              <dd>{{ strategySummary }}</dd>
            </div>
            <div class="bf-theme-edit__summary-row">
              <dt>战场范围</dt>
              <dd>{{ theme.scopeDisplayLabel }}</dd>
            </div>
          </dl>
          <div class="bf-theme-edit__post-note">
            <p class="bf-theme-edit__crumb">主题目录 → 态势监控 → 主题进展</p>
            <p class="bf-theme-edit__footnote">
              后续事实、异常与分析均归属本主题，创建不会自动生成业务情报。
            </p>
          </div>
        </aside>
      </div>
    </template>

    <template #footer>
      <el-button @click="close">取消</el-button>
      <el-button type="primary" :disabled="!form.name.trim()" @click="submit">
        保存主题配置
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
/**
 * 编辑长期主题弹窗：左栏表单 + 右栏配置摘要（范围与战场级策略为只读摘要）。
 */
import { computed, reactive, watch } from "vue";
import type {
  Battlefield,
  LongTermTheme,
  LongTermThemeEditPayload,
  LongTermThemeKind,
  LongTermThemePhase,
} from "@/types/battlefieldManagement";
import {
  formatThemeStrategySummary,
  LONG_TERM_THEME_KIND_LABELS,
  LONG_TERM_THEME_PHASE_LABELS,
} from "@/utils/battlefieldDisplay";

const props = defineProps<{
  visible: boolean;
  theme: LongTermTheme | null;
  /** 当前选中战场，用于所属战场名与运行策略摘要 */
  battlefield: Battlefield | undefined;
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  submit: [payload: LongTermThemeEditPayload];
}>();

const form = reactive({
  name: "",
  purpose: "",
  keyFocusText: "",
  relatedKeywordsText: "",
  themeKind: "long_situational_topic" as LongTermThemeKind,
  phase: "data_pending" as LongTermThemePhase,
  participants: "",
  observationWindowHours: 24,
});

const themeKindOptions = Object.entries(LONG_TERM_THEME_KIND_LABELS).map(([value, label]) => ({
  value: value as LongTermThemeKind,
  label,
}));

const themePhaseOptions = Object.entries(LONG_TERM_THEME_PHASE_LABELS).map(([value, label]) => ({
  value: value as LongTermThemePhase,
  label,
}));

/**
 * 计算摘要区主题类型文案（随表单 themeKind 变化）。
 * 返回 string。
 */
const summaryThemeKind = computed(() => LONG_TERM_THEME_KIND_LABELS[form.themeKind]);

/**
 * 计算摘要区参与方文案。
 * 返回 string。
 */
const summaryParticipants = computed(() => {
  const p = form.participants.trim();
  return p || "未指定 · 可稍后补充";
});

/**
 * 计算摘要区运行策略（主题观察窗口 + 战场更新间隔）。
 * 返回 string。
 */
const strategySummary = computed(() => {
  const strategy = props.battlefield?.operationalStrategy;
  if (!strategy) return "—";
  return formatThemeStrategySummary(form.observationWindowHours, strategy);
});

function splitCommaList(text: string): string[] {
  return text
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function listToCommaText(list: string[]): string {
  return list.join("，");
}

function copyThemeToForm(theme: LongTermTheme) {
  form.name = theme.name;
  form.purpose = theme.purpose;
  form.keyFocusText = listToCommaText(theme.keyFocus);
  form.relatedKeywordsText = listToCommaText(theme.relatedKeywords);
  form.themeKind = theme.themeKind;
  form.phase = theme.phase;
  form.participants = theme.participants;
  form.observationWindowHours = theme.observationWindowHours;
}

/**
 * 监听弹窗打开与主题 id。
 * 回调不返回清理函数。
 * 作用：打开时从 store 主题拷贝草稿，避免 structuredClone 响应式对象。
 */
watch(
  () => [props.visible, props.theme?.id] as const,
  ([open, themeId]) => {
    if (!open || !themeId || !props.theme) return;
    copyThemeToForm(props.theme);
  },
);

function close() {
  emit("update:visible", false);
}

function submit() {
  const payload: LongTermThemeEditPayload = {
    name: form.name.trim(),
    purpose: form.purpose.trim(),
    keyFocus: splitCommaList(form.keyFocusText),
    relatedKeywords: splitCommaList(form.relatedKeywordsText),
    themeKind: form.themeKind,
    phase: form.phase,
    participants: form.participants.trim(),
    observationWindowHours: form.observationWindowHours,
  };
  emit("submit", payload);
  emit("update:visible", false);
}
</script>

<style scoped lang="scss">
@use "../battlefieldTokens.scss" as *;

.bf-theme-edit__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bf-theme-edit__title {
  font-size: 1rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-theme-edit__close {
  color: $bf-text-muted !important;
}

.bf-theme-edit__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.bf-theme-edit__belongs {
  font-size: 0.85rem;
  color: $bf-text-muted;
}

.bf-theme-edit__layout {
  display: grid;
  grid-template-columns: 1fr 260px;
  gap: 24px;
  align-items: start;
}

.bf-theme-edit__section-title {
  margin: 0 0 6px;
  font-size: 0.95rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-theme-edit__section-hint {
  margin: 0 0 16px;
  font-size: 0.78rem;
  line-height: 1.5;
  color: $bf-text-muted;
}

.bf-theme-edit__details {
  margin-top: 4px;
  border-top: 1px solid $bf-border;
}

.bf-theme-edit__details-summary {
  padding: 12px 0;
  font-size: 0.85rem;
  color: $bf-text;
  cursor: pointer;
  list-style: none;
}

.bf-theme-edit__details-summary::-webkit-details-marker {
  display: none;
}

.bf-theme-edit__details-body {
  display: flex;
  flex-direction: column;
  gap: 0;
  padding-bottom: 8px;
}

.bf-theme-edit__full {
  width: 100%;
}

.bf-theme-edit__aside {
  padding: 14px 16px;
  background: $bf-panel-elevated;
  border: 1px solid $bf-border;
  border-radius: 8px;
}

.bf-theme-edit__aside-title {
  margin: 0 0 12px;
  font-size: 0.88rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-theme-edit__summary {
  margin: 0;
}

.bf-theme-edit__summary-row {
  margin-bottom: 10px;

  dt {
    margin: 0 0 2px;
    font-size: 0.72rem;
    color: $bf-text-muted;
  }

  dd {
    margin: 0;
    font-size: 0.82rem;
    line-height: 1.45;
    color: $bf-text;
  }
}

.bf-theme-edit__post-note {
  padding-top: 12px;
  margin-top: 12px;
  border-top: 1px solid $bf-border;
}

.bf-theme-edit__crumb {
  margin: 0 0 8px;
  font-size: 0.72rem;
  color: $bf-accent;
}

.bf-theme-edit__footnote {
  margin: 0;
  font-size: 0.72rem;
  line-height: 1.5;
  color: $bf-text-muted;
}

@media (max-width: 800px) {
  .bf-theme-edit__layout {
    grid-template-columns: 1fr;
  }
}
</style>