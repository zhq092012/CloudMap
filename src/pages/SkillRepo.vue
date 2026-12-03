<script setup lang="ts">
import { ref, reactive, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import {
  listSkillRepos, createSkillRepo,
  importSkillIntoRepo,
} from "@/agents-hub/api";
import type { SkillSummary } from "@/agents-hub/types";

const router = useRouter();

const LOCAL_REPO_NAME = "local";
const skills = ref<SkillSummary[]>([]);
const visibleSkills = computed(() => skills.value.filter((s) => s.name !== LOCAL_REPO_NAME));
const loading = ref(false);
const err = ref("");

// create dialog
const showCreate = ref(false);
const newSkill = reactive({ name: "", description: "" });
const creating = ref(false);

// import
const importing = ref(false);
const overwrite = ref(false);

async function loadSkills() {
  loading.value = true;
  err.value = "";
  try {
    skills.value = await listSkillRepos();
  } catch (e) {
    err.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}

function openDetail(sk: SkillSummary) {
  router.push({ name: "SkillRepoDetail", params: { id: sk.id } });
}

async function doImport(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  if (!/\.(md|zip)$/i.test(file.name)) {
    err.value = "只支持 .md 或单技能 .zip 文件";
    return;
  }
  importing.value = true;
  err.value = "";
  try {
    const imported = await importSkillIntoRepo(file, overwrite.value);
    await loadSkills();
    const found = visibleSkills.value.find((s) => s.name === imported.name);
    if (found) openDetail(found);
    ElMessage.success(`已导入技能 ${imported.name}`);
  } catch (e2) {
    err.value = (e2 as Error).message;
  } finally {
    importing.value = false;
  }
}

async function doCreate() {
  if (!newSkill.name.trim()) return;
  creating.value = true;
  try {
    const created = await createSkillRepo(newSkill.name.trim(), newSkill.description.trim() || undefined);
    showCreate.value = false;
    newSkill.name = "";
    newSkill.description = "";
    await loadSkills();
    const found = visibleSkills.value.find((s) => s.id === created.id);
    if (found) openDetail(found);
  } catch (e) {
    err.value = (e as Error).message;
  } finally {
    creating.value = false;
  }
}

onMounted(loadSkills);
</script>

<template>
  <div class="sk-page">
    <div class="sk-header">
      <div>
        <h1>技能仓库</h1>
        <div class="sk-repo-subtitle">默认本地仓库 <code>local</code> · 新建/导入的技能都保存在此仓库</div>
      </div>
      <div class="sk-header-actions">
        <label class="sk-import-check">
          <el-checkbox v-model="overwrite" :disabled="importing">重名时覆盖</el-checkbox>
        </label>
        <label class="sk-import-btn" :class="{ 'is-busy': importing }">
          <span v-if="importing">导入中…</span>
          <span v-else>导入技能 (SKILL.md / 单技能 zip)</span>
          <input
            type="file"
            class="hidden"
            accept=".md,.zip"
            :disabled="importing"
            @change="doImport"
          />
        </label>
        <el-button type="primary" @click="showCreate = true" :disabled="importing">
          新建技能
        </el-button>
      </div>
    </div>

    <el-alert v-if="err" :title="err" type="error" :closable="true" @close="err = ''" class="sk-err" />

    <el-skeleton :loading="loading" :rows="3" />
    <div v-if="!loading && visibleSkills.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <div
        v-for="sk in visibleSkills"
        :key="sk.id"
        class="sk-card"
        @click="openDetail(sk)"
      >
        <div class="sk-card-name">{{ sk.name }}</div>
        <div class="sk-card-meta">
          {{ sk.resourceCount }} 个资源 · {{ sk.origin }}
        </div>
      </div>
    </div>
    <p v-if="!loading && visibleSkills.length === 0" class="sk-empty">
      暂无技能，点顶部「导入技能」上传 .md / 单技能 zip，或「新建技能」创建空白。新建/导入后默认保存在本地仓库 `local`。
    </p>

    <!-- Create dialog -->
    <el-dialog v-model="showCreate" title="新建技能" width="480px" :close-on-click-modal="false">
      <el-form label-position="top">
        <el-form-item label="名称" required>
          <el-input v-model="newSkill.name" placeholder="例如: web-search" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="newSkill.description" type="textarea" :rows="2" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreate = false">取消</el-button>
        <el-button type="primary" @click="doCreate" :loading="creating">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.sk-page { padding: 24px; }
.sk-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 16px; flex-wrap: wrap; }
.sk-header h1 { font-size: 1.4rem; color: #f3f4f6; }
.sk-header-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.sk-err { margin-bottom: 12px; }
.sk-card { padding: 12px 14px; background: #1f2937; border: 1px solid #374151; border-radius: 8px; cursor: pointer; transition: border-color 0.15s; }
.sk-card:hover { border-color: #60a5fa; }
.sk-card-name { font-size: 0.95rem; font-weight: 600; color: #f3f4f6; }
.sk-card-meta { font-size: 0.78rem; color: #9ca3af; margin-top: 4px; }
.sk-empty { color: #6b7280; font-size: 0.9rem; padding: 24px 0; text-align: center; }
.sk-import-btn { display: inline-flex; align-items: center; padding: 8px 16px; background: #1f2937; border: 1px dashed #374151; border-radius: 8px; color: #9ca3af; font-size: 0.88rem; cursor: pointer; transition: border-color 0.15s, color 0.15s; }
.sk-import-btn:hover { border-color: #60a5fa; color: #d1d5db; }
.sk-import-btn.is-busy { opacity: 0.6; cursor: wait; }
.sk-import-btn input.hidden { display: none; }
.sk-import-check { color: #9ca3af; font-size: 0.84rem; }
</style>
