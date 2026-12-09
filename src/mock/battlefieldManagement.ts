/**
 * 战场管理 Mock 数据。
 * 后期替换为 API：GET/POST/PATCH /api/v1/battlefields（路径待后端确认）。
 */
import type { Battlefield } from "@/types/battlefieldManagement";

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
      owner: "区域管理员",
      versionLabel: "v3",
      publishStatus: "published",
      hasPendingChanges: false,
      dataStatusLabel: "已接入",
      patrolConfigLabel: "近24小时 • 每30分钟",
      scope: {
        crs: "WGS84",
        bbox: { south: 12, west: 24, north: 42, east: 65 },
      },
      focusContent: ["伊朗", "以色列", "红海", "霍尔木兹海峡"],
      operationalStrategy: {
        monitoringWindow: "近24小时",
        updateFrequency: "每30分钟",
      },
      analysisDataConfig: structuredClone(DEFAULT_ANALYSIS_CONFIG),
      themes: [
        {
          id: "theme-me-1",
          name: "红海航道安全危机",
          status: "active",
          participants: "多国海军, 胡塞武装",
          progressNotes: "持续监控航道 AIS 异常。",
        },
        {
          id: "theme-me-2",
          name: "中东局势升温",
          status: "active",
          participants: "伊朗, 以色列, 美国",
          progressNotes: "",
        },
      ],
    },
    {
      id: "bf-ru-ua",
      name: "俄乌战场",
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
      focusContent: ["俄罗斯", "乌克兰", "黑海", "克里米亚"],
      operationalStrategy: {
        monitoringWindow: "近24小时",
        updateFrequency: "每60分钟",
      },
      analysisDataConfig: structuredClone(DEFAULT_ANALYSIS_CONFIG),
      themes: [
        {
          id: "theme-ru-ua-1",
          name: "俄乌冲突",
          status: "archived",
          participants: "俄罗斯, 乌克兰",
          progressNotes: "已转入归档观察。",
        },
      ],
    },
    {
      id: "bf-apac",
      name: "亚太战场",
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
      focusContent: ["南海", "台海", "朝鲜半岛"],
      operationalStrategy: {
        monitoringWindow: "近48小时",
        updateFrequency: "每120分钟",
      },
      analysisDataConfig: structuredClone(DEFAULT_ANALYSIS_CONFIG),
      themes: [
        {
          id: "theme-apac-1",
          name: "西太平洋演习常态化",
          status: "active",
          participants: "美国, 日本, 中国",
          progressNotes: "",
        },
      ],
    },
  ];
}

/** 默认选中战场 id（俄乌） */
export const DEFAULT_BATTLEFIELD_ID = "bf-ru-ua";