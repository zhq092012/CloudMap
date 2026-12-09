<script setup lang="ts">
import { onMounted, ref, computed } from "vue";
import { useRouter } from "vue-router";
import { listAdminMcpServers } from "@/agents-hub/api";
import type { McpAdminServerView } from "@/agents-hub/types";
import { useAgentHubStore } from "@/agents-hub/store";

const router = useRouter();
const store = useAgentHubStore();

const probed = ref(false);
const admin = computed(() => store.isAdmin);
const servers = ref<McpAdminServerView[]>([]);
const loading = ref(false);
const err = ref("");

async function load() {
  loading.value = true;
  err.value = "";
  try {
    servers.value = await listAdminMcpServers();
  } catch (e) {
    err.value = (e as Error).message || "加载失败";
  } finally {
    loading.value = false;
  }
}

function goDetail(id: string) {
  router.push({ name: "McpRepoDetail", params: { id } });
}

function goCreate() {
  router.push({ name: "McpRepoDetail", params: { id: "new" } });
}

function transportColor(t: string): "blue" | "purple" | "green" | "orange" {
  switch (t) {
    case "stdio": return "blue";
    case "sse": return "purple";
    case "http": return "green";
    case "streamable-http": return "orange";
    default: return "blue";
  }
}

onMounted(async () => {
  if (!store.me) await store.probe();
  probed.value = true;
  if (!admin.value) return;
  await load();
});
</script>

<template>
  <div class="sk-page">
    <!-- cold-refresh caret -->
    <div v-if="!probed" class="sk-caret"><span>…</span></div>

    <!-- noauth card -->
    <div v-else-if="!admin" class="sk-noauth">
      <div class="sk-noauth-card">
        <p class="sk-noauth-title">无权限</p>
        <p class="sk-noauth-sub">需要管理员 (admin) 角色</p>
      </div>
    </div>

    <!-- logged-in admin: real list -->
    <template v-else>
      <div class="sk-header">
        <div>
          <h1>MCP 仓库</h1>
          <div class="sk-repo-subtitle">平台级 MCP Server 注册表</div>
        </div>
        <div class="sk-header-actions">
          <el-button type="primary" @click="goCreate">新建 MCP</el-button>
        </div>
      </div>

      <el-alert v-if="err" :title="err" type="error" :closable="true" @close="err = ''" class="sk-err" />

      <el-skeleton :loading="loading" :rows="3" />
      <div v-if="!loading && servers.length === 0 && !err" class="sk-empty">
        暂无 MCP Server。点击右上角「新建 MCP」创建，或等管理员 import。
      </div>

      <div v-if="!loading && servers.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div v-for="s in servers" :key="s.id" class="sk-card" @click="goDetail(s.id)">
          <div class="sk-card-name">{{ s.name }}</div>
          <div class="sk-card-meta">
            <span class="sk-transport-tag" :class="`tk-${transportColor(s.transport)}`">{{ s.transport }}</span>
            <span v-if="!s.enabled" class="sk-enabled-tag tk-disabled">OFF</span>
          </div>
          <div class="sk-card-foot">{{ s.referenceCount }} 个</div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.sk-page { padding: 24px; }
.sk-caret { display: flex; align-items: center; justify-content: center; min-height: 60vh; color: #6b7280; font-size: 1.2rem; }
.sk-noauth { min-height: 60vh; display: flex; align-items: center; justify-content: center; }
.sk-noauth-card { padding: 48px 64px; background: #1a2332; border: 1px solid #2d3a4d; border-radius: 8px; text-align: center; display: flex; flex-direction: column; gap: 12px; align-items: center; }
.sk-noauth-title { font-size: 1rem; font-weight: 600; color: #cbd5e1; margin: 0; }
.sk-noauth-sub { font-size: 0.82rem; color: #6b7280; margin: 0; }
.sk-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 16px; flex-wrap: wrap; }
.sk-header h1 { font-size: 1.4rem; color: #f3f4f6; margin: 0; }
.sk-repo-subtitle { font-size: 0.85rem; color: #9ca3af; margin-top: 4px; }
.sk-header-actions { display: flex; align-items: center; gap: 10px; }
.sk-err { margin-bottom: 12px; }
.sk-empty { color: #6b7280; font-size: 0.9rem; padding: 24px 0; text-align: center; }
.sk-card { padding: 12px 14px; background: #1f2937; border: 1px solid #374151; border-radius: 8px; cursor: pointer; transition: border-color 0.15s; }
.sk-card:hover { border-color: #60a5fa; }
.sk-card-name { font-size: 0.95rem; font-weight: 600; color: #f3f4f6; }
.sk-card-meta { display: flex; gap: 6px; margin-top: 6px; }
.sk-card-foot { margin-top: 8px; font-size: 0.72rem; color: #6b7280; }
.sk-transport-tag { display: inline-block; padding: 1px 7px; border-radius: 9999px; font-size: 0.68rem; font-weight: 600; letter-spacing: 0.04em; border: 1px solid; }
.tk-blue { color: #93c5fd; background: rgba(59, 130, 246, 0.12); border-color: #3d4d64; }
.tk-purple { color: #c4b5fd; background: rgba(167, 139, 250, 0.12); border-color: #3d4d64; }
.tk-green { color: #34d399; background: rgba(16, 185, 129, 0.12); border-color: #1f3d2e; }
.tk-orange { color: #fbbf24; background: rgba(245, 158, 11, 0.12); border-color: #3d3317; }
.sk-enabled-tag { display: inline-block; padding: 1px 7px; border-radius: 9999px; font-size: 0.68rem; font-weight: 700; }
.tk-disabled { color: #6b7280; background: #1a2332; border: 1px solid #2d3a4d; }
</style>
