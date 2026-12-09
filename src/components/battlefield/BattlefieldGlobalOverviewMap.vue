<template>
  <!-- 全球总览地图：offline_tiles + world.geojson + 各战场 bbox -->
  <div ref="mapRoot" class="bf-global-map" />
</template>

<script setup lang="ts">
/**
 * 全球总览弹窗内地图：配置同态势监控 Map.vue（public/offline_tiles、public/world.geojson）。
 */
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Battlefield, BattlefieldScopeBBox } from "@/types/battlefieldManagement";
import {
  attachOfflineTileLayer,
  attachWorldGeoJsonLayer,
  BATTLEFIELD_MAP_DEFAULT_VIEW,
  createBattlefieldLeafletMap,
  isValidScopeBBox,
} from "@/utils/leafletOfflineMap";

const props = defineProps<{
  /** 全部战场（使用 scope.bbox 绘制） */
  battlefields: Battlefield[];
}>();

const mapRoot = ref<HTMLElement | null>(null);
let map: L.Map | null = null;
let tileLayer: L.TileLayer | null = null;
let geoLayer: L.GeoJSON | null = null;
let rectangles: L.Rectangle[] = [];
let labels: L.Marker[] = [];

function boundsFromBbox(bbox: BattlefieldScopeBBox): L.LatLngBoundsExpression {
  return [
    [bbox.south, bbox.west],
    [bbox.north, bbox.east],
  ];
}

function centerOfBbox(bbox: BattlefieldScopeBBox): L.LatLngExpression {
  return [(bbox.south + bbox.north) / 2, (bbox.west + bbox.east) / 2];
}

function clearBattlefieldLayers() {
  rectangles.forEach((r) => r.remove());
  labels.forEach((m) => m.remove());
  rectangles = [];
  labels = [];
}

function renderBattlefields() {
  if (!map) return;
  clearBattlefieldLayers();
  const allBounds: L.LatLngBounds[] = [];

  for (const bf of props.battlefields) {
    const { bbox } = bf.scope;
    if (!isValidScopeBBox(bbox)) continue;
    const bounds = L.latLngBounds(
      [bbox.south, bbox.west],
      [bbox.north, bbox.east],
    );
    allBounds.push(bounds);
    const rect = L.rectangle(boundsFromBbox(bbox), {
      color: "#60a5fa",
      weight: 2,
      fillColor: "#3b82f6",
      fillOpacity: 0.15,
    }).addTo(map);
    rectangles.push(rect);

    const labelIcon = L.divIcon({
      className: "bf-global-map__label",
      html: `<span>${bf.name}</span>`,
    });
    const marker = L.marker(centerOfBbox(bbox), { icon: labelIcon, interactive: false }).addTo(map);
    labels.push(marker);
  }

  if (allBounds.length > 0) {
    let union = allBounds[0];
    for (let i = 1; i < allBounds.length; i += 1) {
      union = union.extend(allBounds[i]);
    }
    try {
      map.fitBounds(union, { padding: [24, 24], maxZoom: 8 });
    } catch (err) {
      console.error("[BattlefieldGlobalOverviewMap] fitBounds failed:", err);
      map.setView(BATTLEFIELD_MAP_DEFAULT_VIEW, 3);
    }
  }
}

async function initMap() {
  if (!mapRoot.value || map) return;
  await nextTick();
  map = createBattlefieldLeafletMap(mapRoot.value);
  tileLayer = attachOfflineTileLayer(map);
  geoLayer = await attachWorldGeoJsonLayer(map);
  await nextTick();
  map.whenReady(() => {
    map?.invalidateSize();
    renderBattlefields();
  });
}

onMounted(() => {
  initMap().catch((err) => {
    console.error("[BattlefieldGlobalOverviewMap] init failed:", err);
  });
});

onBeforeUnmount(() => {
  clearBattlefieldLayers();
  if (map) {
    map.remove();
    map = null;
  }
  tileLayer = null;
  geoLayer = null;
});

watch(
  () => props.battlefields,
  () => {
    renderBattlefields();
  },
  { deep: true },
);
</script>

<style scoped lang="scss">
@use "./battlefieldTokens.scss" as *;

.bf-global-map {
  width: 100%;
  height: 280px;
  overflow: hidden;
  background: #0b1220;
  border: 1px solid $bf-border;
  border-radius: 8px;

  :deep(.bf-global-map__label) {
    display: flex;
    justify-content: center;
    width: max-content !important;
    margin-left: -40px;
    font-size: 11px;
    color: #e5e7eb;
    white-space: nowrap;
    background: transparent;
    border: none;
  }

  :deep(.bf-global-map__label span) {
    padding: 2px 8px;
    background: rgba(15, 23, 42, 0.75);
    border: 1px solid rgba(96, 165, 250, 0.5);
    border-radius: 4px;
  }

  :deep(.leaflet-control-zoom a) {
    color: #cbd5e1 !important;
    background: #1a2332 !important;
    border-color: #2d3a4d !important;
  }

  :deep(.leaflet-control-attribution) {
    color: #6b7280 !important;
    background: rgba(17, 24, 39, 0.85) !important;
  }
}
</style>