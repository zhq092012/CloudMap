<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import { getSkillRepo, deleteSkillRepo } from "@/agents-hub/api";
import type { SkillDetail } from "@/agents-hub/types";
import SkillResourceTree from "@/agents-hub/components/SkillResourceTree.vue";

const route = useRoute();
const router = useRouter();

const skillId = computed(() => String(route.params.id ?? ""));

const detail = ref<SkillDetail | null>(null);
const detailLoading = ref(false);
const notFound = ref(false);
const err = ref("");
const deleting = ref(false);

async function loadDetail() {
  if (!skillId.value) {
    notFound.value = true;
    return;
  }
  detailLoading.value = true;
  notFound.value = false;
  err.value = "";
  detail.value = null;
  try {
    detail.value = await getSkillRepo(skillId.value);
  } catch (e) {
    const msg = (e as Error).message ?? String(e);
    if (/404|not.?found|does.?not.?exist|no such/i.test(msg)) {
      notFound.value = true;
    } else {
      err.value = msg;
    }
  } finally {
    detailLoading.value = false;
  }
}

function goBack() {
  // If the user landed on a shared/bookmarked detail URL with no back entry,
  // router.back() would be a no-op; hard-navigate to the list instead.
  if (window.history.state?.back) {
    router.back();
  } else {
    router.push({ name: "SkillRepo" });
  }
}

async function doDelete() {
  if (!detail.value) return;
  try {
    await ElMessageBox.confirm(
      `删除技能「${detail.value.name}」？此操作不可恢复且删除磁盘内容。`,
      "确认删除",
      { type: "warning", confirmButtonText: "删除", cancelButtonText: "取消" },
    );
  } catch {
    return;
  }
  deleting.value = true;
  try {
    await deleteSkillRepo(skillId.value);
    ElMessage.success("已删除技能");
    router.push({ name: "SkillRepo" });
  } catch (e) {
    const msg = (e as Error).message ?? String(e);
    if (/409|引用|referenced/i.test(msg)) {
      ElMessageBox.alert(msg, "无法删除：被 agent 引用", {
        type: "warning",
        confirmButtonText: "知道了",
      });
    } else {
      err.value = msg;
    }
  } finally {
    deleting.value = false;
  }
}

function onTreeSaved(_path: string) {
  loadDetail();
}

onMounted(loadDetail);
</script>

<template>
  <div class="skd-page">
    <div class="skd-header">
      <el-button link @click="goBack">← 返回</el-button>
      <div class="skd-title">
        <h1 v-if="detail">{{ detail.name }}</h1>
        <h1 v-else-if="notFound">技能不存在</h1>
        <h1 v-else-if="detailLoading">加载中…</h1>
      </div>
      <el-button
        v-if="detail && !notFound"
        type="danger"
        size="small"
        :loading="deleting"
        @click="doDelete"
      >删除</el-button>
    </div>

    <el-alert v-if="err" :title="err" type="error" :closable="true" @close="err = ''" class="skd-err" />
    <p v-if="detail && detail.description" class="sk-desc">{{ detail.description }}</p>

    <el-skeleton v-if="detailLoading" :rows="5" />
    <div v-else-if="notFound" class="skd-empty">
      <p>该技能可能已被删除，或链接已失效。</p>
      <el-button @click="router.push({ name: 'SkillRepo' })">返回列表</el-button>
    </div>
    <div v-else-if="detail" class="sk-tree-wrap">
      <SkillResourceTree
        :resources="detail.resources ?? []"
        :markdown="detail.markdown ?? ''"
        source-kind="repo"
        :skill-row-id="skillId"
        @saved="onTreeSaved"
      />
    </div>
    <div v-else class="skd-empty">
      <p>加载详情中…</p>
    </div>
  </div>
</template>

<style scoped>
.skd-page { padding: 24px; }
.skd-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.skd-header h1 { font-size: 1.3rem; color: #f3f4f6; margin: 0; }
.skd-title { flex: 1; text-align: center; }
.skd-err { margin-bottom: 12px; }
.skd-empty {
  color: #6b7280;
  font-size: 0.9rem;
  padding: 48px 0;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-items: center;
}
.sk-desc { color: #9ca3af; font-size: 0.88rem; margin: 0 0 12px; }
.sk-tree-wrap {
  border: 1px solid #374151;
  border-radius: 8px;
  overflow: hidden;
  min-height: 400px;
  display: flex;
  flex-direction: column;
}
</style>
