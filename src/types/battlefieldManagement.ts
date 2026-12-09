/**
 * 战场管理模块业务类型。
 * 聚合根为 Battlefield：一个战场对应一份范围、关注内容、运行策略、分析配置，以及多条长期主题事件。
 */

/** 战场发布/编辑生命周期状态 */
export type BattlefieldPublishStatus =
  /** 草稿，未全量发布 */
  | "draft"
  /** 已发布生效 */
  | "published";

/** 长期主题事件在业务流转中的状态 */
export type LongTermThemeStatus =
  /** 进行中 */
  | "active"
  /** 已归档 */
  | "archived";

/**
 * WGS84 外接矩形范围。
 * south/west/north/east 单位为度。
 */
export interface BattlefieldScopeBBox {
  /** 南界纬度 */
  south: number;
  /** 西界经度 */
  west: number;
  /** 北界纬度 */
  north: number;
  /** 东界经度 */
  east: number;
}

/** 战场空间范围（每个战场唯一） */
export interface BattlefieldScope {
  /** 坐标参考系，固定 WGS84 */
  crs: "WGS84";
  /** 矩形范围 */
  bbox: BattlefieldScopeBBox;
}

/** 战场运行策略（巡检窗口与频率等） */
export interface OperationalStrategy {
  /** 监控时间窗口描述，如「近24小时」 */
  monitoringWindow: string;
  /** 更新频率描述，如「每60分钟」 */
  updateFrequency: string;
}

/** 分析能力项（配置 v1 栅格） */
export interface AnalysisCapabilityItem {
  /** 能力项 id */
  id: string;
  /** 展示名称 */
  name: string;
  /** 是否已启用 */
  enabled: boolean;
}

/** 数据来源项 */
export interface DataSourceItem {
  /** 数据源 id */
  id: string;
  /** 名称 */
  name: string;
  /** 是否接入/启用 */
  active: boolean;
}

/** 配置版本记录行 */
export interface ConfigVersionRecord {
  /** 版本号 */
  version: string;
  /** 说明 */
  description: string;
  /** 操作人 */
  operator: string;
  /** 操作时间（展示用字符串，后期对接 ISO） */
  operatedAt: string;
}

/** 分析与数据配置（配置 v1 长页，战场级唯一） */
export interface AnalysisDataConfig {
  /** 分析能力列表 */
  capabilities: AnalysisCapabilityItem[];
  /** 数据来源列表 */
  dataSources: DataSourceItem[];
  /** 版本记录 */
  versionRecords: ConfigVersionRecord[];
}

/** 长期主题事件（隶属于某一战场） */
export interface LongTermTheme {
  /** 主题 id */
  id: string;
  /** 主题名称 */
  name: string;
  /** 业务状态 */
  status: LongTermThemeStatus;
  /** 参与方展示文案 */
  participants: string;
  /** 进展备注（进展弹窗 Mock，后期对接） */
  progressNotes: string;
}

/** 战场聚合根 */
export interface Battlefield {
  /** 战场 id */
  id: string;
  /** 战场名称 */
  name: string;
  /** 负责人 */
  owner: string;
  /** 配置版本号展示，如 v2 */
  versionLabel: string;
  /** 发布状态 */
  publishStatus: BattlefieldPublishStatus;
  /** 是否存在未发布修改 */
  hasPendingChanges: boolean;
  /** 资料接入状态文案 */
  dataStatusLabel: string;
  /** 巡检配置摘要 */
  patrolConfigLabel: string;
  /** 空间范围 */
  scope: BattlefieldScope;
  /** 关注内容标签 */
  focusContent: string[];
  /** 运行策略 */
  operationalStrategy: OperationalStrategy;
  /** 分析与数据配置 */
  analysisDataConfig: AnalysisDataConfig;
  /** 下属长期主题事件 */
  themes: LongTermTheme[];
}

/** 左栏列表项可复用 Battlefield 的 id/name/元信息，不单独定义 Summary 以免与 store 分裂 */