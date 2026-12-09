<script setup lang="ts">
// ============================================================
// Shared tree widget for skill resources.
//
// Three modes:
//   - sourceKind='repo'       → editable (all text files, save via PUT)
//   - sourceKind='workspace'  → only SKILL.md editable (via parent's save handler)
//   - sourceKind='preview'    → read-only
//
// Tree is built client-side from a flat SkillResourceInfo[] + SKILL.md root node.
// Content is fetched lazily per-file when a node is clicked.
// ============================================================
import { ref, computed, watch, h, defineComponent, type PropType } from 'vue';
import type { SkillResourceInfo } from '../types';
import { readSkillResource, readWorkspaceSkillResource, saveSkillResource } from '../api/skill-repo';

// ----------------------------------------------------------------
// Props
// ----------------------------------------------------------------
const props = defineProps<{
  /** Flat resource list from the parent API call. */
  resources: SkillResourceInfo[];
  /** The SKILL.md body (shown as the root node in the tree). */
  markdown: string;
  /** Source kind: 'repo' (editable), 'workspace' (only SKILL.md editable), 'preview' (read-only). */
  sourceKind: 'repo' | 'workspace' | 'preview';
  /** Repo rowId — required when sourceKind='repo'. */
  skillRowId?: string;
  /** Agent id — required when sourceKind='workspace'. */
  agentId?: string;
  /** Skill name — required when sourceKind='workspace'. */
  skillName?: string;
}>();

const emit = defineEmits<{
  /** Fired after a successful save (path was updated). Parent may re-fetch detail. */
  (e: 'saved', path: string): void;
  /** Fired when SKILL.md is edited — parent handles the save via its own mechanism. */
  (e: 'skill-md-saved', content: string): void;
}>();

// ----------------------------------------------------------------
// Tree node model
// ----------------------------------------------------------------
interface TreeNode {
  name: string;
  path: string;
  isDir: boolean;
  isText?: boolean;
  size?: number;
  children?: TreeNode[];
}

function sortTree(node: TreeNode) {
  if (!node.children) return;
  node.children.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  for (const c of node.children) sortTree(c);
}

const tree = computed<TreeNode>(() => {
  const root: TreeNode = { name: 'skill', path: '', isDir: true, children: [] };
  // SKILL.md as a leaf directly under root
  if (props.markdown != null) {
    root.children!.push({
      name: 'SKILL.md',
      path: 'SKILL.md',
      isDir: false,
      isText: true,
      size: new TextEncoder().encode(props.markdown).length,
    });
  }
  for (const r of props.resources) {
    if (r.path === 'SKILL.md') continue; // already added above
    const parts = r.path.split('/');
    let node = root;
    let prefix = '';
    for (let i = 0; i < parts.length - 1; i++) {
      prefix = prefix ? prefix + '/' + parts[i] : parts[i];
      let child = node.children!.find((c) => c.name === parts[i]);
      if (!child) {
        child = { name: parts[i], path: prefix, isDir: true, children: [] };
        node.children!.push(child);
      }
      node = child;
    }
    const leafName = parts[parts.length - 1];
    node.children!.push({
      name: leafName,
      path: r.path,
      isDir: false,
      isText: r.isText,
      size: r.size,
    });
  }
  sortTree(root);
  return root;
});

// ----------------------------------------------------------------
// Flatten visible nodes (pre-order, walks only expanded dirs)
// Returns [{ node, depth }] so the template can indent each row.
// ----------------------------------------------------------------
interface FlatNode { node: TreeNode; depth: number }
const visibleNodes = computed<FlatNode[]>(() => {
  const out: FlatNode[] = [];
  // Pre-order walk from the root so children always render immediately after
  // their parent (the old two-pass "push all top-level, then walk open dirs"
  // left a sub-dir's children stranded at the bottom of the list when other
  // top-level siblings sat between the parent dir and its children).
  const walk = (parent: TreeNode, depth: number) => {
    for (const c of parent.children ?? []) {
      out.push({ node: c, depth });
      if (c.isDir && expanded.value.has(c.path)) {
        walk(c, depth + 1);
      }
    }
  };
  walk(tree.value, 0);
  return out;
});

// ----------------------------------------------------------------
// Expanded state
// ----------------------------------------------------------------
const expanded = ref<Set<string>>(new Set());

// On every resources change, re-seed expanded to exactly the current tree's
// top-level dirs. We fully reset rather than merging because stale paths from a
// previous skill (if the parent kept the same row id but changed structure)
// would otherwise leave the new tree's nested dirs secondarily collapsed —
// the exact "expanded sub-dir shows no children" report.
watch(
  () => props.resources,
  () => {
    const next = new Set<string>();
    for (const c of tree.value.children ?? []) {
      if (c.isDir) next.add(c.path);
    }
    expanded.value = next;
  },
  { immediate: true },
);

function toggle(path: string) {
  const next = new Set(expanded.value);
  if (next.has(path)) next.delete(path);
  else next.add(path);
  expanded.value = next;
}

// ----------------------------------------------------------------
// Selection & content
// ----------------------------------------------------------------
const selectedPath = ref<string | null>(null);
const content = ref<string | null>(null);
const contentError = ref<string | null>(null);
const loadingContent = ref(false);

const isSkillMd = computed(() => selectedPath.value === 'SKILL.md');
const effectiveContent = computed(() => {
  if (isSkillMd.value) return props.markdown;
  return content.value;
});

async function loadContent(path: string) {
  loadingContent.value = true;
  contentError.value = null;
  content.value = null;
  try {
    if ((props.sourceKind === 'repo' || props.sourceKind === 'preview') && props.skillRowId) {
      content.value = await readSkillResource(props.skillRowId, path);
    } else if (props.sourceKind === 'workspace' && props.agentId && props.skillName) {
      content.value = await readWorkspaceSkillResource(props.agentId, props.skillName, path);
    }
  } catch (e) {
    contentError.value = (e as Error).message;
  } finally {
    loadingContent.value = false;
  }
}

function selectNode(node: TreeNode) {
  if (node.isDir) {
    toggle(node.path);
    return;
  }
  selectedPath.value = node.path;
  if (isSkillMd.value) {
    content.value = null;
    contentError.value = null;
  } else {
    loadContent(node.path);
  }
}

// Reset when resources change (new skill selected by parent)
watch(
  () => props.resources,
  () => {
    selectedPath.value = 'SKILL.md';
    content.value = null;
    contentError.value = null;
    isEditing.value = false;
    editDraft.value = '';
  },
);

// ----------------------------------------------------------------
// Edit mode
// ----------------------------------------------------------------
const isEditing = ref(false);
const editDraft = ref('');
const busying = ref(false);

const isEditable = computed(() => {
  if (props.sourceKind === 'preview') return false;
  if (!selectedPath.value) return false;
  if (isSkillMd.value) return true;
  if (props.sourceKind === 'repo') return true; // all isText files in repo
  // workspace: no per-file editing (SKILL.md goes through the parent)
  return false;
});

function startEdit() {
  if (!isEditable.value || !effectiveContent.value) return;
  editDraft.value = effectiveContent.value;
  isEditing.value = true;
}

function cancelEdit() {
  isEditing.value = false;
  editDraft.value = '';
}

async function saveEdit() {
  if (!selectedPath.value) return;
  busying.value = true;
  contentError.value = null;
  try {
    if (isSkillMd.value) {
      // SKILL.md save differs by sourceKind
      if (props.sourceKind === 'repo' && props.skillRowId) {
        await saveSkillResource(props.skillRowId, 'SKILL.md', editDraft.value);
      }
      emit('skill-md-saved', editDraft.value);
    } else if (props.sourceKind === 'repo' && props.skillRowId) {
      await saveSkillResource(props.skillRowId, selectedPath.value, editDraft.value);
      content.value = editDraft.value;
    }
    emit('saved', selectedPath.value);
    isEditing.value = false;
    editDraft.value = '';
  } catch (e) {
    contentError.value = (e as Error).message;
  } finally {
    busying.value = false;
  }
}

// ----------------------------------------------------------------
// Recursive node renderer (h()-based, no runtime template compiler)
// ----------------------------------------------------------------
const NodeView: ReturnType<typeof defineComponent> = defineComponent({
  name: 'SkillNodeView',
  props: {
    node: { type: Object as PropType<TreeNode>, required: true },
    depth: { type: Number, default: 0 },
  },
  setup(np) {
    const isDir = computed(() => np.node.isDir);
    return () => {
      const open = expanded.value.has(np.node.path);
      const active = selectedPath.value === np.node.path;
      const isText = np.node.isText;

      const row = h(
        'div',
        {
          class: [
            'flex items-center gap-2 rounded-md cursor-pointer select-none text-[#cbd5e1]',
            'px-2.5 py-1.5 text-[13px]',
            active ? 'bg-[#253141] text-white' : 'hover:bg-[#1a2332]',
          ],
          style: { paddingLeft: `${8 + np.depth * 12}px` },
          onClick: (e: MouseEvent) => {
            e.stopPropagation();
            selectNode(np.node);
          },
          title: np.node.path,
        },
        [
          h(
            'span',
            { class: 'w-3 flex-shrink-0 text-[10px] leading-none text-[#6b7280]' },
            isDir.value ? (open ? '\u25BE' : '\u25B8') : '',
          ),
          h(
            'svg',
            {
              width: 13,
              height: 13,
              viewBox: '0 0 24 24',
              fill: 'none',
              stroke: 'currentColor',
              'stroke-width': 1.7,
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
              style: {
                flex: 'none',
                color: isDir.value ? '#93c5fd' : isText ? '#4ade80' : '#f59e0b',
              },
              innerHTML: isDir.value
                ? '<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2.5h7A1.5 1.5 0 0 1 19 10v7.5A1.5 1.5 0 0 1 17.5 19h-13A1.5 1.5 0 0 1 3 17.5z" />'
                : '<path d="M13.5 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5z" /><path d="M13.5 3.5v5h5" />',
            },
          ),
          h('span', { class: 'truncate flex-1' }, np.node.name),
          !isDir.value
            ? h(
                'span',
                {
                  class: 'text-[10px] text-[#6b7280] flex-shrink-0',
                  title: isText ? 'text file (editable)' : 'binary file (view-only)',
                },
                isText ? '\u25CF' : '\u25CB',
              )
            : null,
        ],
      );

      // No recursive children — the flat visibleNodes list handles all expansion.
      // The depth padding is applied in the template v-for via the depth prop.
      return row;
    };
  },
});

// ----------------------------------------------------------------
// Size formatting
// ----------------------------------------------------------------
function fmtSize(bytes: number | undefined): string {
  if (bytes == null) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const selectedNode = computed<TreeNode | null>(() => {
  if (!selectedPath.value) return null;
  const find = (node: TreeNode): TreeNode | null => {
    if (node.path === selectedPath.value) return node;
    if (node.isDir && node.children) {
      for (const c of node.children) {
        const found = find(c);
        if (found) return found;
      }
    }
    return null;
  };
  return find(tree.value);
});
</script>

<template>
  <div class="flex h-full min-h-0">
    <!-- ================= LEFT: tree ================= -->
    <div class="w-[220px] flex-shrink-0 border-r border-[#2d3a4d] bg-[#111827] flex flex-col min-h-0">
      <div class="px-3.5 py-3 border-b border-[#2d3a4d] flex items-center gap-2">
        <span class="text-[11.5px] font-bold uppercase tracking-wider text-[#9ca3af] flex-1">
          资源文件
        </span>
        <span class="text-[10.5px] text-[#6b7280]">{{ (resources?.length ?? 0) + 1 }} 个</span>
      </div>
      <div class="flex-1 overflow-y-auto p-1.5">
        <div v-if="(tree.children?.length ?? 0) === 0" class="p-3.5 text-[#9ca3af] text-[12.5px]">
          无资源文件
        </div>
        <NodeView v-for="n in visibleNodes" :key="n.node.path" :node="n.node" :depth="n.depth" />
      </div>
    </div>

    <!-- ================= RIGHT: viewer ================= -->
    <div class="flex-1 flex flex-col min-w-0 min-h-0 bg-[#0a0e17]">
      <!-- Header -->
      <div class="px-4 py-2.5 border-b border-[#2d3a4d] bg-[#111827] flex items-center gap-2.5">
        <span class="text-[13px] font-semibold text-white flex-1 min-w-0 truncate">
          {{ selectedPath ?? '未选择' }}
        </span>

        <span
          v-if="selectedPath && !isSkillMd && selectedNode && !selectedNode.isDir"
          class="text-[10.5px] text-[#6b7280]"
        >
          {{ fmtSize(selectedNode.size) }}
        </span>

        <!-- Edit/Save -->
        <template v-if="selectedPath && !isEditing && isEditable">
          <button
            type="button"
            class="px-3 py-1 rounded-lg text-[12px] font-semibold border border-[#3b82f6] bg-[rgba(59,130,246,0.12)] text-[#93c5fd] hover:bg-[rgba(59,130,246,0.2)] transition-colors"
            @click="startEdit"
          >
            编辑
          </button>
        </template>
        <template v-if="isEditing">
          <button
            type="button"
            :disabled="busying"
            class="px-3 py-1 rounded-lg text-[12px] font-semibold border border-[#22c55e] bg-[rgba(34,197,94,0.12)] text-[#4ade80] hover:bg-[rgba(34,197,94,0.2)] disabled:opacity-50 transition-colors"
            @click="saveEdit"
          >
            {{ busying ? '保存中…' : '保存' }}
          </button>
          <button
            type="button"
            class="px-3 py-1 rounded-lg text-[12px] font-semibold border border-[#4b5563] bg-[#1a2332] text-[#9ca3af] hover:bg-[#253141] transition-colors"
            @click="cancelEdit"
          >
            取消
          </button>
        </template>

        <span v-if="sourceKind === 'preview'" class="text-[10.5px] text-[#6b7280] uppercase tracking-wider">
          只读
        </span>
      </div>

      <!-- Content area -->
      <div class="flex-1 min-h-0">
        <div v-if="loadingContent" class="p-6 text-[#6b7280] text-[12.5px]">加载中…</div>

        <div v-else-if="contentError" class="p-4">
          <div class="text-[12.5px] text-[#ef4444] bg-[#ef4444]/10 border border-[#ef4444]/40 rounded-lg px-3 py-2">
            {{ contentError }}
          </div>
        </div>

        <textarea
          v-else-if="isEditing"
          :value="editDraft"
          spellcheck="false"
          class="h-full min-h-[80vh] w-full p-4 font-mono text-[12.5px] leading-relaxed bg-[#111827] text-[#cbd5e1] border-none outline-none resize-none overflow-auto"
          @input="editDraft = ($event.target as HTMLTextAreaElement).value"
        ></textarea>

        <pre
          v-else
          class="h-full p-4 overflow-auto font-mono text-[12.5px] leading-relaxed bg-[#111827] text-[#cbd5e1] whitespace-pre-wrap break-words"
        >{{ effectiveContent ?? '\uFF08\u70B9\u51FB\u5DE6\u4FA7\u6587\u4EF6\u67E5\u770B\u5185\u5BB9\uFF09' }}</pre>
      </div>
    </div>
  </div>
</template>
