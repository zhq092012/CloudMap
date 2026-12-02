<script setup lang="ts">
// ============================================================
// Ported from agentbuilder-main/frontend/src/components/SkillsWorkspacePanel.tsx
// Lists every workspace skill (marketplace-installed AND workspace-authored
// "custom" entries) so a refresh accurately reflects on-disk state. Each row
// carries an origin badge so users can tell at a glance which entries are local
// edits and which were pulled from a marketplace.
// ============================================================
import { ref, computed, watch, onMounted } from 'vue';
import * as api from '../api';
import type { WorkspaceSkillInfo, WorkspaceSkillDetail } from '../types';
import SkillResourceTree from '../components/SkillResourceTree.vue';

const props = defineProps<{
  agentId: string;
  refreshKey?: number;
}>();

const emit = defineEmits<{
  (e: 'change'): void;
  (e: 'request-browse'): void;
}>();

const skills = ref<WorkspaceSkillInfo[]>([]);
const selectedDir = ref<string | null>(null);
const detail = ref<WorkspaceSkillDetail | null>(null);
const draft = ref('');
const dirty = ref(false);
const error = ref<string | null>(null);
const busy = ref(false);

const selectedSkill = computed(
  () => skills.value.find((s) => s.dirName === selectedDir.value) ?? null,
);

async function refreshList() {
  if (!props.agentId) return;
  try {
    const list = await api.listWorkspaceSkills(props.agentId);
    skills.value = list;
    if (selectedDir.value && !list.some((s) => s.dirName === selectedDir.value)) {
      selectedDir.value = list.length > 0 ? list[0].dirName : null;
    } else if (!selectedDir.value && list.length > 0) {
      selectedDir.value = list[0].dirName;
    }
  } catch (e) {
    error.value = (e as Error).message;
  }
}

// Guards against a stale in-flight detail request overwriting a newer selection.
let loadSeq = 0;
async function loadDetail() {
  if (!selectedDir.value) {
    detail.value = null;
    draft.value = '';
    dirty.value = false;
    return;
  }
  const seq = ++loadSeq;
  try {
    const d = await api.getWorkspaceSkill(props.agentId, selectedDir.value);
    if (seq !== loadSeq) return;
    detail.value = d;
    draft.value = d.markdown;
    dirty.value = false;
  } catch (e) {
    if (seq !== loadSeq) return;
    error.value = (e as Error).message;
  }
}

watch(selectedDir, loadDetail);
watch(
  () => [props.agentId, props.refreshKey],
  () => refreshList(),
);
onMounted(refreshList);

function onDraftInput(value: string) {
  draft.value = value;
  dirty.value = value !== (detail.value?.markdown ?? '');
}

async function handleSave() {
  if (!selectedDir.value || !dirty.value) return;
  busy.value = true;
  error.value = null;
  try {
    await api.upsertWorkspaceSkill(props.agentId, selectedDir.value, draft.value);
    dirty.value = false;
    if (detail.value) detail.value = { ...detail.value, markdown: draft.value };
    await refreshList();
    emit('change');
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}

async function handleDelete() {
  if (!selectedDir.value) return;
  const isMarketplace = selectedSkill.value?.origin === 'marketplace';
  const verb = isMarketplace ? '卸载' : '删除';
  if (!window.confirm(`${verb}技能 "${selectedDir.value}"？将移除整个目录。`)) return;
  busy.value = true;
  error.value = null;
  try {
    await api.deleteWorkspaceSkill(props.agentId, selectedDir.value);
    selectedDir.value = null;
    await refreshList();
    emit('change');
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}

// Tree emits SKILL.md save — route to the same upsert path as the old textarea
function onTreeSkillMdSaved(content: string) {
  draft.value = content;
  if (detail.value) detail.value = { ...detail.value, markdown: content };
  // Trigger the standard save (no dirty check since content already matches)
  handleSave();
}

function onTreeSaved(_path: string) {
  // Resource saved via tree — no local cache to update
}
</script>

<template>
  <div class="flex h-full min-h-0 bg-[#0a0e17]">
    <!-- ---------- sidebar: installed skills ---------- -->
    <div class="w-[320px] flex-shrink-0 border-r border-[#2d3a4d] bg-[#111827] flex flex-col min-h-0">
      <div class="px-4 py-3.5 border-b border-[#2d3a4d] flex items-center justify-between gap-2">
        <span class="text-[12.5px] font-semibold text-white">
          已安装技能 ({{ skills.length }})
        </span>
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            :disabled="busy"
            class="px-3.5 py-1.5 rounded-lg border border-[#3d4d64] bg-[#1a2332] text-[#93c5fd] text-[12.5px] font-semibold hover:bg-[#253141] disabled:opacity-50 transition-colors"
            @click="emit('request-browse')"
          >
            + 安装
          </button>
        </div>
      </div>

      <div class="flex-1 min-h-0 overflow-y-auto">
        <div v-if="skills.length === 0" class="p-4 text-[12.5px] text-[#6b7280]">
          <div class="font-semibold text-[#cbd5e1] mb-1.5">还没有技能。</div>
          点击 <b class="text-[#cbd5e1]">+ 安装</b> 从技能市场拉取，或在「智能体设置 → 技能」勾选中央技能仓库的技能后刷新即可。
        </div>

        <div
          v-for="s in skills"
          :key="s.dirName"
          class="px-4 py-2.5 border-b border-[#2d3a4d] border-l-[3px] cursor-pointer transition-colors"
          :class="
            selectedDir === s.dirName
              ? 'bg-[#253141] border-l-[#3b82f6]'
              : 'border-l-transparent hover:bg-[#1a2332]'
          "
          @click="selectedDir = s.dirName"
        >
          <div class="flex items-center gap-2">
            <div class="text-[13px] font-semibold text-white flex-1 min-w-0 truncate">
              {{ s.name || s.dirName }}
            </div>
            <span
              v-if="s.marketplace?.repoType"
              :title="s.marketplace.repoLocation"
              class="inline-flex items-center gap-1 px-[7px] py-px rounded-full text-[0.68rem] font-bold uppercase tracking-wider bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/40"
            >
              {{ s.marketplace.repoType }}
            </span>
            <span
              v-else
              title="在此工作区中编写"
              class="inline-flex items-center gap-1 px-[7px] py-px rounded-full text-[0.68rem] font-bold uppercase tracking-wider bg-[#3b82f6]/10 text-[#93c5fd] border border-[#3d4d64]"
            >
              custom
            </span>
          </div>

          <div
            v-if="s.description"
            class="text-[11.5px] text-[#9ca3af] mt-1 leading-relaxed line-clamp-2"
          >
            {{ s.description }}
          </div>

          <div class="mt-1.5 flex gap-2 text-[10.5px] text-[#6b7280]">
            <span>{{ (s.sizeBytes / 1024).toFixed(1) }} KB</span>
            <span v-if="s.resourceCount > 0">{{ s.resourceCount }} 个资源</span>
            <span v-if="s.hasReferences">references/</span>
            <span v-if="s.hasScripts">scripts/</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ---------- detail: tree widget ---------- -->
    <div class="flex-1 flex flex-col min-w-0 min-h-0 bg-[#0a0e17]">
      <div v-if="!selectedDir" class="p-6 text-[#6b7280] text-[12.5px]">选择一个技能以查看或编辑。</div>
      <div v-else-if="!detail" class="p-6 text-[#6b7280] text-[12.5px]">加载中…</div>

      <template v-else>
        <div class="px-[18px] py-3 border-b border-[#2d3a4d] bg-[#111827] flex items-center gap-2.5">
          <span class="text-[13px] font-semibold text-white flex-1 min-w-0 truncate">{{ selectedDir }}</span>

          <span
            v-if="selectedSkill?.marketplace"
            class="text-[11.5px] text-[#9ca3af]"
            :title="`安装来源 ${selectedSkill.marketplace.repoType}: ${selectedSkill.marketplace.repoLocation}`"
          >
            · 来自 <b class="text-[#cbd5e1]">{{ selectedSkill.marketplace.repoType }}</b>
            <template
              v-if="
                selectedSkill.marketplace.originalName &&
                selectedSkill.marketplace.originalName !== selectedDir
              "
            >
              （原名：{{ selectedSkill.marketplace.originalName }}）</template
            >
          </span>
          <span
            v-else-if="selectedSkill"
            class="text-[11.5px] text-[#9ca3af]"
            title="直接在此工作区中编写（无市场来源）"
          >
            · <b class="text-[#cbd5e1]">custom</b></span
          >

          <button
            type="button"
            :disabled="busy"
            class="px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold border border-[#ef4444]/50 bg-[#ef4444]/10 text-[#ef4444] hover:bg-[#ef4444]/20 disabled:opacity-50 transition-colors"
            @click="handleDelete"
          >
            {{ selectedSkill?.origin === 'marketplace' ? '卸载' : '删除' }}
          </button>
        </div>

        <div class="flex-1 min-h-0">
          <SkillResourceTree
            :resources="detail.resources ?? []"
            :markdown="detail.markdown ?? ''"
            source-kind="workspace"
            :agent-id="props.agentId"
            :skill-name="selectedDir"
            @skill-md-saved="onTreeSkillMdSaved($event)"
            @saved="onTreeSaved($event)"
          />
        </div>
      </template>

      <div
        v-if="error"
        class="px-4 py-2 text-[12.5px] text-[#ef4444] bg-[#ef4444]/10 border-t border-[#ef4444]/40"
      >
        {{ error }}
      </div>
    </div>
  </div>
</template>
