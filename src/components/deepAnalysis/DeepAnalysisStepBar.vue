<template>
  <!-- 左侧工作区顶部：8 步条 + 主操作（先「执行本步骤」，再「确认并继续」） -->
  <header class="da-step-bar">
    <div class="da-step-rail custom-scrollbar">
      <button
        v-for="step in stepsApi.steps"
        :key="step.key"
        type="button"
        class="da-step-pill"
        :class="pillStateClass(step.index)"
        @click="stepsApi.goToStep(step.index)"
      >
        <span class="da-step-num">{{ step.index + 1 }}</span>
        <span class="da-step-copy">
          <span class="da-step-title">{{ step.title }}</span>
          <span v-if="stepStatusLabel(step.index)" class="da-step-status">
            {{ stepStatusLabel(step.index) }}
          </span>
        </span>
      </button>
    </div>

    <div class="da-step-actions">
      <span class="da-step-progress">
        {{ currentStepIndex + 1 }}/{{ stepsApi.totalSteps }}
      </span>
      <button
        type="button"
        class="da-btn da-btn--primary da-btn--sm"
        :disabled="primaryBusy"
        @click="onPrimaryAction"
      >
        {{ primaryLabel }}
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, inject } from "vue";
import { deepAnalysisUiStepsKey } from "@/components/deepAnalysis/deepAnalysisUiStepsKey";
import type { DeepAnalysisStepVisualStatus } from "@/composables/deepAnalysis/useDeepAnalysisUiSteps";

const stepsApi = inject(deepAnalysisUiStepsKey);
if (!stepsApi) {
  throw new Error("DeepAnalysisStepBar 必须在 DeepAnalysisWorkspace 内使用");
}

const currentStepIndex = computed(() => stepsApi.currentStepIndex.value);
const isLastStep = computed(() => stepsApi.isLastStep.value);

/**
 * 计算主按钮是否处于加载中（执行或确认）。
 * 返回 boolean。任一帮异步流程进行时为 true。
 * 作用：禁用重复点击。
 */
const primaryBusy = computed(
  () => stepsApi.executing.value || stepsApi.confirming.value,
);

/**
 * 计算顶栏主按钮文案。
 * 返回 string。execute 阶段为「执行本步骤」；confirm 阶段为「确认并继续」或最后一步「完成」。
 * 作用：两步操作循环展示。
 */
const primaryLabel = computed(() => {
  if (stepsApi.executing.value || stepsApi.confirming.value) {
    return "处理中…";
  }
  if (stepsApi.stepActionPhase.value === "execute") {
    return "执行本步骤";
  }
  if (isLastStep.value) {
    return "完成";
  }
  return "确认并继续";
});

/**
 * 计算步骤 pill 的展示态。
 * @param index - 步骤序号 0~7
 */
const visualStatus = (index: number): DeepAnalysisStepVisualStatus =>
  stepsApi.getStepVisualStatus(index);

/**
 * 计算 pill 的 CSS 修饰类：当前步蓝边、待确认黄、已完成绿。
 * @param index - 步骤序号
 */
const pillStateClass = (index: number) => {
  const status = visualStatus(index);
  const isCurrent = index === currentStepIndex.value;
  return {
    "is-current": isCurrent,
    "is-active": isCurrent && status === "idle",
    "is-pending": status === "pending_confirm",
    "is-completed": status === "completed",
  };
};

/**
 * 待确认 / 已完成 时展示的状态行文案。
 * @param index - 步骤序号
 */
const stepStatusLabel = (index: number): string | undefined => {
  const status = visualStatus(index);
  if (status === "pending_confirm") return "待确认";
  if (status === "completed") return "已完成";
  return undefined;
};

/** 根据当前阶段调用执行前置或确认提交 */
const onPrimaryAction = () => {
  if (stepsApi.stepActionPhase.value === "execute") {
    void stepsApi.executeCurrentStep();
    return;
  }
  void stepsApi.confirmAndContinue();
};
</script>

<style scoped lang="scss">
.da-step-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 58px;
  padding: 8px 12px;
  flex-shrink: 0;
  background: var(--bg-sunken);
  border-bottom: 1px solid var(--border);
}

.da-step-rail {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 2px;
}

.da-step-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  min-height: 32px;
  padding: 6px 10px;
  font-size: 12px;
  color: var(--text-muted);
  background: var(--bg-panel);
  border: 1px solid var(--border);
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;

  &:hover {
    border-color: var(--border-strong);
    color: var(--text);
  }

  &.is-current.is-active {
    color: var(--accent-text);
    background: rgba(59, 130, 246, 0.14);
    border-color: rgba(59, 130, 246, 0.55);
    box-shadow: 0 0 0 1px rgba(59, 130, 246, 0.15);
  }

  &.is-pending {
    color: #fde68a;
    background: rgba(245, 158, 11, 0.1);
    border-color: rgba(245, 158, 11, 0.55);
    box-shadow: 0 0 0 1px rgba(245, 158, 11, 0.12);
  }

  &.is-completed {
    color: #6ee7b7;
    background: rgba(16, 185, 129, 0.1);
    border-color: rgba(16, 185, 129, 0.45);
  }
}

.da-step-num {
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  font-size: 10px;
  font-weight: 700;
  border-radius: 50%;
  background: rgba(148, 163, 184, 0.15);
  color: inherit;
}

.is-active .da-step-num {
  background: rgba(59, 130, 246, 0.55);
  color: #eff6ff;
}

.is-pending .da-step-num {
  background: #f59e0b;
  color: #1f1403;
}

.is-completed .da-step-num {
  background: #10b981;
  color: #042f23;
}

.da-step-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1px;
  min-width: 0;
}

.da-step-title {
  font-weight: 600;
  white-space: nowrap;
  line-height: 1.25;
}

.da-step-status {
  font-size: 10px;
  font-weight: 600;
  line-height: 1.2;
  opacity: 0.95;
}

.is-pending .da-step-status {
  color: #fbbf24;
}

.is-completed .da-step-status {
  color: #34d399;
}

.da-step-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.da-step-progress {
  font-size: 12px;
  font-family: ui-monospace, monospace;
  color: var(--text-faint);
}

.custom-scrollbar::-webkit-scrollbar {
  height: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: var(--border);
  border-radius: 2px;
}
</style>