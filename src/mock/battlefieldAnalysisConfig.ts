/**
 * 配置 v1：分析流程与本体 Mock 默认值。
 */
import type { AnalysisOntologyRow, AnalysisWorkflowNode } from "@/types/battlefieldManagement";

/** 八步分析协同流程（与设计稿一致） */
export const DEFAULT_ANALYSIS_WORKFLOW_NODES: AnalysisWorkflowNode[] = [
  {
    id: "verify-data",
    agentName: "数据核查 Agent",
    subtitle: "来源与时间检查",
    kind: "essential",
    enabled: true,
  },
  {
    id: "entity-align",
    agentName: "实体对齐 Agent",
    subtitle: "对象身份与位置核验",
    kind: "essential",
    enabled: true,
  },
  {
    id: "baseline",
    agentName: "基线分析 Agent",
    subtitle: "基线充分性检查",
    kind: "essential",
    enabled: true,
  },
  {
    id: "anomaly-detect",
    agentName: "异常检测 Agent",
    subtitle: "偏离检测",
    kind: "essential",
    enabled: true,
  },
  {
    id: "graph-retrieval",
    agentName: "图谱检索 Agent",
    subtitle: "图谱关联与反证",
    kind: "configurable",
    enabled: true,
  },
  {
    id: "merge-results",
    agentName: "结果归并 Agent",
    subtitle: "重复候选合并",
    kind: "configurable",
    enabled: true,
  },
  {
    id: "analysis-collab",
    agentName: "分析协同 Agent",
    subtitle: "登记待核查",
    kind: "essential",
    enabled: true,
  },
  {
    id: "duty-analyst",
    agentName: "值班分析员",
    subtitle: "人工确认",
    kind: "essential",
    enabled: true,
  },
];

/** 数据来源与动态本体默认行 */
export const DEFAULT_ANALYSIS_ONTOLOGY_ROWS: AnalysisOntologyRow[] = [
  { label: "数据中台", value: "现有中东案例快照" },
  {
    label: "知识图谱",
    value: "共享实体与关系定义；新地区关系实例待核验",
  },
  { label: "动态本体", value: "通用动态本体 v2.3" },
  { label: "历史基线", value: "沿用现有案例快照" },
];

/** 流程节点分工说明（点击节点展示，Mock） */
export const ANALYSIS_WORKFLOW_NODE_DETAILS: Record<
  string,
  { reads: string; invokes: string; delivers: string; failure: string }
> = {
  "verify-data": {
    reads: "原始情报条目、来源可信度元数据",
    invokes: "来源与时间一致性规则",
    delivers: "可进入对齐的洁净事件集",
    failure: "来源冲突 → 待复核队列",
  },
  "entity-align": {
    reads: "洁净事件、设施/装备主数据",
    invokes: "实体解析与地理编码",
    delivers: "带身份与坐标的对齐实体",
    failure: "身份不明 → 信息缺口登记",
  },
  baseline: {
    reads: "历史基线、对齐实体时序",
    invokes: "基线充分性评估",
    delivers: "基线状态与缺口标记",
    failure: "基线不足 → 信息缺口",
  },
  "anomaly-detect": {
    reads: "基线状态、当前观测序列",
    invokes: "偏离检测模型",
    delivers: "异常候选清单",
    failure: "噪声过高 → 降权候选",
  },
  "graph-retrieval": {
    reads: "异常候选、图谱实体索引",
    invokes: "关联检索与反证查询",
    delivers: "关联路径与反证材料",
    failure: "图谱无返回 → 未获得反证",
  },
  "merge-results": {
    reads: "多源异常候选",
    invokes: "重复候选合并策略",
    delivers: "归并后的待核查条目",
    failure: "冲突无法合并 → 分流人工",
  },
  "analysis-collab": {
    reads: "待核查条目、战场关注规则",
    invokes: "协同登记与分派",
    delivers: "值班分析员待办",
    failure: "规则未命中 → 保持观察",
  },
  "duty-analyst": {
    reads: "待办、证据包与关注上下文",
    invokes: "人工确认工作流",
    delivers: "确认结论或退回补充",
    failure: "证据不足 → 不升级威胁",
  },
};