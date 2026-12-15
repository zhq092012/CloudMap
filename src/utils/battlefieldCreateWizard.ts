/**
 * 新建战场三步向导：范围预设、关注项选项与意图 → 第二步表单 Mock 生成（后期接助手 API）。
 *
 * 关注区域数据源为后端 regions 表（GET /api/data/regions）。进入向导时通过 setRegions()
 * 注入；未注入（接口失败/未加载）时回退到内置 BATTLEFIELD_SCOPE_PRESETS，保证离线可用。
 */
import type { Region } from "@/api/regions";
import type { Battlefield, BattlefieldScopeBBox } from "@/types/battlefieldManagement";

/** 向导可选关注区域（含 WGS84 外接矩形） */
export interface BattlefieldScopePreset {
  /** 预设 id（regions 表中为 String(region.id)） */
  id: string;
  /** 下拉与地图标注文案（regions 表中为中文 label） */
  label: string;
  /** 矩形范围 */
  bbox: BattlefieldScopeBBox;
  /** 英文区域名（对应 facilities.region，用于态势页设施过滤） */
  regionName?: string;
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

/* ── regions 表数据源（由向导在进入时注入） ───────────────────────────── */

/** 当前可用的后端 regions；为空时回退内置预设。 */
let activeRegions: Region[] = [];

/** 用 regions 接口结果初始化向导区域；传入空数组会清空并回退内置预设。 */
export function setRegions(regions: Region[]): void {
  activeRegions = Array.isArray(regions) ? regions.filter((r) => r && r.id != null) : [];
}

/** 当前是否已有 regions 数据源。 */
export function hasRegions(): boolean {
  return activeRegions.length > 0;
}

/** Global 区域（英文 name === "Global"）；找不到时取第一个。 */
export function globalRegion(): Region | undefined {
  return activeRegions.find((r) => r.name === "Global") ?? activeRegions[0];
}

function clampLat(v: number): number {
  return Math.max(-90, Math.min(90, v));
}

function clampLon(v: number): number {
  return Math.max(-180, Math.min(180, v));
}

/**
 * 由区域中心点 + 默认缩放级别派生一个用于地图预览/战场 scope 的 WGS84 外接矩形。
 * regions 表本身不存 bbox；zoom 越小覆盖范围越大。
 */
export function regionToBBox(region: Region): BattlefieldScopeBBox {
  const zoom = Math.max(1, Math.min(9, region.defaultZoom ?? 4));
  // 每级缩放覆盖的半跨度（度）：zoom 2≈全球，zoom 4≈大区，zoom 5≈次区域。
  const latHalf = Math.max(3, 90 / Math.pow(2, zoom - 1));
  const lonHalf = Math.max(3, 120 / Math.pow(2, zoom - 1));
  const cLat = region.centerLat ?? 0;
  const cLon = region.centerLon ?? 0;
  return {
    south: clampLat(cLat - latHalf),
    west: clampLon(cLon - lonHalf),
    north: clampLat(cLat + latHalf),
    east: clampLon(cLon + lonHalf),
  };
}

/** region → 向导预设（id 用 String(region.id)，bbox 由中心点派生）。 */
export function regionToPreset(region: Region): BattlefieldScopePreset {
  return {
    id: String(region.id),
    label: region.label || region.name,
    bbox: regionToBBox(region),
    regionName: region.name,
  };
}

/** 区域匹配用的关键词别名（覆盖常见中文表述与英文 name/label）。 */
const REGION_ALIASES: Record<string, string[]> = {
  Global: ["全球", "全球态势", "全世界", "global", "worldwide", "world"],
  MENA: ["中东", "美伊", "美以", "伊朗", "以色列", "波斯湾", "海湾", "阿拉伯", "mena", "middle east"],
  Europe: ["欧洲", "俄乌", "乌克兰", "俄罗斯", "黑海", "顿巴斯", "europe"],
  "East Asia": ["东亚", "中国", "日本", "韩国", "朝鲜", "台海", "台湾", "东海", "east asia"],
  "Asia-Pacific": ["亚太", "东南亚", "南海", "西太平洋", "太平洋", "apac", "pacific"],
  "South Asia": ["南亚", "印度", "巴基斯坦", "孟加拉", "阿富汗", "south asia"],
  "Central Asia": ["中亚", "哈萨克", "乌兹别克", "central asia"],
  "Sub-Saharan Africa": ["撒哈拉以南", "非洲", "sahel", "萨赫勒", "africa"],
  "North Africa": ["北非", "利比亚", "突尼斯", "阿尔及利亚", "摩洛哥", "north africa"],
  Americas: ["美洲", "北美", "美国", "加拿大", "墨西哥", "americas"],
  "Latin America": ["拉美", "拉丁美洲", "巴西", "latin america"],
};

/**
 * 根据描述文本匹配最相关的 region。
 * 匹配不到返回 undefined，由调用方回退到 Global。
 */
export function matchRegionFromIntent(intent: string): Region | undefined {
  if (!activeRegions.length || !intent) return undefined;
  const lower = intent.toLowerCase();
  // 先按别名表匹配（长词优先，避免"非洲"抢在"北非"之前）。
  const aliasHits: { region: Region; len: number }[] = [];
  for (const region of activeRegions) {
    const aliases = REGION_ALIASES[region.name] ?? [];
    for (const alias of aliases) {
      if (lower.includes(alias.toLowerCase())) {
        aliasHits.push({ region, len: alias.length });
      }
    }
  }
  if (aliasHits.length > 0) {
    aliasHits.sort((a, b) => b.len - a.len);
    return aliasHits[0].region;
  }
  // 再按中文 label / 英文 name / shortLabel 直接包含匹配。
  for (const region of activeRegions) {
    const candidates = [region.label, region.name, region.shortLabel].filter(Boolean) as string[];
    if (candidates.some((c) => c && lower.includes(c.toLowerCase()))) {
      return region;
    }
  }
  return undefined;
}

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
 * 优先从 regions 数据源解析（id 为 String(region.id)），回退内置预设。
 * @throws 未知 id 时抛出
 */
export function getScopePresetById(id: string): BattlefieldScopePreset {
  const regionHit = activeRegions.find((r) => String(r.id) === id);
  if (regionHit) return regionToPreset(regionHit);
  const hit = BATTLEFIELD_SCOPE_PRESETS.find((p) => p.id === id);
  if (hit) return hit;
  throw new Error(`getScopePresetById: 未知 scopePresetId=${id}`);
}

/* ── 战场 → facilities.region 推导（供存量/内置战场兜底） ─────────────── */

/** 内置预设 id → English region name（对应 facilities.region / regions.name）。 */
const BUILTIN_PRESET_REGION: Record<string, string> = {
  "middle-east": "MENA",
  "ru-ua": "Europe",
  apac: "Asia-Pacific",
};

/** regions 表中心点常量（用于按 bbox 中心就近匹配 English region name）。 */
const REGION_CENTERS: ReadonlyArray<{ name: string; lat: number; lon: number }> = [
  { name: "Global", lat: 20, lon: 0 },
  { name: "MENA", lat: 26, lon: 42 },
  { name: "Europe", lat: 54, lon: 15 },
  { name: "East Asia", lat: 35, lon: 115 },
  { name: "Asia-Pacific", lat: 5, lon: 120 },
  { name: "South Asia", lat: 25, lon: 78 },
  { name: "Central Asia", lat: 44, lon: 63 },
  { name: "Sub-Saharan Africa", lat: 5, lon: 20 },
  { name: "North Africa", lat: 28, lon: 10 },
  { name: "Americas", lat: 40, lon: -100 },
  { name: "Latin America", lat: -15, lon: -60 },
];

/**
 * 由战场聚合根推导用于设施过滤的英文 region name（Global / 空表示展示全部）。
 *
 * <p>内置战场与重启前的存量战场 scope 里往往只有 templatePresetId / bbox，没有 regionName。
 * 本函数按「显式 regionName → templatePresetId 映射 → bbox 中心就近匹配」顺序兜底，
 * 保证态势页按战场关注区过滤设施不会因为字段缺失而退化为展示全部。
 *
 * <p>优先使用调用方注入的 regions（英文 name 与后端一致）：若注入数据的 name 与常量表不同，
 * 以注入数据为准。返回 "" 表示不过滤（Global 或无法判定）。
 */
export function resolveBattlefieldRegionName(
  bf: Battlefield | null | undefined,
  regions?: Region[],
): string {
  const scope = bf?.scope;
  if (!scope) return "";

  // 1) 显式英文 regionName（新建战场写入）
  const explicit = typeof scope.regionName === "string" ? scope.regionName.trim() : "";
  if (explicit && explicit !== "Global") {
    // 若注入 regions 且能按英文 name 命中，以接口数据为准
    const pool = regions && regions.length > 0 ? regions : activeRegions;
    if (pool.length > 0 && !pool.some((r) => r.name === explicit)) {
      const byLabel = pool.find((r) => r.label === explicit);
      if (byLabel) return byLabel.name === "Global" ? "" : byLabel.name;
    }
    return explicit;
  }
  if (explicit === "Global") return "";

  // 2) templatePresetId：内置预设映射，或 regions 数字 id
  const presetId = typeof scope.templatePresetId === "string" ? scope.templatePresetId.trim() : "";
  if (presetId) {
    const pool = regions && regions.length > 0 ? regions : activeRegions;
    const regionHit = pool.find((r) => String(r.id) === presetId);
    if (regionHit) return regionHit.name === "Global" ? "" : regionHit.name;
    const builtin = BUILTIN_PRESET_REGION[presetId];
    if (builtin) return builtin;
  }

  // 3) bbox 中心就近匹配 regions 中心
  const bbox = scope.bbox;
  if (bbox) {
    const centerLat = (Number(bbox.south) + Number(bbox.north)) / 2;
    const centerLon = (Number(bbox.west) + Number(bbox.east)) / 2;
    if (Number.isFinite(centerLat) && Number.isFinite(centerLon)) {
      const pool = regions && regions.length > 0 ? regions : activeRegions;
      const centers = pool.length > 0
        ? pool.map((r) => ({ name: r.name, lat: r.centerLat, lon: r.centerLon }))
        : REGION_CENTERS;
      let best: { name: string; dist: number } | undefined;
      for (const c of centers) {
        const dLat = c.lat - centerLat;
        const dLon = c.lon - centerLon;
        const dist = dLat * dLat + dLon * dLon;
        if (!best || dist < best.dist) best = { name: c.name, dist };
      }
      if (best && best.name !== "Global") return best.name;
    }
  }
  return "";
}

function parseObservationHours(intent: string): number | null {
  const m = intent.match(/近?\s*(\d{1,3})\s*小时/u);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function detectScopePresetId(intent: string, quickStartId?: string | null): string {
  // 有 regions 数据源时，按描述匹配区域；匹配不到用 Global。
  if (hasRegions()) {
    const matched = matchRegionFromIntent(intent);
    const chosen = matched ?? globalRegion();
    if (chosen) return String(chosen.id);
  }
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
  const base = preset.label.replace(/关注区|战场$/gu, "") || "全球";
  return `${base}战场 · 新工作空间`;
}

function defaultThemeName(scopePresetId: string, intent: string): string {
  const preset = getScopePresetById(scopePresetId);
  if (hasRegions()) {
    // regions 模式：以区域中文 label 加态势后缀，描述中带"冲突"时改为冲突跟踪。
    const base = preset.label.replace(/关注区|战场$/gu, "") || "全球";
    if (intent.includes("冲突") || intent.includes("作战")) return `${base}冲突态势`;
    return `${base}长期态势`;
  }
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
 * 优先在 regions 数据源中按中心点距离匹配；无 regions 时回退内置预设的外接矩形重叠度。
 */
export function inferScopePresetIdFromBBox(bbox: BattlefieldScopeBBox): string {
  if (hasRegions()) {
    const cLat = (bbox.south + bbox.north) / 2;
    const cLon = (bbox.west + bbox.east) / 2;
    let bestId = String(globalRegion()?.id ?? activeRegions[0].id);
    let bestDist = Number.POSITIVE_INFINITY;
    for (const region of activeRegions) {
      const dLat = cLat - (region.centerLat ?? 0);
      const dLon = cLon - (region.centerLon ?? 0);
      const dist = dLat * dLat + dLon * dLon;
      if (dist < bestDist) {
        bestDist = dist;
        bestId = String(region.id);
      }
    }
    return bestId;
  }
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