<template>
  <div class="flex flex-col min-h-0 bg-[#0a0e17] max-h-[85vh]">
    <!-- tab bar -->
    <div class="flex shrink-0 border-b border-[#2d3a4d] bg-[#111827]">
      <button type="button" @click="tab = 'tools'"
        class="px-4 py-2.5 border-b-2 transition-colors text-[12.5px] font-medium flex items-center gap-2"
        :class="tab === 'tools' ? 'text-white border-[#3b82f6]' : 'text-[#9ca3af] border-transparent hover:text-[#cbd5e1]'">
        内置工具
        <span class="px-1.5 py-0.5 rounded-full text-[10px] bg-[#1a2332] border border-[#2d3a4d]">
          {{ builtinRows.length }}
        </span>
      </button>
      <button type="button" @click="tab = 'mcp'"
        class="px-4 py-2.5 border-b-2 transition-colors text-[12.5px] font-medium flex items-center gap-2"
        :class="tab === 'mcp' ? 'text-white border-[#3b82f6]' : 'text-[#9ca3af] border-transparent hover:text-[#cbd5e1]'">
        MCP 服务器
        <span class="px-1.5 py-0.5 rounded-full text-[10px] bg-[#1a2332] border border-[#2d3a4d]">
          {{ platformMcp.length }}
        </span>
      </button>
    </div>

    <!-- body -->
    <div class="flex-1 overflow-auto p-5 bg-[#0a0e17]">
      <div v-if="err" class="text-[#ef4444] text-[12.5px] mb-3">{{ err }}</div>
      <div v-if="loading" class="text-[#9ca3af]">Loading…</div>
      <template v-if="!loading">
        <!-- builtins: list + Add button / 启用中 tag -->
        <template v-if="tab === 'tools'">
          <template v-for="[group, items] in builtinGroups" :key="group">
            <div class="text-[10.5px] font-bold uppercase tracking-wider text-[#6b7280] mt-2 mb-1">{{ group }}</div>
            <div v-for="r in items" :key="r.id"
              class="flex items-start gap-3 bg-[#1a2332] border border-[#2d3a4d] rounded-lg p-3.5 mb-2">
              <div class="flex-1 min-w-0">
                <div class="font-semibold text-white text-[13px]">{{ r.id }}</div>
                <div v-if="r.description" class="text-[#9ca3af] text-[12.5px] mt-0.5 leading-relaxed">{{ r.description }}</div>
              </div>
              <button v-if="!enabledIds.has(r.id)" @click="addBuiltin(r.id)"
                :disabled="busyId === r.id"
                class="shrink-0 text-[12px] px-3 py-1.5 rounded border border-[#3b82f6]/60 text-[#93c5fd]
                  hover:bg-[#3b82f6]/10 disabled:opacity-50">
                {{ busyId === r.id ? '…' : '+ 添加' }}
              </button>
              <span v-else
                class="shrink-0 px-2 py-0.5 rounded-full text-[10.5px] font-semibold uppercase tracking-wider
                  bg-[rgba(16,185,129,0.12)] text-[#10b981] border border-[rgba(16,185,129,0.35)]">
                启用中
              </span>
            </div>
          </template>
          <div v-if="builtinRows.length === 0" class="text-[#9ca3af] text-[12.5px] p-4 text-center">暂无内置工具。</div>
        </template>

        <!-- platform MCP: list + 挂载 button / 已挂载 tag -->
        <template v-else>
          <div v-if="platformMcp.length === 0"
            class="text-[#9ca3af] text-[12.5px] p-4 text-center border border-dashed border-[#2d3a4d] rounded-lg">
            平台暂无已启用的 MCP 服务器。
          </div>
          <div v-for="r in platformMcp" :key="r.id"
            class="flex items-start gap-3 bg-[#1a2332] border border-[#2d3a4d] rounded-lg p-3.5 mb-2"
            :class="{ opacity: r.enabled ? 1 : 0.5 }">
            <div class="flex-1 min-w-0">
              <div class="font-semibold text-white text-[13px]">{{ r.name }}</div>
              <div v-if="r.description" class="text-[#9ca3af] text-[12.5px] mt-0.5 leading-relaxed">{{ r.description }}</div>
              <div v-if="r.url" class="text-[11.5px] text-[#6b7280] mt-1 truncate" :title="r.url">
                <code class="text-[#93c5fd]">{{ hintUrl(r) }}</code>
              </div>
              <div v-else-if="r.command" class="text-[11.5px] text-[#6b7280] mt-1 truncate" :title="r.command">
                <code class="text-[#c4b5fd]">{{ r.command }}</code>
              </div>
            </div>
            <button v-if="!r.checked && r.enabled" @click="addMcp(r.id)" :disabled="busyId === r.id"
              class="shrink-0 text-[12px] px-3 py-1.5 rounded border border-[#3b82f6]/60 text-[#93c5fd]
                hover:bg-[#3b82f6]/10 disabled:opacity-50">
              {{ busyId === r.id ? '…' : '+ 挂载' }}
            </button>
            <span v-else-if="r.checked"
              class="shrink-0 px-2 py-0.5 rounded-full text-[10.5px] font-semibold uppercase tracking-wider
                bg-[rgba(16,185,129,0.12)] text-[#10b981] border border-[rgba(16,185,129,0.35)]">
              已挂载
            </span>
            <span v-else
              class="shrink-0 px-2 py-0.5 rounded-full text-[10.5px] font-semibold uppercase tracking-wider
                bg-[#1a2332] text-[#6b7280] border border-[#2d3a4d]">
              未启用
            </span>
          </div>
        </template>
      </template>
    </div>

    <!-- status footer -->
    <div class="flex items-center gap-3 px-5 py-3 border-t border-[#2d3a4d]">
      <span class="flex-1 text-[12.5px] text-[#9ca3af]">
        {{ err ? `失败：${err}` : '添加/挂载 即时生效，下次新会话可用' }}
      </span>
      <span class="text-[12px] text-[#6b7280]">
        {{ tab === 'tools'
          ? `工具 ${enabledIds.size} / ${builtinRows.length} 已启用`
          : `MCP ${mcpCheckedCount} / ${platformMcp.length} 已挂载` }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import * as api from '../api';
import { sanitizePlatformMcpForConfig } from '../utils/toolsConfig';
import type { BuiltinToolInfo, PlatformMcpServerView, ToolsConfig } from '../types';

const props = defineProps<{ agentId: string }>();
const emit = defineEmits<{ saved: [] }>();

type Tab = 'tools' | 'mcp';
const tab = ref<Tab>('tools');

const loading = ref(true);
const err = ref<string | null>(null);
const busyId = ref<string | null>(null);
const builtinCatalog = ref<BuiltinToolInfo[]>([]);
const cfg = ref<ToolsConfig | null>(null);
const platformMcp = ref<PlatformMcpServerView[]>([]);

// ---------- tabs / groups / derived ----------
const builtinGroups = computed(() => {
  const order: string[] = [];
  const out = new Map<string, BuiltinToolInfo[]>();
  for (const b of builtinCatalog.value) {
    if (!out.has(b.group ?? 'Other')) {
      order.push(b.group ?? 'Other');
      out.set(b.group ?? 'Other', []);
    }
    out.get(b.group ?? 'Other')!.push(b);
  }
  return order.map(g => [g, out.get(g)!] as [string, BuiltinToolInfo[]]);
});
const builtinRows = computed(() => builtinCatalog.value);
const enabledIds = computed(() => {
  const c = cfg.value;
  const allow = c?.allow;
  const deny = new Set(c?.deny ?? []);
  const out = new Set<string>();
  for (const b of builtinCatalog.value) {
    const on = allow ? allow.includes(b.id) : !deny.has(b.id);
    if (on) out.add(b.id);
  }
  return out;
});
const mcpCheckedCount = computed(() => platformMcp.value.filter(s => s.checked).length);

function hintUrl(r: PlatformMcpServerView): string {
  const raw = r.url ?? '';
  return raw.length > 60 ? raw.slice(0, 57) + '…' : raw;
}

// ---------- builtins：点击 → sanitize → PUT ----------
async function addBuiltin(id: string) {
  busyId.value = id;
  err.value = null;
  try {
    const base: ToolsConfig = cfg.value ?? { allow: undefined, deny: undefined, mcpServers: {} };
    const next: ToolsConfig = {
      ...base,
      allow: [...(base.allow ?? [])],
      deny: [...(base.deny ?? [])],
      mcpServers: { ...(base.mcpServers ?? {}) },
    };
    if (next.allow !== undefined) {
      if (!next.allow.includes(id)) next.allow.push(id);
      next.deny = [];
    } else {
      const deny = new Set(next.deny);
      deny.delete(id);
      next.deny = Array.from(deny);
    }
    cfg.value = await api.saveConfig(props.agentId, await sanitizePlatformMcpForConfig(props.agentId, next));
    emit('saved');
  } catch (e) {
    err.value = e instanceof Error ? e.message : '保存失败';
  } finally {
    busyId.value = null;
  }
}

// ---------- platform MCP：点击 → PATCH refs（全量回写，PATCH 是 replacement） ----------
async function addMcp(id: string) {
  busyId.value = id;
  err.value = null;
  try {
    const next = Array.from(new Set([...platformMcp.value.filter(s => s.checked).map(s => s.id), id]));
    await api.patchAgentMcpServerRefs(props.agentId, next);
    platformMcp.value = await api.getAgentPlatformMcp(props.agentId); // 单次刷新
    emit('saved');
  } catch (e) {
    err.value = e instanceof Error ? e.message : '挂载失败';
  } finally {
    busyId.value = null;
  }
}

// ---------- load ----------
async function loadMcp() {
  try {
    platformMcp.value = await api.getAgentPlatformMcp(props.agentId);
  } catch {
    platformMcp.value = []; // global agent / 无 platform 区
  }
}

async function load() {
  loading.value = true;
  err.value = null;
  try {
    const [cat, c] = await Promise.all([
      api.fetchBuiltinCatalog(props.agentId),
      api.fetchConfig(props.agentId),
    ]);
    builtinCatalog.value = cat;
    cfg.value = c;
    await loadMcp();
  } catch (e) {
    err.value = e instanceof Error ? e.message : 'Failed';
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>
