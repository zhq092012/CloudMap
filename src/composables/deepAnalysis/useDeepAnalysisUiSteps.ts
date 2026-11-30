import { computed, ref, watch } from "vue";
import {
  DEEP_ANALYSIS_UI_STEPS,
  type DeepAnalysisStepPanelKind,
  type DeepAnalysisUiStep,
} from "@/constants/deepAnalysisUiSteps";
import { useAnalysisStore } from "@/store/modules/analysisStore";
import {
  runDeepAnalysisStepConfirm,
  runDeepAnalysisStepExecute,
} from "@/composables/deepAnalysis/deepAnalysisStepHandlers";

/** 顶栏主按钮所处阶段：先执行本步前置，再确认提交 */
export type DeepAnalysisStepActionPhase = "execute" | "confirm";

/** 顶栏步骤 pill 展示态：未执行 / 待确认（黄）/ 已完成（绿） */
export type DeepAnalysisStepVisualStatus = "idle" | "pending_confirm" | "completed";

function panelKindToAnalysisType(
  kind: DeepAnalysisStepPanelKind,
): "default" | "attack" | "defense" | "evaluation" {
  switch (kind) {
    case "intent":
      return "default";
    case "attack":
      return "attack";
    case "defense":
      return "defense";
    case "evaluation":
      return "evaluation";
  }
}

/**
 * 深度分析页顶栏 8 步 UI 状态：当前步、执行/确认两阶段主按钮、与 store.analysisType 同步。
 */
export function useDeepAnalysisUiSteps() {
  const analysisStore = useAnalysisStore();
  const currentStepIndex = ref(0);
  const confirming = ref(false);
  const executing = ref(false);
  /** 当前步主操作阶段，换步时重置为 execute */
  const stepActionPhase = ref<DeepAnalysisStepActionPhase>("execute");
  /** 各步 pill 颜色态，与执行/确认操作同步 */
  const stepVisualStatuses = ref<DeepAnalysisStepVisualStatus[]>(
    DEEP_ANALYSIS_UI_STEPS.map(() => "idle"),
  );

  const steps = DEEP_ANALYSIS_UI_STEPS;
  const totalSteps = steps.length;

  /**
   * 计算当前步骤配置。
   * 返回 DeepAnalysisUiStep。作用：顶栏高亮与右栏分析面板选型。
   */
  const currentStep = computed(
    (): DeepAnalysisUiStep => steps[currentStepIndex.value] ?? steps[0],
  );

  /**
   * 计算是否为最后一步。
   * 返回 boolean。最后一步按钮文案为「完成」。
   */
  const isLastStep = computed(() => currentStepIndex.value >= totalSteps - 1);

  /**
   * 将当前 UI 步的 panelKind 同步到 analysisStore.analysisType，
   * 使既有四类右栏面板无需立刻拆分。
   */
  const syncAnalysisTypeFromUiStep = () => {
    analysisStore.analysisType = panelKindToAnalysisType(currentStep.value.panelKind);
  };

  /**
   * 读取指定步骤的 pill 展示态。
   * @param index - 0~7
   */
  const getStepVisualStatus = (index: number): DeepAnalysisStepVisualStatus =>
    stepVisualStatuses.value[index] ?? "idle";

  /**
   * 监听当前步骤序号。
   * 回调不返回清理函数。
   * 作用：切换步骤后按该步展示态恢复主按钮阶段（待确认步保持 confirm，其余为 execute）。
   */
  watch(currentStepIndex, (index) => {
    const visual = getStepVisualStatus(index);
    stepActionPhase.value = visual === "pending_confirm" ? "confirm" : "execute";
  });

  /**
   * 用户点击「执行本步骤」：跑当前步前置钩子，成功后进入「确认并继续」阶段。
   */
  const executeCurrentStep = async () => {
    if (executing.value || confirming.value) return;
    if (stepActionPhase.value !== "execute") return;
    executing.value = true;
    const idx = currentStepIndex.value;
    const prevVisual = getStepVisualStatus(idx);
    stepVisualStatuses.value[idx] = "pending_confirm";
    try {
      await runDeepAnalysisStepExecute(currentStep.value, idx);
      stepActionPhase.value = "confirm";
    } catch (error) {
      stepVisualStatuses.value[idx] = prevVisual;
      throw error;
    } finally {
      executing.value = false;
    }
  };

  /**
   * 用户点击「确认并继续」/「完成」：提交当前步后进入下一步（最后一步不递增序号）。
   */
  const confirmAndContinue = async () => {
    if (confirming.value || executing.value) return;
    if (stepActionPhase.value !== "confirm") return;
    confirming.value = true;
    try {
      const idx = currentStepIndex.value;
      await runDeepAnalysisStepConfirm(currentStep.value, idx);
      stepVisualStatuses.value[idx] = "completed";
      if (!isLastStep.value) {
        currentStepIndex.value += 1;
        syncAnalysisTypeFromUiStep();
      } else {
        stepActionPhase.value = "execute";
      }
    } finally {
      confirming.value = false;
    }
  };

  /**
   * 允许用户点击顶栏切换查看某步（仅 UI，不自动跑后端阶段）。
   * @param index - 0~7
   */
  const goToStep = (index: number) => {
    if (index < 0 || index >= totalSteps) return;
    currentStepIndex.value = index;
    syncAnalysisTypeFromUiStep();
  };

  return {
    steps,
    totalSteps,
    currentStepIndex,
    currentStep,
    isLastStep,
    confirming,
    executing,
    stepActionPhase,
    stepVisualStatuses,
    getStepVisualStatus,
    executeCurrentStep,
    confirmAndContinue,
    goToStep,
    syncAnalysisTypeFromUiStep,
  };
}

export type DeepAnalysisUiStepsApi = ReturnType<typeof useDeepAnalysisUiSteps>;