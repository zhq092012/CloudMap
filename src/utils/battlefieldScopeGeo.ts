/**
 * 战场关注范围：WGS84 外接矩形与 GeoJSON 边界互转（配置弹窗 Mock）。
 */
import type { BattlefieldScopeBBox } from "@/types/battlefieldManagement";
import { isValidScopeBBox } from "@/utils/leafletOfflineMap";

/**
 * 由外接矩形生成 GeoJSON Polygon（顺时针闭合环）。
 */
export function bboxToPolygonGeoJson(bbox: BattlefieldScopeBBox): GeoJSON.Polygon {
  const { south, west, north, east } = bbox;
  return {
    type: "Polygon",
    coordinates: [
      [
        [west, south],
        [east, south],
        [east, north],
        [west, north],
        [west, south],
      ],
    ],
  };
}

/**
 * 格式化为编辑器展示用 JSON 字符串。
 */
export function formatBoundaryGeoJsonText(geo: GeoJSON.GeoJsonObject): string {
  return `${JSON.stringify(geo, null, 2)}\n`;
}

/**
 * 解析边界 GeoJSON 文本。
 * @throws 语法或类型不符合时抛出可诊断错误
 */
export function parseBoundaryGeoJsonText(text: string): GeoJSON.Polygon | GeoJSON.MultiPolygon {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("boundaryGeoJson 为空");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    throw new Error(`GeoJSON 解析失败：${err instanceof Error ? err.message : String(err)}`);
  }
  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("GeoJSON 必须为对象");
  }
  const geo = parsed as GeoJSON.GeoJsonObject;
  if (geo.type === "Polygon") {
    return geo as GeoJSON.Polygon;
  }
  if (geo.type === "MultiPolygon") {
    return geo as GeoJSON.MultiPolygon;
  }
  throw new Error("仅支持 type 为 Polygon 或 MultiPolygon 的 GeoJSON");
}

function ringBbox(ring: number[][]): BattlefieldScopeBBox {
  let south = Infinity;
  let north = -Infinity;
  let west = Infinity;
  let east = -Infinity;
  for (const pos of ring) {
    const lng = pos[0];
    const lat = pos[1];
    if (typeof lng !== "number" || typeof lat !== "number" || !Number.isFinite(lng) || !Number.isFinite(lat)) {
      throw new Error("坐标必须为有限数值");
    }
    south = Math.min(south, lat);
    north = Math.max(north, lat);
    west = Math.min(west, lng);
    east = Math.max(east, lng);
  }
  return { south, west, north, east };
}

/**
 * 从 Polygon / MultiPolygon 计算外接矩形（Mock 仍以矩形驱动地图预览）。
 * @throws 无法提取有效 bbox 时抛出
 */
export function extractBboxFromBoundaryGeo(
  geo: GeoJSON.Polygon | GeoJSON.MultiPolygon,
): BattlefieldScopeBBox {
  const rings: number[][][] = [];
  if (geo.type === "Polygon") {
    if (!geo.coordinates[0]) throw new Error("Polygon coordinates 缺失");
    rings.push(geo.coordinates[0]);
  } else {
    for (const poly of geo.coordinates) {
      if (poly[0]) rings.push(poly[0]);
    }
  }
  if (rings.length === 0) throw new Error("MultiPolygon 无有效环");
  let merged = ringBbox(rings[0]);
  for (let i = 1; i < rings.length; i += 1) {
    const b = ringBbox(rings[i]);
    merged = {
      south: Math.min(merged.south, b.south),
      west: Math.min(merged.west, b.west),
      north: Math.max(merged.north, b.north),
      east: Math.max(merged.east, b.east),
    };
  }
  if (!isValidScopeBBox(merged)) {
    throw new Error("GeoJSON 推导的外接矩形无效");
  }
  return merged;
}