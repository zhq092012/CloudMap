/**
 * 新建战场三步向导：范围预设、关注项选项与意图 → 第二步表单 Mock 生成（后期接助手 API）。
 */
import type { Battlefield, BattlefieldScopeBBox } from "@/types/battlefieldManagement";

/** 向导可选关注区域（含 WGS84 外接矩形） */
export interface BattlefieldScopePreset {
  /** 预设 id */
  id: string;
  /** 下拉与地图标注文案 */
  label: string;
  /** 矩形范围 */
  bbox: BattlefieldScopeBBox;
}

/** 第一步快捷方向 */
export interface BattlefieldCreateQuickStart {
  /** 预设 id */
  id: string;
  /** 芯片展示文案 */
  label: string;
  /** 填入意图框的示例描述 */
  intentTemplate: string;
  /** 关联关注区域预设 */
  scopePresetId: string;
}

/** 第二步「重点关注」可选项 */
export interface BattlefieldCreateFocusOption {
  /** 选项 id（写入 focusContent.keywords） */
  id: string;
  /** 展示文案 */
  label: string;
  /** 助手生成时默认是否勾选 */
  defaultSelected: boolean;
}

/** 向导第二步表单草稿（由第一步意图生成后可再编辑） */
export interface BattlefieldCreateStep2Draft {
  /** 战场名称 */
  battlefieldName: string;
  /** 长期主题事件名称 */
  themeName: string;
  /** 关注区域预设 id */
  scopePresetId: string;
  /** 查看最近多少小时 */
  observationWindowHours: number;
  /** 希望了解的问题 / 意图说明 */
  intentDescription: string;
  /** 已选重点关注 id 列表 */
  selectedFocusIds: string[];
  /** 补充检索词（展开区，逗号或换行） */
  supplementalKeywords: string;
  /** 负责人 */
  owner: string;
}

export const BATTLEFIELD_SCOPE_PRESETS: BattlefieldScopePreset[] = [
  {
    id: "middle-east",
    label: "中东关注区",
    bbox: { south: 12, west: 24, north: 42, east: 65 },
  },
  {
    id: "ru-ua",
    label: "俄乌关注区",
    bbox: { south: 44, west: 22, north: 56, east: 40 },
  },
  {
    id: "apac",
    label: "亚太关注区",
    bbox: { south: -10, west: 95, north: 45, east: 145 },
  },
];

export const BATTLEFIELD_CREATE_QUICK_STARTS: BattlefieldCreateQuickStart[] = [
  {
    id: "middle-east",
    label: "中东主要冲突",
    intentTemplate:
      "建立中东战场，持续跟踪美伊以作战冲突，关注态势变化，查看近24小时的信息",
    scopePresetId: "middle-east",
  },
  {
    id: "ru-ua",
    label: "俄乌冲突",
    intentTemplate:
      "持续关注俄乌冲突，重点看黑海通航与港口变化，查看近48小时的信息",
    scopePresetId: "ru-ua",
  },
  {
    id: "apac",
    label: "亚太长期态势",
    intentTemplate: "持续关注亚太海上安全与演习常态化态势，查看近48小时的信息",
    scopePresetId: "apac",
  },
];

export const BATTLEFIELD_CREATE_FOCUS_OPTIONS: BattlefieldCreateFocusOption[] = [
  { id: "situation-change", label: "态势变化", defaultSelected: true },
  { id: "abnormal-signs", label: "异常征候", defaultSelected: true },
  { id: "intel-summary", label: "情报汇总", defaultSelected: true },
  { id: "facility-equipment", label: "设施与装备动态", defaultSelected: false },
  { id: "navigation-port", label: "通航与港口动态", defaultSelected: false },
];

const DEFAULT_FOCUS_IDS = BATTLEFIELD_CREATE_FOCUS_OPTIONS.filter((o) => o.defaultSelected).map(
  (o) => o.id,
);

/**
 * 根据预设 id 解析关注区域。
 * @throws 未知 id 时抛出
 */
export function getScopePresetById(id: string): BattlefieldScopePreset {
  const hit = BATTLEFIELD_SCOPE_PRESETS.find((p) => p.id === id);
  if (!hit) {
    throw new Error(`getScopePresetById: 未知 scopePresetId=${id}`);
  }
  return hit;
}

function parseObservationHours(intent: string): number | null {
  const m = intent.match(/近?\s*(\d{1,3})\s*小时/u);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function detectScopePresetId(intent: string, quickStartId?: string | null): string {
  if (quickStartId) {
    const qs = BATTLEFIELD_CREATE_QUICK_STARTS.find((q) => q.id === quickStartId);
    if (qs) return qs.scopePresetId;
  }
  const lower = intent.toLowerCase();
  if (intent.includes("中东") || lower.includes("美伊")) return "middle-east";
  if (intent.includes("俄乌") || intent.includes("黑海")) return "ru-ua";
  if (intent.includes("亚太") || intent.includes("台海") || intent.includes("南海")) {
    return "apac";
  }
  return "middle-east";
}

function defaultBattlefieldName(scopePresetId: string): string {
  const preset = getScopePresetById(scopePresetId);
  const base = preset.label.replace("关注区", "战场");
  return `${base} · 新工作空间`;
}

function defaultThemeName(scopePresetId: string, intent: string): string {
  if (scopePresetId === "middle-east") return "美伊以作战冲突";
  if (scopePresetId === "ru-ua") return "俄乌冲突态势";
  if (scopePresetId === "apac") return "亚太海上安全态势";
  if (intent.includes("冲突")) return "作战冲突跟踪";
  return "长期态势专题";
}

/**
 * 第一步意图 → 第二步表单 Mock 生成。
 */
export function buildStep2DraftFromIntent(
  intent: string,
  quickStartId?: string | null,
): BattlefieldCreateStep2Draft {
  const trimmed = intent.trim();
  const scopePresetId = detectScopePresetId(trimmed, quickStartId);
  const hours = parseObservationHours(trimmed) ?? 24;
  return {
    battlefieldName: defaultBattlefieldName(scopePresetId),
    themeName: defaultThemeName(scopePresetId, trimmed),
    scopePresetId,
    observationWindowHours: hours,
    intentDescription: trimmed,
    selectedFocusIds: [...DEFAULT_FOCUS_IDS],
    supplementalKeywords: "",
    owner: "区域管理员",
  };
}

/**
 * 将第二步草稿中的重点关注 id 转为展示用词列表（写入 focusContent / 主题）。
 */
export function focusIdsToLabels(ids: string[]): string[] {
  const map = new Map(BATTLEFIELD_CREATE_FOCUS_OPTIONS.map((o) => [o.id, o.label]));
  return ids.map((id) => map.get(id)).filter((l): l is string => Boolean(l));
}

/**
 * 解析补充检索词输入为关键词数组。
 */
export function parseSupplementalKeywords(text: string): string[] {
  return text
    .split(/[,，\r\n]+/u)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * 根据战场 bbox 匹配最接近的关注区域预设 id。
 */
export function inferScopePresetIdFromBBox(bbox: BattlefieldScopeBBox): string {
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
  return bestId;
}

/** 将关注词匹配为向导重点关注勾选项 id */
export function matchFocusIdsFromKeywords(keywords: string[]): string[] {
  const labelToId = new Map(BATTLEFIELD_CREATE_FOCUS_OPTIONS.map((o) => [o.label, o.id]));
  const ids = keywords
    .map((k) => labelToId.get(k))
    .filter((id): id is string => Boolean(id));
  return ids.length > 0 ? ids : [...DEFAULT_FOCUS_IDS];
}

/**
 * 编辑战场：从聚合根回显为向导第二步草稿。
 */
export function buildStep2DraftFromBattlefield(bf: Battlefield): BattlefieldCreateStep2Draft {
  const primaryTheme = bf.themes.find((t) => t.status === "active") ?? bf.themes[0];
  return {
    battlefieldName: bf.name,
    themeName: primaryTheme?.name ?? "长期态势专题",
    scopePresetId: inferScopePresetIdFromBBox(bf.scope.bbox),
    observationWindowHours: bf.operationalStrategy.observationWindowHours,
    intentDescription: bf.overviewDescription || primaryTheme?.purpose || "",
    selectedFocusIds: matchFocusIdsFromKeywords(bf.focusContent.keywords),
    supplementalKeywords: primaryTheme?.relatedKeywords.join("，") ?? "",
    owner: bf.owner,
  };
}