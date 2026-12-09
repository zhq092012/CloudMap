/**
 * 关注词与本地测试材料的 Mock 匹配（仅概念词包含关系）。
 */
import { FOCUS_RULE_CHECK_SAMPLES } from "@/mock/battlefieldFocusRuleCheck";

/** 单条材料的检验结果 */
export interface FocusRuleCheckResultItem {
  /** 材料 id */
  id: string;
  /** 标题 */
  title: string;
  /** 是否纳入相关结果 */
  relevant: boolean;
  /** 副标题：未包含关注词 / 命中：xxx */
  reason: string;
}

/** 关注规则检验汇总 */
export interface FocusRuleCheckSummary {
  /** 关注词列表（展示用） */
  keywords: string[];
  /** 相关条数 */
  relevantCount: number;
  /** 测试材料总数 */
  totalCount: number;
  /** 逐条结果 */
  items: FocusRuleCheckResultItem[];
}

/**
 * 对关注词与固定测试材料做本地匹配检验。
 */
export function runFocusRuleCheck(keywords: string[]): FocusRuleCheckSummary {
  const normalizedKeywords = keywords.map((k) => k.trim()).filter(Boolean);
  const items: FocusRuleCheckResultItem[] = FOCUS_RULE_CHECK_SAMPLES.map((sample) => {
    const hit = normalizedKeywords.find((kw) => sample.title.includes(kw));
    if (hit) {
      return {
        id: sample.id,
        title: sample.title,
        relevant: true,
        reason: `命中：${hit}`,
      };
    }
    return {
      id: sample.id,
      title: sample.title,
      relevant: false,
      reason: "未包含关注词",
    };
  });
  const relevantCount = items.filter((i) => i.relevant).length;
  return {
    keywords: normalizedKeywords,
    relevantCount,
    totalCount: items.length,
    items,
  };
}