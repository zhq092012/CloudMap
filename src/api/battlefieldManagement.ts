/**
 * 战场管理 API。
 * 后端：http://localhost:8080/api/v1/battlefields（agentbuilder 项目）
 * 前端页面：/battlefield-management
 */
import { requestAPI } from "@/utils/http/request";
import type {
  Battlefield,
  BattlefieldFromSentenceResult,
  BattlefieldSentenceAnalysis,
} from "@/types/battlefieldManagement";

/** 获取全部战场（含嵌套主题与配置）。 */
export async function listBattlefields(): Promise<Battlefield[]> {
  return requestAPI.get("/api/v1/battlefields");
}

/** 获取单个战场。 */
export async function getBattlefield(id: string): Promise<Battlefield> {
  return requestAPI.get(`/api/v1/battlefields/${encodeURIComponent(id)}`);
}

/** 新建战场草稿（完整聚合根，id 可由前端给出，避免本地/后端 id 不一致）。 */
export async function createBattlefieldApi(battlefield: Battlefield): Promise<Battlefield> {
  return requestAPI.post("/api/v1/battlefields", battlefield);
}

/** 全量替换战场配置。 */
export async function replaceBattlefieldApi(
  id: string,
  battlefield: Battlefield,
): Promise<Battlefield> {
  return requestAPI.put(`/api/v1/battlefields/${encodeURIComponent(id)}`, battlefield);
}

/** 全量发布战场配置。 */
export async function publishBattlefieldApi(id: string): Promise<Battlefield> {
  return requestAPI.post(`/api/v1/battlefields/${encodeURIComponent(id)}/publish`);
}

/** 一句话解析预览：不落库，返回可编辑草稿与可行性评估。 */
export async function previewBattlefieldFromSentence(
  sentence: string,
  owner?: string,
): Promise<BattlefieldSentenceAnalysis> {
  const draft = await requestAPI.post<{
    feasible: boolean;
    confidence: number;
    clarifications: string[];
    battlefieldName: string;
    themeName: string;
    scopePresetId: string;
    observationWindowHours: number;
    intentDescription: string;
    focusTags: string[];
    owner: string;
    supplementalKeywords: string[];
  }>("/api/v1/battlefields/from-sentence/preview", { sentence, owner });
  return {
    feasible: draft.feasible,
    confidence: draft.confidence,
    clarifications: draft.clarifications ?? [],
    draft: {
      battlefieldName: draft.battlefieldName,
      themeName: draft.themeName,
      scopePresetId: draft.scopePresetId,
      observationWindowHours: draft.observationWindowHours,
      intentDescription: draft.intentDescription,
      focusTags: draft.focusTags ?? [],
      owner: draft.owner,
      supplementalKeywords: draft.supplementalKeywords ?? [],
    },
  };
}

/** 一句话直接创建战场草稿。 */
export async function createBattlefieldFromSentence(
  sentence: string,
  owner?: string,
): Promise<BattlefieldFromSentenceResult> {
  return requestAPI.post("/api/v1/battlefields/from-sentence", { sentence, owner });
}

/** 删除战场（含其全部长期主题与分析配置），操作不可恢复。 */
export async function deleteBattlefieldApi(id: string): Promise<void> {
  await requestAPI.delete(`/api/v1/battlefields/${encodeURIComponent(id)}`);
}
