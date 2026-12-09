/**
 * 关注规则检验用的本地测试材料（不计入业务资料，后期接 API）。
 */

/** 单条本地测试材料 */
export interface FocusRuleCheckSample {
  /** 材料 id */
  id: string;
  /** 标题 */
  title: string;
}

/** 固定三条测试材料（与设计稿一致） */
export const FOCUS_RULE_CHECK_SAMPLES: FocusRuleCheckSample[] = [
  { id: "sample-port", title: "港口公告：泊位维护安排发布" },
  { id: "sample-nav", title: "通航公告：原有效时段订正" },
  { id: "sample-sport", title: "无关材料：体育活动通知" },
];