/**
 * 云脑对话 / 云脑指挥交互终端统一使用的智能体配置。
 *
 * 对应智能体中心里的「智能问答Agent」。id 属于部署数据，可能随环境变化，
 * 因此优先按显示名解析，固定 id 仅作兜底；其它云脑对话入口也应复用本配置。
 */
import type { AgentDefinition } from "@/agents-hub/types";

/** 智能体中心里的显示名 */
export const CLOUD_BRAIN_AGENT_NAME = "智能问答Agent";

/** 对话气泡 / 状态文案里使用的简称 */
export const CLOUD_BRAIN_AGENT_LABEL = "智能问答";

/** 兜底 id（当前部署的智能问答Agent） */
export const CLOUD_BRAIN_AGENT_FALLBACK_ID = "207903a8";

/** 会话 localStorage key：与旧的开源情报分析师会话隔离，避免历史串台 */
export const CLOUD_BRAIN_SESSION_STORAGE_KEY = "cloudmap_qa_agent_session";

/**
 * 从智能体中心列表解析目标 Agent id：名称精确匹配 → 名称包含匹配 → 固定 id 兜底。
 * @param agents - listAgents() 返回的智能体列表
 * @returns 解析到的 id；未找到返回 null
 */
export function resolveCloudBrainAgentId(agents: AgentDefinition[]): string | null {
  const exact = agents.find((a) => a.name === CLOUD_BRAIN_AGENT_NAME);
  if (exact?.id) return exact.id;
  const fuzzy = agents.find(
    (a) => a.name?.includes(CLOUD_BRAIN_AGENT_NAME) || a.name?.includes("智能问答"),
  );
  if (fuzzy?.id) return fuzzy.id;
  return agents.find((a) => a.id === CLOUD_BRAIN_AGENT_FALLBACK_ID)?.id ?? null;
}
