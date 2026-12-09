/**
 * 战场管理 API 占位。
 * 本期页面通过 Pinia store 加载 Mock；接入后端后在此实现请求并替换 store.loadBattlefields。
 */
import type { Battlefield } from "@/types/battlefieldManagement";

/**
 * 获取全部战场（含嵌套主题与配置）。
 * @throws 未实现
 */
export async function listBattlefields(): Promise<Battlefield[]> {
  throw new Error(
    "listBattlefields: 后期对接 GET /api/v1/battlefields，本期请使用 store.loadBattlefieldsFromMock",
  );
}

/**
 * 全量发布战场配置。
 * @throws 未实现
 */
export async function publishBattlefield(_battlefieldId: string): Promise<void> {
  throw new Error("publishBattlefield: 后期对接 POST /api/v1/battlefields/:id/publish");
}