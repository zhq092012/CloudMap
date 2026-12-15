<template>
  <el-dialog
    :model-value="visible"
    class="bf-create-dialog"
    :width="dialogWidth"
    :show-close="false"
    :close-on-click-modal="false"
    destroy-on-close
    align-center
    @update:model-value="emit('update:visible', $event)"
    @closed="resetWizard"
  >
    <template #header>
      <div class="bf-create__head">
        <span class="bf-create__title">{{ dialogTitle }}</span>
        <el-button class="bf-create__close" text @click="close">关闭</el-button>
      </div>
    </template>

    <nav class="bf-create__steps" aria-label="新建战场步骤">
      <div class="bf-create__steps-row">
        <template v-for="(item, index) in wizardStepItems" :key="item.id">
          <div
            class="bf-create__step-indicator"
            :class="wizardStepIndicatorClass(index)"
          >
            <span class="bf-create__step-num">{{ index + 1 }}</span>
            <span class="bf-create__step-label">{{ item.title }}</span>
          </div>
          <span
            v-if="index < wizardStepItems.length - 1"
            class="bf-create__step-connector"
            :class="{ 'bf-create__step-connector--done': step > index + 1 }"
            aria-hidden="true"
          />
        </template>
      </div>
      <hr class="bf-create__steps-divider" />
    </nav>

    <!-- Step 1 -->
    <section v-if="step === 1" class="bf-create__step bf-create__step--intent">
      <h3 class="bf-create__lead">你希望持续关注哪里，了解什么？</h3>
      <p class="bf-create__sub">
        描述区域、主要冲突或长期态势。助手会补齐范围和关注内容。
      </p>
      <el-input
        v-model="intentText"
        type="textarea"
        :rows="6"
        class="bf-create__intent-input"
        placeholder="例如：持续关注俄乌冲突，重点看黑海通航与港口变化，查看近48小时的信息"
      />
      <p class="bf-create__chips-label">从一个方向开始</p>
      <div class="bf-create__chips">
        <button
          v-for="qs in quickStarts"
          :key="qs.id"
          type="button"
          class="bf-create__chip"
          :class="{ 'bf-create__chip--active': quickStartId === qs.id }"
          @click="applyQuickStart(qs)"
        >
          {{ qs.label }}
        </button>
      </div>
      <div class="bf-create__info-banner">
        先选择一个方向，或直接描述关注意图；助手不会按一次行动自动创建长期主题。
      </div>
      <p class="bf-create__footnote">
        主题持续跟踪后续发展；近24小时、近48小时只是查看窗口。
      </p>
    </section>

    <!-- Step 2 -->
    <section v-else-if="step === 2" class="bf-create__step bf-create__step--confirm">
      <h3 class="bf-create__lead bf-create__lead--sm">核对区域和你真正关心的内容</h3>
      <p class="bf-create__sub">
        创建后的页面会沿用当前态势页，只是切换地图范围与主题信息。
      </p>
      <div class="bf-create__split">
        <el-form label-position="top" class="bf-create__form">
          <el-form-item label="战场名称" required>
            <el-input v-model="step2.battlefieldName" />
          </el-form-item>
          <el-form-item label="长期主题事件" required>
            <el-input v-model="step2.themeName" />
          </el-form-item>
          <el-form-item label="关注区域">
            <el-select
              v-model="step2.scopePresetId"
              class="bf-create__full"
              filterable
              placeholder="选择关注区域"
            >
              <el-option
                v-for="p in scopePresets"
                :key="p.id"
                :label="p.label"
                :value="p.id"
              />
            </el-select>
            <p v-if="regionsLoadFailed" class="bf-create__region-warn">
              区域列表加载失败，已使用内置区域；请检查 services 服务后重试
            </p>
          </el-form-item>
          <el-form-item label="查看最近多少小时">
            <el-input-number
              v-model="step2.observationWindowHours"
              :min="1"
              :max="720"
              controls-position="right"
              class="bf-create__full"
            />
          </el-form-item>
          <el-form-item label="希望了解的问题">
            <el-input v-model="step2.intentDescription" type="textarea" :rows="3" />
          </el-form-item>
          <el-form-item label="重点关注">
            <div class="bf-create__focus-grid">
              <label
                v-for="opt in focusOptions"
                :key="opt.id"
                class="bf-create__focus-tile"
                :class="{ 'bf-create__focus-tile--on': step2.selectedFocusIds.includes(opt.id) }"
              >
                <input v-model="step2.selectedFocusIds" type="checkbox" :value="opt.id" class="bf-create__focus-check" />
                <span>{{ opt.label }}</span>
              </label>
            </div>
          </el-form-item>
          <details class="bf-create__details">
            <summary>补充检索词与管理信息</summary>
            <div class="bf-create__details-body">
              <el-form-item label="补充检索词（逗号或换行）">
                <el-input v-model="step2.supplementalKeywords" type="textarea" :rows="2" />
              </el-form-item>
              <el-form-item label="负责人">
                <el-input v-model="step2.owner" />
              </el-form-item>
            </div>
          </details>
        </el-form>
        <div class="bf-create__map-col">
          <BattlefieldScopeMap
            v-if="visible && previewBbox"
            :key="step2.scopePresetId"
            :bbox="previewBbox"
            :interactive="false"
          />
          <p class="bf-create__map-label">{{ scopePresetLabel }}</p>
          <p class="bf-create__map-hint">区域草案，可在创建后继续调整边界</p>
          <p class="bf-create__map-offline">正在加载卫星影像，离线时显示关注区坐标预览</p>
        </div>
      </div>
    </section>

    <!-- Step 3 -->
    <section v-else class="bf-create__step bf-create__step--preview">
      <h3 class="bf-create__lead bf-create__lead--sm">
        {{ step2.battlefieldName }}将如何展示？
      </h3>
      <h4 class="bf-create__preview-crumb">
        {{ step2.battlefieldName }} / {{ step2.themeName }}
      </h4>
      <div class="bf-create__preview-frame">
        <div class="bf-create__preview-grid">
          <aside class="bf-create__preview-side">
            <span class="bf-create__preview-tab bf-create__preview-tab--on">作战要素</span>
            <span class="bf-create__preview-tab">开源情报</span>
            <span class="bf-create__preview-tab">战场图谱</span>
            <p class="bf-create__preview-muted">设施 · 装备 · 部队 · 社会</p>
            <p class="bf-create__preview-placeholder">本主题要素将按类别展示</p>
          </aside>
          <div class="bf-create__preview-main">
            <div class="bf-create__preview-stats">
              <span>潜在异常 0</span>
              <span>威胁评估 0</span>
            </div>
            <div class="bf-create__preview-map">
              <BattlefieldScopeMap
                v-if="visible && previewBbox"
                :bbox="previewBbox"
                :interactive="false"
              />
              <span class="bf-create__preview-map-overlay">正在加载卫星影像...</span>
            </div>
            <div class="bf-create__preview-tabs-bottom">
              <span
                v-for="tag in previewBottomTags"
                :key="tag"
                class="bf-create__preview-pill"
              >
                {{ tag }}
              </span>
            </div>
          </div>
          <aside class="bf-create__preview-ai">
            <p class="bf-create__preview-ai-title">云脑智能分析</p>
            <p
              v-for="line in previewAiLines"
              :key="line"
              class="bf-create__preview-muted"
            >
              {{ line }}
            </p>
          </aside>
        </div>
      </div>
      <div class="bf-create__preview-summary">
        <div>
          <p class="bf-create__summary-label">你的关注点</p>
          <p class="bf-create__summary-value">{{ focusSummaryText }}</p>
        </div>
        <div>
          <p class="bf-create__summary-label">当前可展示的信息</p>
          <p class="bf-create__summary-value">{{ displayableInfoText }}</p>
        </div>
      </div>
    </section>

    <template #footer>
      <div class="bf-create__footer">
        <template v-if="step === 1">
          <el-button @click="close">取消</el-button>
          <el-button type="primary" :disabled="!intentText.trim()" @click="goStep2">
            生成关注配置
          </el-button>
        </template>
        <template v-else-if="step === 2">
          <el-button @click="step = 1">返回</el-button>
          <el-button @click="saveDraft">保存草稿</el-button>
          <el-button type="primary" :disabled="!step2Valid" @click="step = 3">
            预览态势效果
          </el-button>
        </template>
        <template v-else>
          <el-button @click="step = 2">返回调整</el-button>
          <el-button @click="saveDraft">保存草稿</el-button>
          <el-button type="primary" :disabled="!step2Valid" @click="createAndEnter">
            {{ primaryEnterLabel }}
          </el-button>
        </template>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
/**
 * 新建/编辑战场共用三步向导弹窗：描述意图 → 确认范围与关注 → 预览态势效果。
 */
import { computed, reactive, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import type { Battlefield, BattlefieldCreateWizardSubmit } from "@/types/battlefieldManagement";
import { previewBattlefieldFromSentence } from "@/api/battlefieldManagement";
import { listRegions, type Region } from "@/api/regions";
import BattlefieldScopeMap from "@/components/battlefield/BattlefieldScopeMap.vue";
import {
  BATTLEFIELD_CREATE_FOCUS_OPTIONS,
  BATTLEFIELD_CREATE_QUICK_STARTS,
  BATTLEFIELD_SCOPE_PRESETS,
  buildStep2DraftFromBattlefield,
  buildStep2DraftFromIntent,
  focusIdsToLabels,
  getScopePresetById,
  matchFocusIdsFromKeywords,
  parseSupplementalKeywords,
  regionToPreset,
  setRegions,
  type BattlefieldCreateStep2Draft,
} from "@/utils/battlefieldCreateWizard";

const props = withDefaults(
  defineProps<{
    visible: boolean;
    /** create：新建；edit：编辑当前战场并回显 */
    mode?: "create" | "edit";
    /** 编辑模式下用于回显的战场 */
    editBattlefield?: Battlefield | null;
  }>(),
  {
    mode: "create",
    editBattlefield: null,
  },
);

const emit = defineEmits<{
  "update:visible": [v: boolean];
  /** 保存草稿：创建 draft 战场并留在管理页 */
  "save-draft": [payload: BattlefieldCreateWizardSubmit];
  /** 创建完成并进入态势监控 */
  "create-and-enter": [payload: BattlefieldCreateWizardSubmit];
}>();

const step = ref<1 | 2 | 3>(1);
const intentText = ref("");
const quickStartId = ref<string | null>(null);
/** regions 表数据源（含中文 label）；加载失败时使用内置预设。 */
const regions = ref<Region[]>([]);
const regionsLoadFailed = ref(false);

const step2 = reactive<BattlefieldCreateStep2Draft>({
  battlefieldName: "",
  themeName: "",
  scopePresetId: "middle-east",
  observationWindowHours: 24,
  intentDescription: "",
  selectedFocusIds: [],
  supplementalKeywords: "",
  owner: "区域管理员",
});

const quickStarts = BATTLEFIELD_CREATE_QUICK_STARTS;
/** 下拉数据源：优先 regions 的 (id,label)，回退内置三个预设。 */
const scopePresets = computed(() =>
  regions.value.length > 0 ? regions.value.map(regionToPreset) : BATTLEFIELD_SCOPE_PRESETS,
);
const focusOptions = BATTLEFIELD_CREATE_FOCUS_OPTIONS;

/**
 * 计算步骤条 active 索引（0-based）。
 * 返回 number。
 */
/** 向导三步标题（与视觉步骤条一致） */
const wizardStepItems = [
  { id: "intent", title: "描述关注意图" },
  { id: "scope", title: "确认关注范围" },
  { id: "preview", title: "预览态势效果" },
] as const;

/**
 * 返回步骤圆点与标题的状态 class 名。
 */
function wizardStepIndicatorClass(index: number): string {
  const n = index + 1;
  if (step.value > n) return "bf-create__step-indicator--done";
  if (step.value === n) return "bf-create__step-indicator--active";
  return "bf-create__step-indicator--pending";
}

/**
 * 计算弹窗标题。
 * 返回 string。
 */
const dialogTitle = computed(() => (props.mode === "edit" ? "编辑战场" : "新建战场"));

/**
 * 计算第三步主按钮文案。
 * 返回 string。
 */
const primaryEnterLabel = computed(() =>
  props.mode === "edit" ? "保存并进入态势" : "创建并进入态势",
);

/**
 * 计算弹窗宽度（第二步/第三步更宽）。
 * 返回 string。
 */
const dialogWidth = computed(() => (step.value === 1 ? "720px" : "960px"));

/**
 * 计算第二步地图预览 bbox。
 */
const previewBbox = computed(() => {
  try {
    return getScopePresetById(step2.scopePresetId).bbox;
  } catch {
    return null;
  }
});

/**
 * 计算关注区域展示名。
 * 返回 string。
 */
const scopePresetLabel = computed(() => {
  try {
    return getScopePresetById(step2.scopePresetId).label;
  } catch {
    return "关注区";
  }
});

/**
 * 计算第二步表单是否可提交。
 * 返回 boolean。
 */
const step2Valid = computed(
  () =>
    step2.battlefieldName.trim().length > 0 &&
    step2.themeName.trim().length > 0 &&
    step2.selectedFocusIds.length > 0,
);

/**
 * 计算第三步底栏「你的关注点」文案。
 * 返回 string。
 */
const focusSummaryText = computed(() => {
  const tags = focusIdsToLabels(step2.selectedFocusIds);
  const extra = parseSupplementalKeywords(step2.supplementalKeywords);
  const all = [...tags, ...extra];
  return all.length > 0 ? all.join(" · ") : "待补充";
});

/**
 * 计算第三步「当前可展示的信息」说明。
 * 返回 string。
 */
const displayableInfoText = computed(() => {
  return `近 ${step2.observationWindowHours} 小时窗口 · ${scopePresetLabel.value} · 资料待接入后可展示要素与异常研判`;
});

const previewBottomTags = computed(() => focusIdsToLabels(step2.selectedFocusIds).slice(0, 3));

const previewAiLines = [
  "潜在异常研判 · 待本主题信息",
  "能力变化 · 待本主题信息",
  "态势报告 · 待本主题信息",
  "重点关注 · 待本主题信息",
];

/**
 * 监听弹窗打开。
 * 回调不返回清理函数。
 * 作用：每次打开重置为第一步。
 */
watch(
  () => props.visible,
  (open) => {
    if (!open) return;
    void ensureRegionsLoaded().then(() => {
      resetWizard();
      if (props.mode === "edit" && props.editBattlefield) {
        hydrateFromBattlefield(props.editBattlefield);
      }
    });
  },
);

/** 加载 regions 数据源；失败时回退内置预设，不阻塞向导。 */
async function ensureRegionsLoaded(): Promise<void> {
  if (regions.value.length > 0) return;
  try {
    const list = await listRegions();
    if (Array.isArray(list) && list.length > 0) {
      regions.value = list;
      setRegions(list);
      regionsLoadFailed.value = false;
    } else {
      regionsLoadFailed.value = true;
      setRegions([]);
    }
  } catch (error) {
    console.warn("[BattlefieldCreateDialog] regions 加载失败，回退内置预设:", error);
    regionsLoadFailed.value = true;
    setRegions([]);
  }
}

/** 默认区域 id：有 regions 时用 Global，否则内置 middle-east。 */
function defaultScopeId(): string {
  if (regions.value.length > 0) {
    const g = regions.value.find((r) => r.name === "Global") ?? regions.value[0];
    return String(g.id);
  }
  return "middle-east";
}

function resetWizard() {
  step.value = 1;
  intentText.value = "";
  quickStartId.value = null;
  Object.assign(step2, {
    battlefieldName: "",
    themeName: "",
    scopePresetId: defaultScopeId(),
    observationWindowHours: 24,
    intentDescription: "",
    selectedFocusIds: [] as string[],
    supplementalKeywords: "",
    owner: "区域管理员",
  });
}

function hydrateFromBattlefield(bf: Battlefield) {
  const draft = buildStep2DraftFromBattlefield(bf);
  intentText.value = draft.intentDescription;
  Object.assign(step2, draft);
}

function close() {
  emit("update:visible", false);
}

function applyQuickStart(qs: (typeof quickStarts)[number]) {
  quickStartId.value = qs.id;
  intentText.value = qs.intentTemplate;
}

async function goStep2() {
  // 本地先基于 regions + 描述生成草稿（战场名称/主题/区域/观察窗口）。
  let draft = buildStep2DraftFromIntent(intentText.value, quickStartId.value);
  const usingRegions = regions.value.length > 0;
  try {
    // 后端「战场构建规划师」只用于补充关注项与检索词；其 scopePresetId 是旧预设 id，
    // 与 regions 不匹配，故在 regions 模式下丢弃后端的名称/主题/区域，保留本地结果。
    const analysis = await previewBattlefieldFromSentence(intentText.value, draft.owner);
    draft = {
      battlefieldName: usingRegions
        ? draft.battlefieldName
        : analysis.draft.battlefieldName || draft.battlefieldName,
      themeName: usingRegions ? draft.themeName : analysis.draft.themeName || draft.themeName,
      scopePresetId: usingRegions ? draft.scopePresetId : analysis.draft.scopePresetId || draft.scopePresetId,
      observationWindowHours:
        analysis.draft.observationWindowHours || draft.observationWindowHours,
      intentDescription: analysis.draft.intentDescription || draft.intentDescription,
      selectedFocusIds: matchFocusIdsFromKeywords(analysis.draft.focusTags),
      supplementalKeywords:
        analysis.draft.supplementalKeywords.join("，") || draft.supplementalKeywords,
      owner: analysis.draft.owner || draft.owner,
    };
    if (!analysis.feasible || analysis.clarifications.length > 0) {
      ElMessage.warning(
        analysis.clarifications[0] ?? "意图信息有限，已生成默认草稿，请核对后再创建。",
      );
    }
  } catch (error) {
    console.warn("[BattlefieldCreateDialog] 智能体解析失败，使用本地规则:", error);
  }
  if (props.mode === "edit") {
    draft.battlefieldName = step2.battlefieldName || draft.battlefieldName;
    draft.themeName = step2.themeName || draft.themeName;
    draft.owner = step2.owner;
    draft.supplementalKeywords = step2.supplementalKeywords || draft.supplementalKeywords;
  }
  Object.assign(step2, draft);
  step.value = 2;
}

function buildSubmitPayload(): BattlefieldCreateWizardSubmit {
  let regionName: string | undefined;
  let regionLabel: string | undefined;
  try {
    const preset = getScopePresetById(step2.scopePresetId);
    regionName = preset.regionName;
    regionLabel = preset.label;
  } catch {
    // 未知预设时留空，态势页将展示全部设施
  }
  return {
    battlefieldName: step2.battlefieldName.trim(),
    themeName: step2.themeName.trim(),
    scopePresetId: step2.scopePresetId,
    regionName,
    regionLabel,
    observationWindowHours: step2.observationWindowHours,
    intentDescription: step2.intentDescription.trim(),
    focusTags: focusIdsToLabels(step2.selectedFocusIds),
    owner: step2.owner.trim() || undefined,
    supplementalKeywords: parseSupplementalKeywords(step2.supplementalKeywords),
  };
}

function saveDraft() {
  if (!step2Valid.value) return;
  emit("save-draft", buildSubmitPayload());
  close();
}

function createAndEnter() {
  if (!step2Valid.value) return;
  emit("create-and-enter", buildSubmitPayload());
}
</script>

<style scoped lang="scss">
@use "../battlefieldTokens.scss" as *;

.bf-create__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bf-create__title {
  font-size: 1rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-create__close {
  color: $bf-text-muted !important;
}

.bf-create__steps {
  margin: 4px 0 0;
}

.bf-create__steps-row {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 12px 12px;
}

.bf-create__step-indicator {
  display: flex;
  flex-shrink: 0;
  gap: 8px;
  align-items: center;
}

.bf-create__step-num {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1;
  border-radius: 50%;
}

.bf-create__step-indicator--pending .bf-create__step-num {
  color: #9ca3af;
  background: transparent;
  border: 1px solid #4b5563;
}

.bf-create__step-indicator--active .bf-create__step-num,
.bf-create__step-indicator--done .bf-create__step-num {
  color: #fff;
  background: $bf-accent;
  border: 1px solid $bf-accent;
}

.bf-create__step-label {
  font-size: 0.82rem;
  white-space: nowrap;
}

.bf-create__step-indicator--pending .bf-create__step-label {
  color: #9ca3af;
}

.bf-create__step-indicator--active .bf-create__step-label,
.bf-create__step-indicator--done .bf-create__step-label {
  color: $bf-text;
}

.bf-create__step-connector {
  flex: 1;
  min-width: 36px;
  max-width: 72px;
  height: 1px;
  margin: 0 14px;
  background: #374151;
}

.bf-create__step-connector--done {
  background: rgba(59, 130, 246, 0.55);
}

.bf-create__steps-divider {
  height: 0;
  margin: 0 0 20px;
  border: 0;
  border-top: 1px solid rgba(26, 58, 99, 0.85);
}

.bf-create__lead {
  margin: 0 0 8px;
  font-size: 1.05rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-create__lead--sm {
  font-size: 0.95rem;
}

.bf-create__sub {
  margin: 0 0 16px;
  font-size: 0.8rem;
  line-height: 1.5;
  color: $bf-text-muted;
}

.bf-create__intent-input :deep(textarea) {
  font-size: 0.9rem;
}

.bf-create__chips-label {
  margin: 16px 0 8px;
  font-size: 0.78rem;
  color: $bf-text-muted;
}

.bf-create__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}

.bf-create__chip {
  padding: 8px 14px;
  font-size: 0.85rem;
  color: $bf-text;
  cursor: pointer;
  background: $bf-panel-elevated;
  border: 1px solid $bf-border;
  border-radius: 8px;
  transition: border-color 0.15s;

  &:hover,
  &--active {
    border-color: $bf-border-strong;
  }

  &--active {
    background: rgba(59, 130, 246, 0.12);
  }
}

.bf-create__info-banner {
  padding: 12px 14px;
  margin-bottom: 12px;
  font-size: 0.78rem;
  line-height: 1.5;
  color: $bf-text-muted;
  background: rgba(37, 99, 235, 0.12);
  border: 1px solid rgba(59, 130, 246, 0.35);
  border-radius: 8px;
}

.bf-create__footnote {
  margin: 0;
  font-size: 0.72rem;
  color: $bf-text-muted;
}

.bf-create__split {
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 20px;
  align-items: start;
}

.bf-create__full {
  width: 100%;
}

.bf-create__region-warn {
  margin: 6px 0 0;
  font-size: 0.72rem;
  line-height: 1.4;
  color: #f59e0b;
}

.bf-create__focus-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.bf-create__focus-tile {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 10px 12px;
  font-size: 0.82rem;
  color: $bf-text-muted;
  cursor: pointer;
  border: 1px solid $bf-border;
  border-radius: 8px;

  &--on {
    color: $bf-text;
    border-color: $bf-border-strong;
  }
}

.bf-create__focus-check {
  accent-color: $bf-accent;
}

.bf-create__details {
  margin-top: 8px;
  border-top: 1px solid $bf-border;

  summary {
    padding: 10px 0;
    font-size: 0.82rem;
    color: $bf-text-muted;
    cursor: pointer;
  }
}

.bf-create__map-col :deep(.bf-scope-map) {
  height: 240px;
}

.bf-create__map-label {
  margin: 8px 0 2px;
  font-size: 0.85rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-create__map-hint,
.bf-create__map-offline {
  margin: 0;
  font-size: 0.72rem;
  line-height: 1.45;
  color: $bf-text-muted;
}

.bf-create__preview-crumb {
  margin: 0 0 12px;
  font-size: 0.88rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-create__preview-frame {
  padding: 12px;
  margin-bottom: 12px;
  background: $bf-panel;
  border: 1px solid $bf-border;
  border-radius: 10px;
}

.bf-create__preview-grid {
  display: grid;
  grid-template-columns: 120px 1fr 140px;
  gap: 10px;
  min-height: 260px;
}

.bf-create__preview-side,
.bf-create__preview-ai {
  padding: 8px;
  font-size: 0.72rem;
  background: $bf-panel-elevated;
  border-radius: 6px;
}

.bf-create__preview-tab {
  display: block;
  margin-bottom: 6px;
  color: $bf-text-muted;

  &--on {
    color: $bf-accent;
  }
}

.bf-create__preview-muted {
  margin: 8px 0 4px;
  color: $bf-text-muted;
}

.bf-create__preview-placeholder {
  margin: 12px 0 0;
  font-size: 0.68rem;
  color: $bf-text-muted;
}

.bf-create__preview-main {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bf-create__preview-stats {
  display: flex;
  gap: 12px;
  font-size: 0.72rem;
  color: $bf-text-muted;
}

.bf-create__preview-map {
  position: relative;
  flex: 1;
  min-height: 160px;
  overflow: hidden;
  border-radius: 6px;

  :deep(.bf-scope-map) {
    height: 160px;
  }
}

.bf-create__preview-map-overlay {
  position: absolute;
  right: 8px;
  bottom: 8px;
  padding: 2px 6px;
  font-size: 0.65rem;
  color: $bf-text-muted;
  background: rgba(17, 24, 39, 0.85);
  border-radius: 4px;
}

.bf-create__preview-tabs-bottom {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.bf-create__preview-pill {
  padding: 2px 8px;
  font-size: 0.68rem;
  color: $bf-text-muted;
  border: 1px solid $bf-border;
  border-radius: 4px;
}

.bf-create__preview-ai-title {
  margin: 0 0 8px;
  font-size: 0.78rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-create__preview-summary {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  padding: 12px 14px;
  background: $bf-panel-elevated;
  border: 1px solid $bf-border;
  border-radius: 8px;
}

.bf-create__summary-label {
  margin: 0 0 4px;
  font-size: 0.72rem;
  color: $bf-text-muted;
}

.bf-create__summary-value {
  margin: 0;
  font-size: 0.8rem;
  line-height: 1.45;
  color: $bf-text;
}

.bf-create__footer {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}

@media (max-width: 900px) {
  .bf-create__split,
  .bf-create__preview-grid,
  .bf-create__preview-summary {
    grid-template-columns: 1fr;
  }
}
</style>