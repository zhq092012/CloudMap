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
  /** 矩形范围（地图预览与 Leaflet 外接框） */
  bbox: BattlefieldScopeBBox;
  /** 范围展示名称 */
  displayLabel?: string;
  /** 区域模板 id（battlefieldCreateWizard 预设；regions 模式下为 String(region.id)） */
  templatePresetId?: string;
  /** 英文区域名（对应 facilities.region，用于态势页按区域过滤设施） */
  regionName?: string;
  /** 区域中文展示名（regions.label） */
  regionLabel?: string;
  /** WGS84 边界 GeoJSON 草案（Polygon / MultiPolygon JSON 字符串） */
  boundaryGeoJson?: string;
}

/** 战场关注内容（关注词 + 排除项，战场级唯一） */
export interface FocusContent {
  /** 关注词，展示为标签；编辑时为每行一个 */
  keywords: string[];
  /** 排除内容，每行一个 */
  excludes: string[];
}

/** 运行策略辅助方式（下拉选项，后期可接 API 枚举） */
export type OperationalAssistanceMode =
  /** 分析辅助，异常由人确认 */
  | "analysis_human_confirm";

/** 战场运行策略（观察窗口、更新间隔、辅助方式） */
export interface OperationalStrategy {
  /** 观察窗口（小时） */
  observationWindowHours: number;
  /** 更新间隔（分钟） */
  updateIntervalMinutes: number;
  /** 辅助方式 */
  assistanceMode: OperationalAssistanceMode;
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

/** 分析流程节点类别（必需节点不可关闭） */
export type AnalysisWorkflowNodeKind =
  /** 必需核验节点 */
  | "essential"
  /** 可按战场启停的可配置节点 */
  | "configurable";

/** 分析协同流程中的单个 Agent 节点 */
export interface AnalysisWorkflowNode {
  /** 节点 id */
  id: string;
  /** Agent 展示名 */
  agentName: string;
  /** 节点职责副标题 */
  subtitle: string;
  /** 必需或可配置 */
  kind: AnalysisWorkflowNodeKind;
  /** 可配置节点是否纳入当前流程草案 */
  enabled: boolean;
}

/** 数据来源与动态本体展示行 */
export interface AnalysisOntologyRow {
  /** 左侧标签 */
  label: string;
  /** 右侧说明 */
  value: string;
}

/** 分析与数据配置（配置 v1 长页，战场级唯一） */
export interface AnalysisDataConfig {
  /** @deprecated 旧版能力栅格，迁移后保留只读兼容 */
  capabilities: AnalysisCapabilityItem[];
  /** @deprecated 旧版数据来源表，迁移后保留只读兼容 */
  dataSources: DataSourceItem[];
  /** 版本记录（发布后写入） */
  versionRecords: ConfigVersionRecord[];
  /** 分析能力与人工确认流程节点 */
  workflowNodes: AnalysisWorkflowNode[];
  /** 数据来源与动态本体只读展示（Mock，后期接配置 API） */
  ontologyRows: AnalysisOntologyRow[];
}

/** 长期主题类型（编辑弹窗下拉） */
export type LongTermThemeKind =
  /** 长期态势专题 */
  | "long_situational_topic";

/** 长期主题当前业务阶段（与列表归档 status 独立） */
export type LongTermThemePhase =
  /** 数据待接入 */
  | "data_pending"
  /** 持续跟踪中 */
  | "active_tracking"
  /** 草稿 */
  | "draft";

/** 长期主题事件（隶属于某一战场） */
export interface LongTermTheme {
  /** 主题 id */
  id: string;
  /** 主题名称 */
  name: string;
  /** 列表与归档用业务状态 */
  status: LongTermThemeStatus;
  /** 参与方展示文案 */
  participants: string;
  /** 进展备注（进展弹窗 Mock，后期对接） */
  progressNotes: string;
  /** 持续关注目的 */
  purpose: string;
  /** 重点关注词列表 */
  keyFocus: string[];
  /** 关联关注词列表 */
  relatedKeywords: string[];
  /** 主题类型 */
  themeKind: LongTermThemeKind;
  /** 当前阶段 */
  phase: LongTermThemePhase;
  /** 主题级观察窗口（小时） */
  observationWindowHours: number;
  /** 配置摘要侧栏中的战场范围文案 */
  scopeDisplayLabel: string;
  /** 配置摘要侧栏中的初始状态文案 */
  initialStatusLabel: string;
}

/** 编辑长期主题弹窗可写回的字段子集 */
export type LongTermThemeEditPayload = Pick<
  LongTermTheme,
  | "name"
  | "participants"
  | "purpose"
  | "keyFocus"
  | "relatedKeywords"
  | "themeKind"
  | "phase"
  | "observationWindowHours"
>;

/** 战场聚合根 */
export interface Battlefield {
  /** 战场 id */
  id: string;
  /** 战场名称 */
  name: string;
  /** 全球总览卡片上的简介文案 */
  overviewDescription: string;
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
  /** 关注内容 */
  focusContent: FocusContent;
  /** 运行策略 */
  operationalStrategy: OperationalStrategy;
  /** 分析与数据配置 */
  analysisDataConfig: AnalysisDataConfig;
  /** 下属长期主题事件 */
  themes: LongTermTheme[];
}

/** 新建战场三步向导提交体（Mock 写入 store） */
export interface BattlefieldCreateWizardSubmit {
  /** 战场名称 */
  battlefieldName: string;
  /** 首个长期主题名称 */
  themeName: string;
  /** 关注区域预设 id（regions 模式下为 String(region.id)，见 battlefieldCreateWizard） */
  scopePresetId: string;
  /** 英文区域名（对应 facilities.region / regions.name，用于态势页设施过滤） */
  regionName?: string;
  /** 区域中文展示名（regions.label） */
  regionLabel?: string;
  /** 观察 / 查看窗口（小时） */
  observationWindowHours: number;
  /** 关注意图说明 */
  intentDescription: string;
  /** 重点关注词（展示标签） */
  focusTags: string[];
  /** 负责人 */
  owner?: string;
  /** 补充检索词 */
  supplementalKeywords?: string[];
}

/** 左栏列表项可复用 Battlefield 的 id/name/元信息，不单独定义 Summary 以免与 store 分裂 */

/** 后端「一句话创建战场」返回的可编辑草稿（与前端向导第二步字段一致） */
export interface BattlefieldSentenceDraft {
  battlefieldName: string;
  themeName: string;
  scopePresetId: string;
  observationWindowHours: number;
  intentDescription: string;
  focusTags: string[];
  owner: string;
  supplementalKeywords: string[];
}

/** 一句话意图解析结果（含可行性评估） */
export interface BattlefieldSentenceAnalysis {
  feasible: boolean;
  confidence: number;
  clarifications: string[];
  draft: BattlefieldSentenceDraft;
}

/** 直接创建的结果：后端返回扁平的解析草稿（含可行性字段）+ 落库后的战场 */
export interface BattlefieldFromSentenceResult {
  draft: BattlefieldSentenceDraft & {
    feasible: boolean;
    confidence: number;
    clarifications: string[];
  };
  battlefield: Battlefield;
}