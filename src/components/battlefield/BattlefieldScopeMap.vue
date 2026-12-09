<template>
  <!-- Leaflet 战场范围示意：离线瓦片 + world.geojson + WGS84 外接矩形 -->
  <div ref="mapRoot" class="bf-scope-map" />
</template>

<script setup lang="ts">
/**
 * 战场管理 — 战场范围二维地图（Leaflet）。
 * 底图与边界同态势监控 Map.vue：/offline_tiles、/world.geojson。
 */
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { BattlefieldScopeBBox } from "@/types/battlefieldManagement";
import {
  attachOfflineTileLayer,
  attachWorldGeoJsonLayer,
  BATTLEFIELD_MAP_DEFAULT_VIEW,
  BATTLEFIELD_MAP_DEFAULT_ZOOM,
  createBattlefieldLeafletMap,
  isValidScopeBBox,
} from "@/utils/leafletOfflineMap";

const props = withDefaults(
  defineProps<{
    /** WGS84 外接矩形；缺失时不绘制范围 */
    bbox?: BattlefieldScopeBBox | null;
    /** 地图是否可交互（弹窗内可关闭拖拽） */
    interactive?: boolean;
  }>(),
  {
    bbox: null,
    interactive: true,
  },
);

const mapRoot = ref<HTMLElement | null>(null);
let map: L.Map | null = null;
let rectangle: L.Rectangle | null = null;
let tileLayer: L.TileLayer | null = null;
let geoLayer: L.GeoJSON | null = null;
/** 组件已卸载时放弃异步 init，避免 Leaflet 向已移除的 DOM appendChild */
let disposed = false;

function boundsFromBbox(bbox: BattlefieldScopeBBox): L.LatLngBoundsExpression {
  return [
    [bbox.south, bbox.west],
    [bbox.north, bbox.east],
  ];
}

function resetView() {
  if (!map) return;
  map.setView(BATTLEFIELD_MAP_DEFAULT_VIEW, BATTLEFIELD_MAP_DEFAULT_ZOOM);
}

function syncRectangle() {
  if (!map) return;
  if (rectangle) {
    rectangle.remove();
    rectangle = null;
  }
  map.invalidateSize();
  const { bbox } = props;
  if (!isValidScopeBBox(bbox)) {
    resetView();
    return;
  }
  const bounds = boundsFromBbox(bbox);
  rectangle = L.rectangle(bounds, {
    color: "#3b82f6",
    weight: 2,
    fillColor: "#3b82f6",
    fillOpacity: 0.12,
  }).addTo(map);
  try {
    map.fitBounds(bounds, { padding: [16, 16], maxZoom: 10 });
  } catch (err) {
    console.error("[BattlefieldScopeMap] fitBounds failed, fallback setView:", err, bbox);
    resetView();
  }
}

function teardownMap() {
  if (map) {
    map.remove();
    map = null;
  }
  rectangle = null;
  tileLayer = null;
  geoLayer = null;
}

async function initMap() {
  if (!mapRoot.value || map || disposed) return;
  await nextTick();
  if (disposed || !mapRoot.value?.isConnected) return;
  map = createBattlefieldLeafletMap(mapRoot.value, {
    dragging: props.interactive,
    scrollWheelZoom: props.interactive,
    doubleClickZoom: props.interactive,
  });
  tileLayer = attachOfflineTileLayer(map);
  geoLayer = await attachWorldGeoJsonLayer(map);
  if (disposed || !mapRoot.value?.isConnected) {
    teardownMap();
    return;
  }
  await nextTick();
  map.whenReady(() => {
    if (!disposed) syncRectangle();
  });
}

onMounted(() => {
  disposed = false;
  initMap().catch((err) => {
    if (!disposed) {
      console.error("[BattlefieldScopeMap] init failed:", err);
    }
  });
});

onBeforeUnmount(() => {
  disposed = true;
  teardownMap();
});

watch(
  () => props.bbox,
  () => {
    syncRectangle();
  },
  { deep: true },
);
</script>

<style scoped lang="scss">
@use "./battlefieldTokens.scss" as *;

.bf-scope-map {
  width: 100%;
  height: 220px;
  border: 1px solid $bf-border;
  border-radius: 8px;
  overflow: hidden;
  background: $bf-panel;

  :deep(.leaflet-control-zoom a) {
    color: #cbd5e1 !important;
    background: #1a2332 !important;
    border-color: #2d3a4d !important;
  }

  :deep(.leaflet-control-zoom a:hover) {
    color: #93c5fd !important;
    background: #253141 !important;
  }

  :deep(.leaflet-control-attribution) {
    color: #6b7280 !important;
    background: rgba(17, 24, 39, 0.85) !important;
  }
}
</style>