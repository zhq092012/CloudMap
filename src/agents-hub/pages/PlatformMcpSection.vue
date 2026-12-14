<template>
  <!-- entire component hidden when 404 (global agent) — parent will detect via v-if anyway;
       but the component ALSO short-circuits itself if fetch returns 404. -->
  <div v-if="visible" class="pm-wrap">
    <div class="pm-banner">
      <span class="pm-banner-title">Active MCP</span>
      <span class="pm-banner-sub">由平台管理员统一维护 · 勾选即参与本 agent 的工具列表</span>
    </div>

    <div v-if="err" class="pm-err">⚠ {{ err }}</div>
    <div v-else-if="loading && items.length === 0" class="pm-loading">加载中…</div>
    <div v-else-if="!loading && items.length === 0" class="pm-empty">暂无 Active MCP Server。</div>
    <div v-else class="pm-list">
      <div v-for="row in items" :key="row.id"
        class="pm-row"
        :class="{ 'pm-row--checked': row.checked }">
        <label class="pm-check" :class="{ 'is-disabled': !canEdit }">
          <input
            type="checkbox"
            :checked="row.checked"
            :disabled="!canEdit"
            @change="toggle(row)"
          />
        </label>
        <div class="pm-main">
          <div class="pm-title">
            <span class="pm-name">{{ row.name }}</span>
            <span class="pm-tag" :class="`pm-tag-${transportClass(row.transport)}`">{{ row.transport }}</span>
            <span v-if="!row.enabled" class="pm-tag pm-tag-off">OFF</span>
            <span v-if="row.checked" class="pm-tag pm-tag-checked">已启用</span>
          </div>
          <p v-if="row.description" class="pm-desc">{{ row.description }}</p>
          <div v-if="row.checked && urlHint(row)" class="pm-url-hint" :title="urlFull(row)">
            <code>{{ urlHint(row) }}</code>
          </div>
          <ul v-if="row.toolDefaults && Object.keys(row.toolDefaults).length > 0" class="pm-defaults">
            <li v-for="(val, key) in row.toolDefaults" :key="key" class="pm-default-item">
              <code>{{ key }}: {{ formatVal(val) }}</code>
            </li>
          </ul>
          <!-- 勾选后选择「使用哪个 API」：执行前预取工具（只读），随勾选一起保存 -->
          <div v-if="row.checked" class="pm-prefetch">
            <div class="pm-prefetch-label">使用 API（执行前预取）</div>
            <div class="pm-prefetch-row">
              <select
                class="pm-select"
                :value="row.prefetchTool ?? ''"
                :disabled="!canEdit"
                @change="setPrefetchTool(row, $event)"
              >
                <option value="">不预取（由模型按需调用）</option>
                <option v-for="t in row.readOnlyTools ?? []" :key="t" :value="t">{{ t }}</option>
                <option
                  v-if="row.prefetchTool && !(row.readOnlyTools ?? []).includes(row.prefetchTool)"
                  :key="`stale-${row.prefetchTool}`"
                  :value="row.prefetchTool"
                >{{ row.prefetchTool }}（已从只读清单移除）</option>
              </select>
              <span v-if="!(row.readOnlyTools ?? []).length" class="pm-prefetch-warn">
                该服务未声明只读工具，请到 MCP 仓库配置
              </span>
              <span v-else class="pm-prefetch-hint">每次调用 agent 前自动查询并注入上下文</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';
import { getAgentPlatformMcp, patchAgentMcpServerRefs } from '../api';
import type { PlatformMcpServerView } from '../types';

const props = defineProps<{
  agentId: string;
  canEdit: boolean;
}>();
const emit = defineEmits<{ (e: 'change'): void }>();

const items = ref<PlatformMcpServerView[]>([]);
const loading = ref(false);
const visible = ref(true);   // false on 404
const err = ref('');

// last-flushed snapshot (for no-op detection + rollback)
const lastFlushedIds = ref<Set<string>>(new Set());
const lastFlushedPrefetch = ref<Record<string, string>>({});

let pendingTimer: ReturnType<typeof setTimeout> | null = null;

/** 当前已勾选 server 的预取工具配置（只提交已勾选且选了只读工具的 server）。 */
function collectPrefetch(rows: PlatformMcpServerView[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of rows) {
    if (s.checked && s.prefetchTool && (s.readOnlyTools ?? []).includes(s.prefetchTool)) {
      out[s.id] = s.prefetchTool;
    }
  }
  return out;
}

function samePrefetch(a: Record<string, string>, b: Record<string, string>): boolean {
  const ak = Object.keys(a);
  const bk = Object.keys(b);
  return ak.length === bk.length && ak.every(k => a[k] === b[k]);
}

async function load() {
  loading.value = true;
  err.value = '';
  visible.value = true;
  items.value = [];
  try {
    const data = await getAgentPlatformMcp(props.agentId);
    items.value = data;
    lastFlushedIds.value = new Set(data.filter(s => s.checked).map(s => s.id));
    lastFlushedPrefetch.value = collectPrefetch(data);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    // 404 means the agent is global (or unresolvable) — silent
    if (/404|not.? found|does.?not.?exist/i.test(msg)) {
      visible.value = false;
    } else {
      err.value = msg;
    }
  } finally {
    loading.value = false;
  }
}

function toggle(row: PlatformMcpServerView) {
  if (!props.canEdit) return;
  // optimistic flip
  const idx = items.value.findIndex(r => r.id === row.id);
  if (idx === -1) return;
  const next = [...items.value];
  next[idx] = { ...next[idx], checked: !row.checked };
  items.value = next;
  scheduleFlush();
}

/** 选择该 MCP server 执行前预取使用的 API（只读工具）；空串表示不预取。 */
function setPrefetchTool(row: PlatformMcpServerView, event: Event) {
  if (!props.canEdit) return;
  const tool = (event.target as HTMLSelectElement).value || null;
  const idx = items.value.findIndex(r => r.id === row.id);
  if (idx === -1) return;
  const next = [...items.value];
  next[idx] = { ...next[idx], prefetchTool: tool };
  items.value = next;
  scheduleFlush();
}

function scheduleFlush() {
  if (pendingTimer) clearTimeout(pendingTimer);
  pendingTimer = setTimeout(flush, 600);
}

async function flush() {
  if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = null; }
  const currentIds = items.value.filter(s => s.checked).map(s => s.id);
  const currentSet = new Set(currentIds);
  const currentPrefetch = collectPrefetch(items.value);
  // no-op? (length equality between two sets implies full set equality,
  // so `current ⊆ last` + equal lengths ⇒ `current === last` ⇒ `last ⊆ current`)
  const isNoop =
    currentIds.length === lastFlushedIds.value.size &&
    [...currentIds].every(id => lastFlushedIds.value.has(id)) &&
    samePrefetch(currentPrefetch, lastFlushedPrefetch.value);
  if (isNoop) return;
  try {
    await patchAgentMcpServerRefs(props.agentId, currentIds, currentPrefetch);
    lastFlushedIds.value = currentSet;
    lastFlushedPrefetch.value = currentPrefetch;
    emit('change');
  } catch (e: unknown) {
    // rollback: reset checked + prefetchTool from lastFlushed snapshot
    const prev = lastFlushedIds.value;
    const prevPrefetch = lastFlushedPrefetch.value;
    items.value = items.value.map(s => ({
      ...s,
      checked: prev.has(s.id),
      prefetchTool: prevPrefetch[s.id] ?? null,
    }));
    err.value = e instanceof Error ? e.message : '保存勾选失败';
  }
}

/** Long URLs get "…" tail — hover shows full via title attr. */
function urlHint(row: PlatformMcpServerView): string {
  const raw = row.url ?? row.command ?? '';
  if (!raw) return '';
  return raw.length > 60 ? raw.slice(0, 57) + '…' : raw;
}
function urlFull(row: PlatformMcpServerView): string {
  return row.url ?? row.command ?? '';
}

function transportClass(t: string): string {
  switch (t) {
    case 'stdio': return 'blue';
    case 'sse': return 'purple';
    case 'http': return 'green';
    case 'streamable-http': return 'orange';
    default: return 'blue';
  }
}

function formatVal(v: unknown): string {
  if (v == null) return '';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

watch(() => props.agentId, (newId, oldId) => {
  if (newId && newId !== oldId) {
    items.value = [];
    lastFlushedIds.value = new Set();
    lastFlushedPrefetch.value = {};
    visible.value = true;
    load();
  }
});

onMounted(load);
onBeforeUnmount(() => {
  if (pendingTimer) clearTimeout(pendingTimer);
});
</script>

<style scoped lang="scss">
@use "../styles/tokens" as *;

.pm-wrap {
  padding: 0 22px 16px;
  border-bottom: 1px solid $border;
  background: $bg-root;
}

.pm-banner {
  padding: 10px 0 8px;
  display: flex;
  align-items: baseline;
  gap: 10px;

  &-title {
    font-size: 12px;
    font-weight: 700;
    color: $text-2;
    letter-spacing: 0.02em;
  }
  &-sub {
    font-size: 11.5px;
    color: $text-3;
  }
}

.pm-err {
  margin-top: 8px;
  padding: 8px 12px;
  border: 1px solid $red-line;
  background: $red-soft;
  border-radius: $radius-sm;
  color: $red;
  font-size: 12px;
  line-height: 1.6;
}

.pm-loading,
.pm-empty {
  padding: 18px 4px;
  font-size: 12px;
  color: $text-3;
}

.pm-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}

.pm-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid $border;
  background: $bg-panel;
  border-radius: $radius-md;

  &--checked {
    border-color: $accent-line;
    background: $accent-soft;
  }
}

.pm-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 22px;
  height: 22px;
  margin-top: 1px;
  cursor: pointer;

  input[type='checkbox'] {
    accent-color: $accent;
    margin: 0;
  }

  &.is-disabled {
    cursor: not-allowed;
    opacity: 0.55;
  }
}

.pm-main {
  flex: 1;
  min-width: 0;
}

.pm-title {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.pm-name {
  font-size: 13px;
  font-weight: 600;
  color: $text;
}

.pm-tag {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 9999px;
  font-size: 10.5px;
  font-weight: 600;
  border: 1px solid $border;
  background: $bg-sunken;
  color: $text-2;

  &-blue { color: #93c5fd; background: rgba(59, 130, 246, 0.12); border-color: $accent-line; }
  &-purple { color: #c4b5fd; background: rgba(167, 139, 250, 0.12); border-color: $border-strong; }
  &-green { color: #34d399; background: rgba(16, 185, 129, 0.12); border-color: $green-line; }
  &-orange { color: #fbbf24; background: rgba(245, 158, 11, 0.12); border-color: $orange-line; }
  &-off {
    color: $text-4;
    background: $bg-panel;
    font-weight: 700;
  }
  &-checked {
    color: $accent-text;
    background: $accent-soft;
    border-color: $accent-line;
  }
}

.pm-desc {
  margin: 6px 0 0;
  font-size: 12px;
  color: $text-3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pm-url-hint {
  margin: 6px 0 0;
  font-size: 11px;
  color: $text-3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  code {
    font-family: ui-monospace, SFMono-Regular, monospace;
    color: $accent-text;
  }
}

.pm-defaults {
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pm-default-item {
  background: $bg-sunken;
  border: 1px solid $border;
  border-radius: $radius-sm;
  padding: 2px 8px;
  font-size: 11px;
  color: $text-2;
  code {
    font-family: ui-monospace, SFMono-Regular, monospace;
    color: $accent-text;
  }
}

.pm-prefetch {
  margin-top: 9px;
  padding: 9px 10px;
  border: 1px solid $accent-line;
  border-radius: $radius-sm;
  background: rgba(59, 130, 246, 0.06);
}

.pm-prefetch-label {
  font-size: 11.5px;
  font-weight: 600;
  color: $text-2;
  margin-bottom: 6px;
}

.pm-prefetch-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.pm-select {
  min-width: 210px;
  max-width: 100%;
  height: 28px;
  padding: 0 8px;
  border: 1px solid $border-strong;
  border-radius: $radius-sm;
  background: $bg-sunken;
  color: $text;
  font-size: 12px;
  font-family: ui-monospace, SFMono-Regular, monospace;
  cursor: pointer;

  &:focus { outline: none; border-color: $accent-line; }
  &:disabled { cursor: not-allowed; opacity: 0.55; }

  option { background: $bg-panel; color: $text; }
}

.pm-prefetch-hint {
  font-size: 11px;
  color: $text-3;
}

.pm-prefetch-warn {
  font-size: 11px;
  color: $orange-text;
}
</style>
