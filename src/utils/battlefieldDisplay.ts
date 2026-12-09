/**
 * 战场管理展示文案（由 store 数值字段派生，后期若接 API 可集中到 adapter）。
 */
import type {
  LongTermThemeKind,
  LongTermThemePhase,
  LongTermThemeStatus,
  OperationalAssistanceMode,
  OperationalStrategy,
} from "@/types/battlefieldManagement";

/** 长期主题类型展示文案 */
export const LONG_TERM_THEME_KIND_LABELS: Record<LongTermThemeKind, string> = {
  long_situational_topic: "长期态势专题",
};

/** 长期主题阶段展示文案 */
export const LONG_TERM_THEME_PHASE_LABELS: Record<LongTermThemePhase, string> = {
  data_pending: "数据待接入",
  active_tracking: "持续跟踪中",
  draft: "草稿",
};

/** 辅助方式下拉展示文案 */
export const OPERATIONAL_ASSISTANCE_LABELS: Record<OperationalAssistanceMode, string> = {
  analysis_human_confirm: "分析辅助，异常由人确认",
};

/**
 * 将运行策略格式化为顶栏巡检摘要（如「近24小时 • 每60分钟」）。
 */
export function formatPatrolConfigLabel(strategy: OperationalStrategy): string {
  return `近${strategy.observationWindowHours}小时 • 每${strategy.updateIntervalMinutes}分钟`;
}

/**
 * 将辅助方式枚举转为界面展示字符串。
 */
export function formatAssistanceMode(mode: OperationalAssistanceMode): string {
  return OPERATIONAL_ASSISTANCE_LABELS[mode];
}

/**
 * 将主题与战场运行策略格式化为摘要中的「运行策略」一行。
 */
export function formatThemeStrategySummary(
  observationWindowHours: number,
  battlefieldStrategy: OperationalStrategy,
): string {
  return `近 ${observationWindowHours} 小时 · 每 ${battlefieldStrategy.updateIntervalMinutes} 分钟`;
}

/**
 * 主题表「参与方」列：空则展示待补充。
 */
export function formatThemeParticipants(participants: string): string {
  const p = participants.trim();
  return p || "待补充";
}

/**
 * 主题表「状态」角标文案（归档优先于初始状态）。
 */
export function formatThemeStatusBadge(
  status: LongTermThemeStatus,
  initialStatusLabel: string,
): string {
  if (status === "archived") return "已归档";
  const label = initialStatusLabel.trim();
  return label || "草稿";
}

/**
 * 主题表「资料状态」列：阶段为数据待接入时固定文案，否则沿用战场资料状态。
 */
export function formatThemeDataStatusLabel(
  phase: LongTermThemePhase,
  battlefieldDataStatusLabel: string,
): string {
  if (phase === "data_pending") return "资料待接入";
  const bf = battlefieldDataStatusLabel.trim();
  if (bf === "已接入") return "资料已接入";
  if (bf === "部分接入") return "资料部分接入";
  if (bf === "待接入") return "资料待接入";
  return bf ? `资料${bf}` : "资料待接入";
}