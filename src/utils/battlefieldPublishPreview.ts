/**
 * 战场配置发布预览文案（配置发布预览弹窗）。
 */
import type { Battlefield, BattlefieldScopeBBox } from "@/types/battlefieldManagement";
import { BATTLEFIELD_SCOPE_PRESETS } from "@/utils/battlefieldCreateWizard";

/** 发布预览弹窗展示模型 */
export interface BattlefieldPublishPreviewModel {
  /** 战场名称 */
  battlefieldName: string;
  /** 适用主题（顿号/逗号连接） */
  applicableThemes: string;
  /** 关注范围一行说明 */
  scopeLine: string;
  /** 关注词 */
  keywordsLine: string;
  /** 观察窗口展示 */
  observationWindowLine: string;
  /** 当前配置版本 */
  versionFrom: string;
  /** 发布后版本 */
  versionTo: string;
}

/**
 * 将版本号标签递增 1（如 v3 → v4）。
 */
export function bumpBattlefieldVersionLabel(current: string): string {
  const m = /^v(\d+)$/iu.exec(current.trim());
  if (!m) return "v2";
  return `v${Number(m[1]) + 1}`;
}

function inferScopePresetLabel(bbox: BattlefieldScopeBBox): string {
  let bestId = BATTLEFIELD_SCOPE_PRESETS[0].id;
  let bestScore = -1;
  for (const preset of BATTLEFIELD_SCOPE_PRESETS) {
    const b = preset.bbox;
    const overlap =
      Math.max(0, Math.min(bbox.north, b.north) - Math.max(bbox.south, b.south)) *
      Math.max(0, Math.min(bbox.east, b.east) - Math.max(bbox.west, b.west));
    if (overlap > bestScore) {
      bestScore = overlap;
      bestId = preset.id;
    }
  }
  return BATTLEFIELD_SCOPE_PRESETS.find((p) => p.id === bestId)?.label ?? "战场关注区";
}

/**
 * 由当前战场聚合根生成发布预览摘要。
 */
export function buildBattlefieldPublishPreview(bf: Battlefield): BattlefieldPublishPreviewModel {
  const activeThemes = bf.themes.filter((t) => t.status === "active");
  const themeNames = (activeThemes.length > 0 ? activeThemes : bf.themes).map((t) => t.name);
  const scopeLabel =
    activeThemes[0]?.scopeDisplayLabel ?? inferScopePresetLabel(bf.scope.bbox);
  const keywords = bf.focusContent.keywords;
  return {
    battlefieldName: bf.name,
    applicableThemes: themeNames.length > 0 ? themeNames.join("、") : "（暂无长期主题）",
    scopeLine: `${scopeLabel} · 范围草案，非官方战区边界`,
    keywordsLine: keywords.length > 0 ? keywords.join("、") : "（未配置）",
    observationWindowLine: `近${bf.operationalStrategy.observationWindowHours}小时`,
    versionFrom: bf.versionLabel,
    versionTo: bumpBattlefieldVersionLabel(bf.versionLabel),
  };
}