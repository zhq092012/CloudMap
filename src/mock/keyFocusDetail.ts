/**
 * 重点关注条目详情弹窗 Mock（云脑面板）。
 * 列表项 id 与 {@link cloudBrainPanelMock.keyFocus} 中 items 的 id 对应。
 */

/** 重点关注详情弹窗完整字段 */
export interface KeyFocusDetail {
  /** 与列表项 id 一致 */
  id: string;
  /** 业务编号，如 FE-01 */
  code: string;
  /** 列表同源图标字符 */
  icon: string;
  /** 事件标题 */
  title: string;
  /** 事件类型展示文案 */
  eventType: string;
  /** 发生时刻（HH:mm） */
  occurredAt: string;
  /** 交战双方或对立主体描述 */
  parties: string;
  /** 持续时间展示 */
  duration: string;
  /** 与关键设施距离等空间关系 */
  distanceToFacility: string;
  /** 当前状态 */
  currentStatus: string;
  /** 摘要段落 */
  summary: string;
}

const KEY_FOCUS_DETAIL_MAP: Record<string, KeyFocusDetail> = {
  "kf-1": {
    id: "kf-1",
    code: "FE-01",
    icon: "⚔",
    title: "扎哈尔外围空域对峙",
    eventType: "冲突",
    occurredAt: "14:22",
    parties: "红方空中巡逻 vs 不明航空器",
    duration: "6 分钟",
    distanceToFacility: "12 km",
    currentStatus: "已脱离接触",
    summary: "红方 2 架次与不明航空器在核设施 12km 外对峙 6 分钟",
  },
  "kf-2": {
    id: "kf-2",
    code: "ANO-003",
    icon: "⬡",
    title: "新确认异常",
    eventType: "异常确认",
    occurredAt: "09:40",
    parties: "监测链路 vs 行为基线",
    duration: "持续 2 天",
    distanceToFacility: "纳坦兹化工区",
    currentStatus: "已确认，待分级",
    summary: "异常 ANO-20261021-003 经多源复核已确认，关联异常 2 项待联动研判",
  },
  "kf-3": {
    id: "kf-3",
    code: "TH-214",
    icon: "△",
    title: "岸基防空前推部署",
    eventType: "部署变化",
    occurredAt: "13:50",
    parties: "红方 S-300 阵地 vs 既有防空网",
    duration: "48 小时内完成",
    distanceToFacility: "阿巴斯港 8 km",
    currentStatus: "阵地建设中",
    summary: "威胁评估显示新增 2 套 S-300 阵地前推，覆盖海峡北岸例行航道",
  },
  "kf-4": {
    id: "kf-4",
    code: "HT-094",
    icon: "🔥",
    title: "扎哈尔热点升温",
    eventType: "热点追踪",
    occurredAt: "11:20",
    parties: "区域热力 vs 7 日均值",
    duration: "6 日攀升",
    distanceToFacility: "扎哈尔核心区",
    currentStatus: "热力值 94（+12）",
    summary: "扎哈尔方向活动密度连续升高，建议提升该区监视等级",
  },
  "kf-5": {
    id: "kf-5",
    code: "HUM-012",
    icon: "◎",
    title: "高可信情报待核实",
    eventType: "情报核实",
    occurredAt: "12:35",
    parties: "线人情报 vs 开源印证",
    duration: "待现场核实",
    distanceToFacility: "—",
    currentStatus: "待核实",
    summary: "HUM-012 高可信片段待现场或传感交叉验证",
  },
  "kf-6": {
    id: "kf-6",
    code: "RPT-0800",
    icon: "✕",
    title: "日态势报告已生成",
    eventType: "报告",
    occurredAt: "08:00",
    parties: "云脑·态势生成",
    duration: "—",
    distanceToFacility: "—",
    currentStatus: "已发布",
    summary: "报告 RPT-20261021-0800 已生成，可在态势报告区块查看全文",
  },
};

/**
 * 按重点关注列表项 id 解析详情 Mock。
 * @param itemId - 列表项 id
 * @returns 详情对象；未知 id 时返回 undefined
 */
export function getKeyFocusDetail(itemId: string): KeyFocusDetail | undefined {
  return KEY_FOCUS_DETAIL_MAP[itemId];
}