<script setup lang="ts">
import { ref, computed } from 'vue';
import * as api from '../api';
import type {
  MarketplaceSummary,
  MarketplaceType,
  MarketplaceWriteRequest,
  TestConnectionResult,
} from '../types';

interface FieldDef {
  key: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  secret?: boolean;
  hint?: string;
}

const TYPE_FIELDS: Record<MarketplaceType, FieldDef[]> = {
  git: [
    {
      key: 'remoteUrl',
      label: 'Remote URL',
      placeholder: 'https://github.com/org/skills.git',
      required: true,
      hint: 'HTTPS or SSH; auth uses your system git credentials.',
    },
    { key: 'branch', label: 'Branch', placeholder: 'main (optional)' },
    {
      key: 'skillsRoot',
      label: 'Skills root',
      placeholder: 'skills (default)',
      hint: 'Subdirectory inside the repo that contains skill folders. Leave blank to use "skills/" (or repo root if absent).',
    },
  ],
  nacos: [
    { key: 'serverAddr', label: 'Server', placeholder: 'nacos.example.com:8848', required: true },
    {
      key: 'namespaceId',
      label: 'Namespace',
      placeholder: 'public (optional)',
      hint: 'Defaults to "public" if omitted.',
    },
    { key: 'username', label: 'Username', placeholder: 'optional' },
    { key: 'password', label: 'Password', placeholder: 'optional', secret: true },
    { key: 'accessKey', label: 'Access Key', placeholder: 'optional' },
    { key: 'secretKey', label: 'Secret Key', placeholder: 'optional', secret: true },
  ],
  // For the "local" type the field section is replaced by a file picker (see template);
  // no text fields are used.
  local: [],
};

const props = defineProps<{
  mode: 'create' | 'edit';
  initial?: MarketplaceSummary;
}>();
const emit = defineEmits<{
  (e: 'saved', req: MarketplaceWriteRequest): void;
  (e: 'close'): void;
}>();

const isEdit = computed(() => props.mode === 'edit');
const id = ref(props.initial?.id ?? '');
const type = ref<MarketplaceType>(((props.initial?.type as MarketplaceType) ?? 'git') as MarketplaceType);

const initialProps = computed<Record<string, string>>(() => {
  const out: Record<string, string> = {};
  if (props.initial?.properties) {
    for (const [k, v] of Object.entries(props.initial.properties)) {
      out[k] = stringOrEmpty(v);
    }
  }
  return out;
});
const props_ = ref<Record<string, string>>(initialProps.value);

const saving = ref(false);
const testing = ref(false);
const testResult = ref<TestConnectionResult | null>(null);
const error = ref<string | null>(null);
const localFile = ref<File | null>(null);

function onLocalFileChange(e: Event) {
  const target = e.target as HTMLInputElement;
  localFile.value = target.files && target.files[0] ? target.files[0] : null;
}

const fields = computed(() => TYPE_FIELDS[type.value]);

function stringOrEmpty(v: unknown): string {
  return typeof v === 'string' ? v : v == null ? '' : String(v);
}

function buildRequest(): MarketplaceWriteRequest {
  const trimmedProps: Record<string, unknown> = {};
  for (const f of fields.value) {
    const raw = props_.value[f.key];
    if (raw == null) continue;
    const trimmed = raw.trim();
    if (trimmed !== '') trimmedProps[f.key] = trimmed;
  }
  return { id: id.value.trim(), type: type.value, properties: trimmedProps };
}

function isLocal(): boolean {
  return type.value === 'local';
}

function validate(req: MarketplaceWriteRequest): string | null {
  if (!req.id) return 'ID is required.';
  if (!/^[A-Za-z0-9._-]+$/.test(req.id)) {
    return 'ID may only contain letters, digits, dots, underscores, and hyphens.';
  }
  if (!req.id || req.id === '.' || req.id === '..') {
    return 'ID must not be "." or "..".';
  }
  if (req.type === 'local') {
    if (!localFile.value) return 'Please select a .zip bundle to upload.';
    if (!localFile.value.name.toLowerCase().endsWith('.zip')) {
      return 'Please select a .zip file.';
    }
    return null;
  }
  for (const f of fields.value) {
    if (f.required && !req.properties[f.key]) {
      return `${f.label} is required.`;
    }
  }
  return null;
}

async function handleTest() {
  error.value = null;
  testResult.value = null;
  const req = buildRequest();
  const v = validate(req);
  if (v) {
    error.value = v;
    return;
  }
  testing.value = true;
  try {
    const r = isEdit.value ? await api.testMarketplaceExisting(req.id) : await api.testMarketplaceTransient(req);
    testResult.value = r;
  } catch (e) {
    testResult.value = { ok: false, message: (e as Error).message };
  } finally {
    testing.value = false;
  }
}

async function handleSave() {
  error.value = null;
  const req = buildRequest();
  const v = validate(req);
  if (v) {
    error.value = v;
    return;
  }
  saving.value = true;
  try {
    if (req.type === 'local' && localFile.value) {
      // local marketplaces are driven by the uploaded zip, not by properties — the row's
      // {sha256, sizeBytes, skillCount, uploadedAt, zipName} are computed server-side.
      await api.uploadLocalMarketplace(
        req.id,
        localFile.value,
        isEdit.value ? { overwrite: true } : undefined,
      );
      emit('saved', { ...req, properties: {} });
    } else if (isEdit.value) {
      await api.updateMarketplace(req.id, req);
      emit('saved', req);
    } else {
      await api.createMarketplace(req);
      emit('saved', req);
    }
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="fixed inset-0 z-[60] flex items-center justify-center bg-black/60" @click="emit('close')">
    <div
      class="bg-[#1a2332] border border-[#2d3a4d] rounded-lg p-6 w-[90%] max-w-[560px] max-h-[85vh] overflow-y-auto shadow-2xl"
      @click.stop
    >
      <h3 class="m-0 mb-4 text-[14px] font-bold text-white">
        {{ isEdit ? 'Edit marketplace' : 'Add marketplace' }}
      </h3>

      <div class="flex flex-col gap-3.5">
        <div>
          <label class="block mb-1 text-[11.5px] font-semibold uppercase tracking-wider text-[#9ca3af]"
            >ID</label
          >
          <input
            type="text"
            v-model="id"
            :disabled="isEdit"
            placeholder="team-skills-git"
            class="w-full px-2.5 py-2 bg-[#111827] border border-[#2d3a4d] rounded-lg text-[12.5px] text-[#cbd5e1] placeholder-[#6b7280] focus:outline-none focus:border-[#3d4d64] disabled:bg-[#111827]/50 disabled:text-[#6b7280]"
          />
          <div v-if="!isEdit" class="text-[11px] text-[#6b7280] mt-1">
            Stable identifier. Cannot be changed after creation.
          </div>
        </div>

        <div>
          <label class="block mb-1 text-[11.5px] font-semibold uppercase tracking-wider text-[#9ca3af]"
            >Type</label
          >
          <select
            v-model="type"
            :disabled="isEdit"
            class="w-full px-2.5 py-2 bg-[#111827] border border-[#2d3a4d] rounded-lg text-[12.5px] text-[#cbd5e1] focus:outline-none focus:border-[#3d4d64] disabled:bg-[#111827]/50 disabled:text-[#6b7280]"
          >
            <option value="git">git</option>
            <option value="nacos">nacos</option>
            <option value="local">local (本地上传)</option>
          </select>
        </div>

        <div v-if="isLocal()" class="mt-1">
          <label class="block mb-1 text-[11.5px] font-semibold uppercase tracking-wider text-[#9ca3af]">
            技能市场包 (.zip)
          </label>
          <input
            type="file"
            accept=".zip"
            @change="onLocalFileChange"
            class="w-full px-2.5 py-2 bg-[#111827] border border-[#2d3a4d] rounded-lg text-[12.5px] text-[#cbd5e1] file:mr-3 file:rounded file:border-0 file:bg-[#1a2332] file:px-2.5 file:py-1 file:text-[11.5px] file:font-semibold file:text-[#93c5fd] hover:border-[#3d4d64]"
          />
          <div class="text-[11px] text-[#6b7280] mt-1">
            支持单个技能目录或技能仓库目录打包的
            {{ isEdit ? 'zip（重新上传将覆盖原内容）' : 'zip' }}
          </div>
        </div>

        <div v-for="f in fields" :key="f.key">
          <label class="block mb-1 text-[11.5px] font-semibold uppercase tracking-wider text-[#9ca3af]">
            {{ f.label }}<span v-if="f.required" class="text-[#ef4444] ml-1">*</span>
          </label>
          <input
            :type="f.secret ? 'password' : 'text'"
            v-model="props_[f.key]"
            :placeholder="f.placeholder"
            autocomplete="off"
            class="w-full px-2.5 py-2 bg-[#111827] border border-[#2d3a4d] rounded-lg text-[12.5px] text-[#cbd5e1] placeholder-[#6b7280] focus:outline-none focus:border-[#3d4d64]"
          />
          <div v-if="f.hint" class="text-[11px] text-[#6b7280] mt-1">{{ f.hint }}</div>
          <div
            v-if="f.secret && isEdit"
            class="text-[11px] text-[#6b7280] mt-1"
          >
            Leave blank to keep the previously saved value (current value is never shown).
          </div>
        </div>

        <div
          v-if="testResult"
          class="p-2.5 rounded-lg text-[12.5px]"
          :class="
            testResult.ok
              ? 'bg-[#10b981]/10 border border-[#10b981]/40 text-[#10b981]'
              : 'bg-[#ef4444]/10 border border-[#ef4444]/40 text-[#ef4444]'
          "
        >
          {{ testResult.ok ? '✓' : '✗' }}
          {{ testResult.message ?? (testResult.ok ? 'OK' : 'Failed') }}
          <span v-if="testResult.ok && typeof testResult.skillCount === 'number'" class="ml-1.5">
            ({{ testResult.skillCount }} skills)
          </span>
        </div>

        <div
          v-if="error"
          class="p-2.5 rounded-lg bg-[#ef4444]/10 border border-[#ef4444]/40 text-[#ef4444] text-[12.5px]"
        >
          {{ error }}
        </div>
      </div>

      <div class="flex justify-between items-center mt-5 gap-2">
        <button
          v-if="!isLocal()"
          :disabled="testing || saving"
          class="px-4 py-2 rounded-lg border border-[#2d3a4d] bg-[#111827] text-[#cbd5e1] text-[13px] font-medium cursor-pointer hover:border-[#3d4d64] disabled:opacity-50"
          @click="handleTest"
        >
          {{ testing ? 'Testing…' : 'Test connection' }}
        </button>
        <div class="flex gap-2">
          <button
            :disabled="saving"
            class="px-4 py-2 rounded-lg border border-[#2d3a4d] bg-[#111827] text-[#cbd5e1] text-[13px] font-medium cursor-pointer hover:border-[#3d4d64] disabled:opacity-50"
            @click="emit('close')"
          >
            Cancel
          </button>
          <button
            :disabled="saving || testing"
            class="px-4 py-2 rounded-lg border border-[#3b82f6] bg-[#3b82f6] text-white text-[13px] font-semibold cursor-pointer hover:bg-[#3d4d64] disabled:opacity-60"
            @click="handleSave"
          >
            {{ saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
