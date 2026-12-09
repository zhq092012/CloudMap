import * as api from '../api';
import type { ToolsConfig } from '../types';

/**
 * 前端不调用后端 409-gate 的兜底：strip 掉「当前 checked 且 platform enabled」的 key，
 * 让任意 fetch → mut → PUT 链上的 mcpServers 不含
 * `rejectCheckedActivePlatformKey` 会报 409 的 key。
 * 没有 platform 区的 agent（global）或没有 mcpServers 时直接 no-op。
 */
export async function sanitizePlatformMcpForConfig(
  agentId: string,
  cfg: ToolsConfig,
): Promise<ToolsConfig> {
  if (!cfg.mcpServers || Object.keys(cfg.mcpServers).length === 0) return cfg;
  let checkedAndEnabled: Set<string>;
  try {
    const pm = await api.getAgentPlatformMcp(agentId);
    checkedAndEnabled = new Set(pm.filter(s => s.checked && s.enabled).map(s => s.id));
  } catch {
    return cfg; // global agent / 无 platform 区 → 不需要 sanitize
  }
  if (checkedAndEnabled.size === 0) return cfg;
  const keys = Object.keys(cfg.mcpServers);
  if (keys.every(k => !checkedAndEnabled.has(k))) return cfg;
  const out: ToolsConfig = { ...cfg, mcpServers: { ...cfg.mcpServers } };
  for (const k of keys) if (checkedAndEnabled.has(k)) delete out.mcpServers![k];
  return out;
}
