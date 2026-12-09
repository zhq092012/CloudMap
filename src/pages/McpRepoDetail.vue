<script setup lang="ts">
import { onMounted, reactive, ref, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import { Close, Plus } from "@element-plus/icons-vue";
import * as api from "@/agents-hub/api";
import type { McpAdminServerUpsert, McpAdminServerView } from "@/agents-hub/types";
import { useAgentHubStore } from "@/agents-hub/store";

const route = useRoute();
const router = useRouter();
const store = useAgentHubStore();

const isCreate = computed(() => route.params.id === "new");
const initialId = computed(() => String(route.params.id ?? ""));

// -----------------------------------------------------------------
//  Form state — structured key-value rows, no JSON textareas.
// -----------------------------------------------------------------
interface HeaderRow { key: string; value: string; secret: boolean; }
interface EnvRow { key: string; value: string; }
interface QueryRow { key: string; value: string; }
interface ToolParamRow { key: string; value: string; }
interface ToolDefaultRow { toolName: string; params: ToolParamRow[]; }

const form = reactive({
  id: isCreate.value ? "" : initialId.value,
  name: "",
  description: "",
  transport: "http" as string,
  url: "",
  command: "",
  argsText: "",
  readOnlyToolsText: "",
  enabled: true,
  headerRows: [] as HeaderRow[],
  envRows: [] as EnvRow[],
  queryParamRows: [] as QueryRow[],
  toolDefaultRows: [] as ToolDefaultRow[],
});

// -----------------------------------------------------------------
//  Conversion helpers (module-level, pure).
// -----------------------------------------------------------------
const SECRET_KEY_RE = /auth|token|key|secret/i;

function headersToRows(h?: Record<string, string> | null): HeaderRow[] {
  if (!h) return [];
  return Object.entries(h).map(([key, value]) => ({
    key,
    value,
    secret: SECRET_KEY_RE.test(key),
  }));
}
function rowsToHeaders(rows: HeaderRow[]): Record<string, string> | null {
  const out: Record<string, string> = {};
  for (const r of rows) if (r.key.trim()) out[r.key.trim()] = r.value;
  return Object.keys(out).length ? out : null;
}
// generic helper for env / query-params rows (both are {key,value})
function mapFromSimpleRows<T extends { key: string; value: string }>(rows: T[]): Record<string, string> | null {
  const out: Record<string, string> = {};
  for (const r of rows) if (r.key.trim()) out[r.key.trim()] = r.value;
  return Object.keys(out).length ? out : null;
}
function simpleRowsFromMap<T extends { key: string; value: string }>(
  m?: Record<string, string> | null,
): T[] {
  if (!m) return [];
  return Object.entries(m).map(([key, value]) => ({ key, value })) as T[];
}

function argsToText(a?: string[] | null): string {
  return a ? a.join("\n") : "";
}
function textToArgs(t: string): string[] {
  return t.split("\n").map((s) => s.trim()).filter(Boolean);
}

// readOnlyTools — comma/space-separated text ↔ array
function readOnlyToolsToText(t?: string[] | null): string {
  return t ? t.join(", ") : "";
}
function textToReadOnlyTools(t: string): string[] | null {
  const arr = t.split(",").map(s => s.trim()).filter(Boolean);
  return arr.length ? arr : null;
}

function safeJsonParse(s: string): unknown {
  try { return JSON.parse(s); } catch { return {}; }
}
function toolDefaultsToRows(td?: Record<string, unknown> | null): ToolDefaultRow[] {
  if (!td) return [];
  return Object.entries(td).map(([toolName, params]) => ({
    toolName,
    params:
      params && typeof params === "object" && !Array.isArray(params)
        ? Object.entries(params as Record<string, unknown>).map(([key, value]) => ({
            key,
            value: typeof value === "string" ? value : JSON.stringify(value),
          }))
        : [],
  }));
}
function rowsToToolDefaults(rows: ToolDefaultRow[]): Record<string, unknown> | null {
  const out: Record<string, unknown> = {};
  for (const r of rows) {
    if (!r.toolName.trim()) continue;
    const inner: Record<string, unknown> = {};
    for (const p of r.params) {
      if (!p.key.trim()) continue;
      const trimmed = p.value.trim();
      inner[p.key.trim()] =
        trimmed.startsWith("{") || trimmed.startsWith("[") ? safeJsonParse(trimmed) : trimmed;
    }
    out[r.toolName.trim()] = inner;
  }
  return Object.keys(out).length ? out : null;
}

// -----------------------------------------------------------------
//  Validation (row-level, not JSON.parse).
// -----------------------------------------------------------------
const idErr = ref("");
const nameErr = ref("");
const urlErr = ref("");
const commandErr = ref("");
const headersErr = ref("");
const envErr = ref("");
const queryParamsErr = ref("");
const toolDefaultsErr = ref("");

const ID_RE = /^[a-z0-9_-]+$/;

function clearFieldErrs() {
  idErr.value = "";
  nameErr.value = "";
  urlErr.value = "";
  commandErr.value = "";
  headersErr.value = "";
  envErr.value = "";
  queryParamsErr.value = "";
  toolDefaultsErr.value = "";
}

function validateUniqueKeyRows<T extends { key?: string; toolName?: string }>(
  rows: T[],
  keyFn: (r: T) => string,
  label: string,
): string {
  const seen = new Set<string>();
  for (const r of rows) {
    const k = keyFn(r);
    if (!k.trim()) return `${label} 名称不能为空`;
    if (seen.has(k)) return `${label} 名称重复：${k}`;
    seen.add(k);
  }
  return "";
}

function validateForm(): boolean {
  clearFieldErrs();
  let ok = true;

  if (isCreate.value) {
    if (!form.id.trim()) { idErr.value = "ID 必填"; ok = false; }
    else if (!ID_RE.test(form.id.trim())) { idErr.value = "只允许小写字母、数字、下划线、短横（[a-z0-9_-]+）"; ok = false; }
  }
  if (!form.name.trim()) { nameErr.value = "名称必填"; ok = false; }

  const isStdio = form.transport === "stdio";
  if (!isStdio) {
    if (!form.url.trim()) { urlErr.value = "URL 必填"; ok = false; }
  } else if (!form.command.trim()) {
    commandErr.value = "Command 必填"; ok = false;
  }

  // headers — http/sse only
  if (!isStdio && form.headerRows.length > 0) {
    const e = validateUniqueKeyRows(form.headerRows, (r) => r.key, "Header");
    if (e) { headersErr.value = e; ok = false; }
  }
  // env — stdio only
  if (isStdio && form.envRows.length > 0) {
    const e = validateUniqueKeyRows(form.envRows, (r) => r.key, "环境变量");
    if (e) { envErr.value = e; ok = false; }
  }
  // query params — http/sse only
  if (!isStdio && form.queryParamRows.length > 0) {
    const e = validateUniqueKeyRows(form.queryParamRows, (r) => r.key, "查询参数");
    if (e) { queryParamsErr.value = e; ok = false; }
  }
  // tool defaults — unique tool names
  if (form.toolDefaultRows.length > 0) {
    const e = validateUniqueKeyRows(form.toolDefaultRows, (r) => r.toolName, "工具");
    if (e) { toolDefaultsErr.value = e; ok = false; }
  }
  return ok;
}

// -----------------------------------------------------------------
//  Body construction + fill.
// -----------------------------------------------------------------
function buildBody(): McpAdminServerUpsert {
  const isStdio = form.transport === "stdio";
  const isHttp = !isStdio;
  return {
    name: form.name.trim(),
    description: form.description?.trim() || undefined,
    transport: form.transport,
    url: isHttp ? form.url.trim() || undefined : undefined,
    command: isStdio ? form.command.trim() || undefined : undefined,
    args: isStdio ? textToArgs(form.argsText) : undefined,
    env: isStdio ? mapFromSimpleRows(form.envRows) : undefined,
    headers: isHttp ? rowsToHeaders(form.headerRows) : undefined,
    queryParams: isHttp ? mapFromSimpleRows(form.queryParamRows) : undefined,
    toolDefaults: rowsToToolDefaults(form.toolDefaultRows),
    readOnlyTools: textToReadOnlyTools(form.readOnlyToolsText),
    enabled: form.enabled,
  };
}

function fillFromRow(row: McpAdminServerView) {
  form.id = row.id;
  form.name = row.name;
  form.description = row.description ?? "";
  form.transport = row.transport;
  form.url = row.url ?? "";
  form.command = row.command ?? "";
  form.enabled = !!row.enabled;
  form.headerRows = headersToRows(row.headers);
  form.envRows = simpleRowsFromMap<EnvRow>(row.env);
  form.queryParamRows = simpleRowsFromMap<QueryRow>(row.queryParams);
  form.argsText = argsToText(row.args);
  form.toolDefaultRows = toolDefaultsToRows(row.toolDefaults);
  form.readOnlyToolsText = readOnlyToolsToText(row.readOnlyTools);
}

// -----------------------------------------------------------------
//  Page lifecycle + actions.
// -----------------------------------------------------------------
const probed = ref(false);
const admin = computed(() => store.isAdmin);
const detail = ref<McpAdminServerView | null>(null);
const detailLoading = ref(false);
const notFound = ref(false);
const err = ref("");
const deleting = ref(false);
const saving = ref(false);

function goBack() {
  if (window.history.state?.back) router.back();
  else router.push({ name: "McpRepo" });
}

async function loadDetail() {
  if (isCreate.value) { probed.value = true; return; }
  detailLoading.value = true;
  notFound.value = false;
  err.value = "";
  detail.value = null;
  form.url = "";
  form.command = "";
  form.argsText = "";
  form.readOnlyToolsText = "";
  form.headerRows = [];
  form.envRows = [];
  form.queryParamRows = [];
  form.toolDefaultRows = [];
  try {
    detail.value = await api.getAdminMcpServer(initialId.value);
    fillFromRow(detail.value);
  } catch (e) {
    const msg = (e as Error).message ?? String(e);
    if (/^404|not\.? found|does\.?not\.?exist/i.test(msg)) notFound.value = true;
    else err.value = msg;
  } finally {
    detailLoading.value = false;
    probed.value = true;
  }
}

async function doSave() {
  if (!validateForm()) { err.value = "请修正表单"; return; }
  saving.value = true;
  err.value = "";
  try {
    const body = buildBody();
    if (isCreate.value) {
      const created = await api.createAdminMcpServer({ ...body, id: form.id.trim() });
      ElMessage.success("已创建 MCP Server");
      router.push({ name: "McpRepoDetail", params: { id: created.id } });
    } else {
      const updated = await api.updateAdminMcpServer(initialId.value, body);
      ElMessage.success("已保存 MCP Server");
      detail.value = updated;
      fillFromRow(updated);
    }
  } catch (e) {
    err.value = (e as Error).message ?? "保存失败";
  } finally {
    saving.value = false;
  }
}

async function doDelete() {
  if (!detail.value) return;
  try {
    await ElMessageBox.confirm(
      `删除 MCP Server「${detail.value.name}」？此操作不可恢复。`,
      "确认删除",
      { type: "warning", confirmButtonText: "删除", cancelButtonText: "取消" },
    );
  } catch { return; }
  deleting.value = true;
  try {
    await api.deleteAdminMcpServer(initialId.value);
    ElMessage.success("已删除 MCP Server");
    router.push({ name: "McpRepo" });
  } catch (e) {
    err.value = (e as Error).message ?? "删除失败";
  } finally {
    deleting.value = false;
  }
}

onMounted(async () => {
  if (!store.me) await store.probe();
  await loadDetail();
});
</script>

<template>
  <div class="mcpd-page">
    <div v-if="!probed || !admin" class="mcpd-noauth">
      <div v-if="!probed" class="mcpd-noauth-caret">…</div>
      <div v-else class="mcpd-noauth-card">
        <p class="mcpd-noauth-title">无权限</p>
        <p class="mcpd-noauth-sub">需要管理员 (admin) 角色</p>
        <el-button @click="goBack">← 返回</el-button>
      </div>
    </div>

    <template v-else>
      <div class="mcpd-header">
        <el-button link @click="goBack">← 返回</el-button>
        <div class="mcpd-title">
          <h1 v-if="isCreate">新建 MCP Server</h1>
          <h1 v-else-if="notFound">MCP Server 不存在</h1>
          <h1 v-else-if="detailLoading">加载中…</h1>
          <h1 v-else>{{ detail?.name ?? initialId }}</h1>
        </div>
        <el-button v-if="!isCreate && detail" type="danger" size="small" :loading="deleting" @click="doDelete">删除</el-button>
      </div>

      <el-alert v-if="err" :title="err" type="error" :closable="true" @close="err = ''" class="mcpd-err" />

      <el-skeleton v-if="isCreate === false && detailLoading" :rows="5" />
      <div v-else-if="notFound" class="mcpd-empty">
        <p>该 MCP Server 可能已被删除，或链接已失效。</p>
        <el-button @click="goBack">返回列表</el-button>
      </div>

      <div v-else class="mcpd-form-wrap">
        <el-form label-position="top" @submit.prevent>
          <!-- 身份 -->
          <el-form-item :label="isCreate ? 'ID（不可修改，仅允许小写字母、数字、下划线、短横）' : 'ID（不可修改）'" :required="isCreate">
            <el-input v-model="form.id" :disabled="!isCreate || saving" :placeholder="isCreate ? 'e.g. stock-price' : ''" />
            <p v-if="idErr" class="mcpd-field-err">{{ idErr }}</p>
          </el-form-item>
          <el-form-item label="名称" required>
            <el-input v-model="form.name" :disabled="saving" placeholder="e.g. Stock Price" />
            <p v-if="nameErr" class="mcpd-field-err">{{ nameErr }}</p>
          </el-form-item>
          <el-form-item label="描述（可选）">
            <el-input v-model="form.description" type="textarea" :rows="2" :disabled="saving" placeholder="业务用途，可空" />
          </el-form-item>

          <!-- 连接 -->
          <el-divider content-position="left">连接</el-divider>
          <el-form-item label="传输协议" required>
            <el-select v-model="form.transport" :disabled="saving" style="min-width: 240px">
              <el-option label="stdio" value="stdio" />
              <el-option label="http（streamable-http）" value="http" />
              <el-option label="sse" value="sse" />
              <el-option label="streamable-http" value="streamable-http" />
            </el-select>
          </el-form-item>

          <template v-if="form.transport === 'stdio'">
            <el-form-item label="Command（stdio 必填）" required>
              <el-input v-model="form.command" :disabled="saving" placeholder="npx / node / 绝对路径" />
              <p v-if="commandErr" class="mcpd-field-err">{{ commandErr }}</p>
            </el-form-item>
            <el-form-item label="Args（每行一个，stdio）">
              <el-input v-model="form.argsText" type="textarea" :rows="3" :disabled="saving"
                placeholder="-y&#10;airtable-mcp-server&#10;--port=8080" />
            </el-form-item>
            <el-form-item label="Env Variables（stdio 子进程环境变量）">
              <div class="mcpd-rows">
                <div v-for="(r, i) in form.envRows" :key="'env' + i" class="mcpd-row">
                  <el-input v-model="r.key" placeholder="KEY" style="width:40%" :disabled="saving" />
                  <el-input v-model="r.value" placeholder="value" style="flex:1" :disabled="saving" />
                  <el-button :icon="Close" circle text :disabled="saving" @click="form.envRows.splice(i, 1)" />
                </div>
                <el-button size="small" :icon="Plus" :disabled="saving" @click="form.envRows.push({ key: '', value: '' })">+ 添加环境变量</el-button>
              </div>
              <p v-if="envErr" class="mcpd-field-err">{{ envErr }}</p>
            </el-form-item>
          </template>

          <template v-else>
            <el-form-item label="URL（http/sse/streamable-http 必填）" required>
              <el-input v-model="form.url" :disabled="saving" placeholder="https://mcp.example.com/mcp" />
              <p v-if="urlErr" class="mcpd-field-err">{{ urlErr }}</p>
            </el-form-item>
            <el-form-item label="Query Parameters（合并进请求 URL）">
              <div class="mcpd-rows">
                <div v-for="(r, i) in form.queryParamRows" :key="'q' + i" class="mcpd-row">
                  <el-input v-model="r.key" placeholder="key" style="width:40%" :disabled="saving" />
                  <el-input v-model="r.value" placeholder="value" style="flex:1" :disabled="saving" />
                  <el-button :icon="Close" circle text :disabled="saving" @click="form.queryParamRows.splice(i, 1)" />
                </div>
                <el-button size="small" :icon="Plus" :disabled="saving" @click="form.queryParamRows.push({ key: '', value: '' })">+ 添加查询参数</el-button>
              </div>
              <p v-if="queryParamsErr" class="mcpd-field-err">{{ queryParamsErr }}</p>
            </el-form-item>
          </template>

          <!-- 认证与头 -->
          <el-divider content-position="left">认证与请求头</el-divider>
          <el-form-item v-if="form.transport !== 'stdio'" label="Headers（每个 HTTP 请求附带）">
            <div class="mcpd-rows">
              <div v-for="(r, i) in form.headerRows" :key="'h' + i" class="mcpd-row">
                <el-input v-model="r.key" placeholder="Header 名称（如 X-Api-Key）" style="width:34%" :disabled="saving" />
                <el-input
                  v-model="r.value"
                  :type="r.secret ? 'password' : 'text'"
                  placeholder="值（支持 ${ENV_VAR}）"
                  style="flex:1"
                  :disabled="saving"
                />
                <el-checkbox v-model="r.secret" class="mcpd-secret" title="隐藏显示" :disabled="saving" />
                <el-button :icon="Close" circle text :disabled="saving" @click="form.headerRows.splice(i, 1)" />
              </div>
              <el-button size="small" :icon="Plus" :disabled="saving" @click="form.headerRows.push({ key: '', value: '', secret: false })">+ 添加请求头</el-button>
            </div>
            <p v-if="headersErr" class="mcpd-field-err">{{ headersErr }}</p>
          </el-form-item>

          <!-- 行为 -->
          <el-divider content-position="left">行为</el-divider>
          <el-form-item label="启用">
            <el-switch v-model="form.enabled" :disabled="saving" />
          </el-form-item>
          <el-form-item label="ReadOnly Tools（逗号分隔，跳过用户确认）">
            <el-input
              v-model="form.readOnlyToolsText"
              :disabled="saving"
              placeholder="ai_query, get_schema（这些工具调用时不弹确认框）"
            />
            <p class="mcpd-field-hint">
              只填工具名，不填参数。适用于纯查询类工具——MCP server 未声明 readOnlyHint 时，
              agent 调用会等待用户确认导致无法返回结果。
            </p>
          </el-form-item>
          <el-form-item label="工具默认参数（可选，按工具覆盖）">
            <div v-for="(tr, ti) in form.toolDefaultRows" :key="'t' + ti" class="mcpd-tool-box">
              <div class="mcpd-tool-head">
                <span class="mcpd-tool-label">工具</span>
                <el-input v-model="tr.toolName" placeholder="e.g. query_stock" style="flex:1" :disabled="saving" />
                <el-button :icon="Close" circle text :disabled="saving" @click="form.toolDefaultRows.splice(ti, 1)" />
              </div>
              <div class="mcpd-rows mcpd-params">
                <div v-for="(p, pi) in tr.params" :key="'p' + pi" class="mcpd-row">
                  <el-input v-model="p.key" placeholder="参数名" style="width:40%" :disabled="saving" />
                  <el-input v-model="p.value" placeholder='值 或 {"json":...}' style="flex:1" :disabled="saving" />
                  <el-button :icon="Close" circle text :disabled="saving" @click="tr.params.splice(pi, 1)" />
                </div>
                <el-button size="small" link :icon="Plus" :disabled="saving" @click="tr.params.push({ key: '', value: '' })">+ 添加参数</el-button>
              </div>
            </div>
            <el-button size="small" :icon="Plus" :disabled="saving" @click="form.toolDefaultRows.push({ toolName: '', params: [] })">+ 添加工具</el-button>
            <p v-if="toolDefaultsErr" class="mcpd-field-err">{{ toolDefaultsErr }}</p>
          </el-form-item>
        </el-form>

        <div class="mcpd-actions">
          <el-button @click="goBack" :disabled="saving">取消</el-button>
          <el-button type="primary" :loading="saving" @click="doSave">
            {{ isCreate ? '创建' : '保存' }}
          </el-button>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.mcpd-page { padding: 24px; }
.mcpd-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.mcpd-header h1 { font-size: 1.3rem; color: #f3f4f6; margin: 0; }
.mcpd-title { flex: 1; text-align: center; }
.mcpd-err { margin-bottom: 12px; }
.mcpd-empty { color: #6b7280; font-size: 0.9rem; padding: 48px 0; text-align: center; display: flex; flex-direction: column; gap: 16px; align-items: center; }
.mcpd-noauth { min-height: 60vh; display: flex; align-items: center; justify-content: center; }
.mcpd-noauth-caret { color: #6b7280; font-size: 1.2rem; }
.mcpd-noauth-card { padding: 48px 64px; background: #1a2332; border: 1px solid #2d3a4d; border-radius: 8px; text-align: center; display: flex; flex-direction: column; gap: 12px; align-items: center; }
.mcpd-noauth-title { font-size: 1rem; font-weight: 600; color: #cbd5e1; margin: 0; }
.mcpd-noauth-sub { font-size: 0.82rem; color: #6b7280; margin: 0; }
.mcpd-form-wrap { border: 1px solid #374151; border-radius: 8px; padding: 20px 24px; max-width: 760px; }
.mcpd-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; padding-top: 14px; border-top: 1px solid #374151; }
.mcpd-field-err { margin: 4px 0 0; font-size: 0.72rem; color: #f87171; }

/* key-value rows */
.mcpd-rows { display: flex; flex-direction: column; gap: 8px; width: 100%; }
.mcpd-row { display: flex; align-items: center; gap: 8px; }
.mcpd-row :deep(.el-button--text) { padding: 0; }
.mcpd-secret { margin: 0 2px; padding-left: 2px; }

/* tool default boxes */
.mcpd-tool-box {
  width: 100%;
  border: 1px solid #374151;
  border-radius: 8px;
  padding: 12px 14px;
  margin-bottom: 8px;
  background: #111827;
}
.mcpd-tool-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.mcpd-tool-label { width: 36px; flex: none; color: #9ca3af; font-size: 12px; }
.mcpd-params { margin-top: 4px; }
</style>
