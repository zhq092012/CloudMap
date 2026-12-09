<template>
  <!-- Leaflet 战场范围示意：绑定 WGS84 外接矩形 -->
  <div ref="mapRoot" class="bf-scope-map" />
</template>

<script setup lang="ts">
/**
 * 战场管理 — 战场范围二维地图（Leaflet）。
 * 读 props.bbox，绘制矩形并 fitBounds；不写 store，由父组件传入范围。
 */
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { BattlefieldScopeBBox } from "@/types/battlefieldManagement";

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

function boundsFromBbox(bbox: BattlefieldScopeBBox): L.LatLngBoundsExpression {
  return [
    [bbox.south, bbox.west],
    [bbox.north, bbox.east],
  ];
}

function syncRectangle() {
  if (!map) return;
  if (rectangle) {
    rectangle.remove();
    rectangle = null;
  }
  const { bbox } = props;
  if (!bbox) {
    map.setView([30, 45], 3);
    return;
  }
  const bounds = boundsFromBbox(bbox);
  rectangle = L.rectangle(bounds, {
    color: "#3b82f6",
    weight: 2,
    fillColor: "#3b82f6",
    fillOpacity: 0.12,
  }).addTo(map);
  map.fitBounds(bounds, { padding: [16, 16] });
}

function initMap() {
  if (!mapRoot.value || map) return;
  map = L.map(mapRoot.value, {
    zoomControl: true,
    attributionControl: true,
    dragging: props.interactive,
    scrollWheelZoom: props.interactive,
    doubleClickZoom: props.interactive,
  });
  tileLayer = L.tileLayer("/offline_tiles/{z}/{x}/{y}.jpg", {
    maxZoom: 8,
    minZoom: 3,
    attribution: "Offline tiles",
  });
  tileLayer.addTo(map);
  tileLayer.on("tileerror", () => {
    if (!map || !tileLayer) return;
    tileLayer.remove();
    tileLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: "&copy; OpenStreetMap",
    });
    tileLayer.addTo(map);
  });
  syncRectangle();
}

onMounted(() => {
  initMap();
});

onBeforeUnmount(() => {
  if (map) {
    map.remove();
    map = null;
  }
  rectangle = null;
  tileLayer = null;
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