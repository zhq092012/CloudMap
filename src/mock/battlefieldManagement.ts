/**
 * 战场管理 Mock 数据。
 * 后期替换为 API：GET/POST/PATCH /api/v1/battlefields（路径待后端确认）。
 */
import {
  DEFAULT_ANALYSIS_ONTOLOGY_ROWS,
  DEFAULT_ANALYSIS_WORKFLOW_NODES,
} from "@/mock/battlefieldAnalysisConfig";
import type {
  Battlefield,
  LongTermTheme,
  OperationalStrategy,
} from "@/types/battlefieldManagement";

/** Mock 主题扩展字段默认值（列表行未展示字段） */
function themeExtras(
  partial: Partial<
    Pick<
      LongTermTheme,
      | "purpose"
      | "keyFocus"
      | "relatedKeywords"
      | "themeKind"
      | "phase"
      | "observationWindowHours"
      | "scopeDisplayLabel"
      | "initialStatusLabel"
    >
  > = {},
): Pick<
  LongTermTheme,
  | "purpose"
  | "keyFocus"
  | "relatedKeywords"
  | "themeKind"
  | "phase"
  | "observationWindowHours"
  | "scopeDisplayLabel"
  | "initialStatusLabel"
> {
  return {
    purpose: partial.purpose ?? "",
    keyFocus: partial.keyFocus ?? [],
    relatedKeywords: partial.relatedKeywords ?? [],
    themeKind: partial.themeKind ?? "long_situational_topic",
    phase: partial.phase ?? "data_pending",
    observationWindowHours: partial.observationWindowHours ?? 24,
    scopeDisplayLabel: partial.scopeDisplayLabel ?? "战场关注区",
    initialStatusLabel: partial.initialStatusLabel ?? "草稿",
  };
}

const DEFAULT_OPERATIONAL_STRATEGY: OperationalStrategy = {
  observationWindowHours: 24,
  updateIntervalMinutes: 60,
  assistanceMode: "analysis_human_confirm",
};

const DEFAULT_ANALYSIS_CONFIG: Battlefield["analysisDataConfig"] = {
  capabilities: [
    { id: "cap-1", name: "异常征候检测", enabled: true },
    { id: "cap-2", name: "威胁评估", enabled: true },
    { id: "cap-3", name: "开源情报聚合", enabled: false },
    { id: "cap-4", name: "设施态势关联", enabled: true },
  ],
  dataSources: [
    { id: "ds-1", name: "卫星遥感", active: true },
    { id: "ds-2", name: "雷达航迹", active: false },
    { id: "ds-3", name: "开源情报 feed", active: true },
  ],
  workflowNodes: DEFAULT_ANALYSIS_WORKFLOW_NODES.map((n) => ({ ...n })),
  ontologyRows: DEFAULT_ANALYSIS_ONTOLOGY_ROWS.map((r) => ({ ...r })),
  versionRecords: [
    {
      version: "v2",
      description: "调整关注内容与巡检频率",
      operator: "区域管理员",
      operatedAt: "2025-11-20 14:30",
    },
    {
      version: "v1",
      description: "初始战场配置",
      operator: "系统",
      operatedAt: "2025-10-01 09:00",
    },
  ],
};

/** 初始战场列表（深拷贝导出，避免 store 直接 mutate 源） */
export function createInitialBattlefieldsMock(): Battlefield[] {
  return [
    {
      id: "bf-middle-east",
      name: "中东战场",
      overviewDescription: "持续关注中东主要冲突及区域态势",
      owner: "区域管理员",
      versionLabel: "v3",
      publishStatus: "published",
      hasPendingChanges: false,
      dataStatusLabel: "已接入",
      patrolConfigLabel: "近24小时 • 每30分钟",
      scope: {
        crs: "WGS84",
        bbox: { south: 12, west: 24, north: 42, east: 65 },
        displayLabel: "中东关注区 · 模板草案，非官方边界",
        templatePresetId: "middle-east",
      },
      focusContent: {
        keywords: ["美国", "伊朗", "以色列", "通航公告", "设施状态"],
        excludes: [],
      },
      operationalStrategy: {
        observationWindowHours: 24,
        updateIntervalMinutes: 30,
        assistanceMode: "analysis_human_confirm",
      },
      analysisDataConfig: structuredClone(DEFAULT_ANALYSIS_CONFIG),
      themes: [
        {
          id: "theme-me-1",
          name: "红海航道安全危机",
          status: "active",
          participants: "多国海军, 胡塞武装",
          progressNotes: "持续监控航道 AIS 异常。",
          ...themeExtras({
            purpose: "航道安全与通航异常持续观察",
            keyFocus: ["AIS", "商船绕航"],
            scopeDisplayLabel: "中东关注区",
          }),
        },
        {
          id: "theme-me-2",
          name: "中东局势升温",
          status: "active",
          participants: "伊朗, 以色列, 美国",
          progressNotes: "",
          ...themeExtras({ scopeDisplayLabel: "中东关注区", phase: "active_tracking" }),
        },
      ],
    },
    {
      id: "bf-ru-ua",
      name: "俄乌战场",
      overviewDescription: "俄乌冲突的持续态势跟踪",
      owner: "区域管理员",
      versionLabel: "v2",
      publishStatus: "draft",
      hasPendingChanges: true,
      dataStatusLabel: "待接入",
      patrolConfigLabel: "近24小时 • 每60分钟",
      scope: {
        crs: "WGS84",
        bbox: { south: 44, west: 22, north: 56, east: 40 },
      },
      focusContent: {
        keywords: ["航道", "港口状态", "港口公告", "设施维护", "状态订正"],
        excludes: [],
      },
      operationalStrategy: { ...DEFAULT_OPERATIONAL_STRATEGY },
      analysisDataConfig: structuredClone(DEFAULT_ANALYSIS_CONFIG),
      themes: [
        {
          id: "theme-ru-ua-1",
          name: "俄乌冲突",
          status: "archived",
          participants: "俄罗斯, 乌克兰",
          progressNotes: "已转入归档观察。",
          ...themeExtras({ scopeDisplayLabel: "俄乌关注区", phase: "active_tracking" }),
        },
      ],
    },
    {
      id: "bf-apac",
      name: "亚太战场",
      overviewDescription: "亚太海上安全态势的长期观察",
      owner: "亚太值班员",
      versionLabel: "v1",
      publishStatus: "published",
      hasPendingChanges: false,
      dataStatusLabel: "部分接入",
      patrolConfigLabel: "近48小时 • 每120分钟",
      scope: {
        crs: "WGS84",
        bbox: { south: -10, west: 95, north: 45, east: 145 },
      },
      focusContent: {
        keywords: ["南海", "台海", "朝鲜半岛"],
        excludes: ["民用渔业"],
      },
      operationalStrategy: {
        observationWindowHours: 48,
        updateIntervalMinutes: 120,
        assistanceMode: "analysis_human_confirm",
      },
      analysisDataConfig: structuredClone(DEFAULT_ANALYSIS_CONFIG),
      themes: [
        {
          id: "theme-apac-1",
          name: "亚太海上安全态势",
          status: "active",
          participants: "",
          progressNotes: "",
          ...themeExtras({
            purpose: "长期态势观察；不预设发生特定军事冲突",
            scopeDisplayLabel: "亚太关注区",
            observationWindowHours: 24,
          }),
        },
      ],
    },
  ];
}

/** 默认选中战场 id（俄乌） */
export const DEFAULT_BATTLEFIELD_ID = "bf-ru-ua";