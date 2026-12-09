/**
 * Leaflet 离线底图与全球边界配置（与 {@link file://./../components/map/Map.vue} 一致）。
 * 资源路径：public/offline_tiles、public/world.geojson。
 */
import L from "leaflet";
import type { BattlefieldScopeBBox } from "@/types/battlefieldManagement";

/** 与态势监控 Map.vue 一致的默认视角（伊朗附近） */
export const BATTLEFIELD_MAP_DEFAULT_VIEW: L.LatLngExpression = [32.4279, 53.688];
export const BATTLEFIELD_MAP_DEFAULT_ZOOM = 4;

/** 中东离线栅格瓦片 URL 模板 */
export const OFFLINE_TILE_URL = "/offline_tiles/{z}/{x}/{y}.jpg";

/** 瓦片加载失败时的 1px 透明占位图（与态势地图一致） */
export const OFFLINE_TILE_ERROR_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMBAQDJ/pLvAAAAAElFTkSuQmCC";

/** 全球国界 GeoJSON */
export const WORLD_GEOJSON_URL = "/world.geojson";

/** 国界默认描边样式（与 Map.vue STYLE_DEFAULT 一致） */
export const WORLD_BOUNDARY_STYLE: L.PathOptions = {
  color: "#373737",
  weight: 0.5,
  fillColor: "transparent",
  fillOpacity: 0,
  opacity: 1,
};

/**
 * 创建离线瓦片图层（未 addTo，由调用方决定挂载时机）。
 * @returns Leaflet 瓦片图层实例
 */
export function createOfflineTileLayer(): L.TileLayer {
  return L.tileLayer(OFFLINE_TILE_URL, {
    minZoom: 3,
    maxZoom: 12,
    minNativeZoom: 4,
    maxNativeZoom: 8,
    attribution: "© Esri — 离线瓦片（中东）| 边界数据 © OpenStreetMap",
    errorTileUrl: OFFLINE_TILE_ERROR_DATA_URL,
    className: "offline-tile-layer",
  });
}

/**
 * 将离线瓦片图层加入地图。
 * @param map 目标地图
 * @returns 已挂载的瓦片图层
 */
export function attachOfflineTileLayer(map: L.Map): L.TileLayer {
  const layer = createOfflineTileLayer();
  layer.addTo(map);
  return layer;
}

/**
 * 从 public/world.geojson 加载全球边界并叠加到地图（只读展示，无点击选中）。
 * @param map 目标地图
 * @returns GeoJSON 图层
 * @throws 请求失败或 JSON 无效时抛出错误
 */
export async function attachWorldGeoJsonLayer(map: L.Map): Promise<L.GeoJSON> {
  const res = await fetch(WORLD_GEOJSON_URL);
  if (!res.ok) {
    throw new Error(
      `attachWorldGeoJsonLayer: HTTP ${res.status} ${res.statusText} (${WORLD_GEOJSON_URL})`,
    );
  }
  const geoData: GeoJSON.GeoJsonObject = await res.json();
  return L.geoJSON(geoData, {
    style: () => WORLD_BOUNDARY_STYLE,
    interactive: false,
  }).addTo(map);
}

/**
 * 判断 WGS84 外接矩形是否可用于 Leaflet fitBounds。
 */
export function isValidScopeBBox(bbox: BattlefieldScopeBBox | null | undefined): bbox is BattlefieldScopeBBox {
  if (!bbox) return false;
  const { south, west, north, east } = bbox;
  const nums = [south, west, north, east];
  if (!nums.every((n) => typeof n === "number" && Number.isFinite(n))) return false;
  return south < north && west < east;
}

/**
 * 创建战场管理用 Leaflet 地图，并设置与态势监控一致的初始视角（避免未 setView 时 fitBounds 内部读不到 zoom 范围）。
 */
export function createBattlefieldLeafletMap(
  container: HTMLElement,
  options?: L.MapOptions,
): L.Map {
  return L.map(container, {
    minZoom: 3,
    maxZoom: 12,
    worldCopyJump: true,
    zoomControl: true,
    attributionControl: true,
    ...options,
  }).setView(BATTLEFIELD_MAP_DEFAULT_VIEW, BATTLEFIELD_MAP_DEFAULT_ZOOM);
}