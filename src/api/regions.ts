/**
 * 关注区域（regions 表）API。
 * 后端：GET /api/data/regions（agentbuilder DataController）
 */
import { requestAPI } from "@/utils/http/request";

export interface Region {
  id: number;
  name: string;
  label: string;
  shortLabel?: string | null;
  description?: string | null;
  centerLat: number;
  centerLon: number;
  defaultZoom?: number | null;
  glCode?: string | null;
  hlCode?: string | null;
  ceid?: string | null;
  threatLevel?: string | null;
  color?: string | null;
  sortOrder?: number | null;
  isActive?: boolean | null;
}

/** 获取全部可用区域（后端按 sortOrder 排序）。 */
export async function listRegions(): Promise<Region[]> {
  return requestAPI.get("/api/data/regions");
}
