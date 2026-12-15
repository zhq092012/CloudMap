<template>
  <!-- 战场管理路由页：左栏战场列表 + 右侧详情；业务数据在 battlefieldStore -->
  <div class="bf-page bf-page--dark-ui">
    <BattlefieldPageHeader @global-space="showGlobalSpace = true" @create="openCreateBattlefield" />

    <div class="bf-page__layout">
      <BattlefieldSidebar class="bf-page__sidebar" @delete-battlefield="onDeleteBattlefield" />
      <main class="bf-page__main">
        <BattlefieldDetailPanel
          @open-config-v1="openConfigV1"
          @edit-battlefield="openEditBattlefield"
          @publish="openPublishPreview"
          @adjust-scope="showScope = true"
          @view-situation="goViewSituation"
          @edit-theme="openEditTheme"
          @progress-theme="openProgressTheme"
          @archive-theme="openArchiveTheme"
          @delete-battlefield="onDeleteBattlefield()"
        />

        <BattlefieldConfigV1Section
          v-if="configV1Visible"
          ref="configV1Ref"
          @param-detail="openParamDetail"
          @preview-publish="openPublishPreview"
          @check-focus-rules="openFocusRuleCheck"
        />
      </main>
    </div>

    <BattlefieldCreateDialog
      v-model:visible="showBattlefieldWizard"
      :mode="battlefieldWizardMode"
      :edit-battlefield="store.selectedBattlefield"
      @save-draft="onWizardSaveDraft"
      @create-and-enter="onWizardCreateAndEnter"
    />
    <BattlefieldFocusRuleCheckDialog
      v-model:visible="showFocusRuleCheck"
      :battlefield="store.selectedBattlefield"
      @view-publish-diff="onFocusRuleViewPublishDiff"
    />
    <BattlefieldPublishPreviewDialog
      v-model:visible="showPublishPreview"
      :battlefield="store.selectedBattlefield"
      @confirm="onPublishConfirm"
    />
    <BattlefieldThemeEditDialog
      v-model:visible="showThemeEdit"
      :theme="activeTheme"
      :battlefield="store.selectedBattlefield"
      @submit="onEditTheme"
    />
    <BattlefieldThemeProgressDialog
      v-model:visible="showThemeProgress"
      :theme="activeTheme"
      @submit="onThemeProgress"
    />
    <BattlefieldThemeArchiveDialog
      v-model:visible="showThemeArchive"
      :theme="activeTheme"
      @confirm="onArchiveThemeConfirm"
    />
    <BattlefieldScopeMapDialog
      v-model:visible="showScope"
      :scope="store.selectedScope"
      @submit="onScopeSubmit"
    />
    <BattlefieldGlobalSpaceDialog
      v-model:visible="showGlobalSpace"
      @manage-battlefield="onGlobalManageBattlefield"
      @view-situation="onGlobalViewSituation"
    />
    <BattlefieldParamDetailDialog v-model:visible="showParamDetail" :label="paramDetailLabel" />
  </div>
</template>

<script setup lang="ts">
/**
 * 战场管理页：挂载时灌入 Mock；弹窗 UI 态在本页，写入通过 battlefieldStore actions。
 */
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import { useBattlefieldStore } from "@/store/modules/battlefieldStore";
import {
  createBattlefieldApi,
  deleteBattlefieldApi,
  publishBattlefieldApi,
  replaceBattlefieldApi,
} from "@/api/battlefieldManagement";
import { resolveBattlefieldRegionName, setRegions } from "@/utils/battlefieldCreateWizard";
import { listRegions } from "@/api/regions";
import BattlefieldPageHeader from "@/components/battlefield/BattlefieldPageHeader.vue";
import BattlefieldSidebar from "@/components/battlefield/BattlefieldSidebar.vue";
import BattlefieldDetailPanel from "@/components/battlefield/BattlefieldDetailPanel.vue";
import BattlefieldConfigV1Section from "@/components/battlefield/BattlefieldConfigV1Section.vue";
import BattlefieldCreateDialog from "@/components/battlefield/dialogs/BattlefieldCreateDialog.vue";
import BattlefieldFocusRuleCheckDialog from "@/components/battlefield/dialogs/BattlefieldFocusRuleCheckDialog.vue";
import BattlefieldPublishPreviewDialog from "@/components/battlefield/dialogs/BattlefieldPublishPreviewDialog.vue";
import BattlefieldThemeEditDialog from "@/components/battlefield/dialogs/BattlefieldThemeEditDialog.vue";
import BattlefieldThemeProgressDialog from "@/components/battlefield/dialogs/BattlefieldThemeProgressDialog.vue";
import BattlefieldThemeArchiveDialog from "@/components/battlefield/dialogs/BattlefieldThemeArchiveDialog.vue";
import BattlefieldScopeMapDialog from "@/components/battlefield/dialogs/BattlefieldScopeMapDialog.vue";
import BattlefieldGlobalSpaceDialog from "@/components/battlefield/dialogs/BattlefieldGlobalSpaceDialog.vue";
import BattlefieldParamDetailDialog from "@/components/battlefield/dialogs/BattlefieldParamDetailDialog.vue";
import type {
  BattlefieldCreateWizardSubmit,
  BattlefieldScope,
  LongTermTheme,
  LongTermThemeEditPayload,
} from "@/types/battlefieldManagement";

const store = useBattlefieldStore();
const router = useRouter();

const configV1Visible = ref(false);
const configV1Ref = ref<InstanceType<typeof BattlefieldConfigV1Section> | null>(null);

const showBattlefieldWizard = ref(false);
const battlefieldWizardMode = ref<"create" | "edit">("create");
const showPublishPreview = ref(false);
const showFocusRuleCheck = ref(false);
const showThemeEdit = ref(false);
const showThemeProgress = ref(false);
const showThemeArchive = ref(false);
const showScope = ref(false);
const showGlobalSpace = ref(false);
const showParamDetail = ref(false);
const paramDetailLabel = ref("");
const activeThemeId = ref<string | null>(null);

/**
 * 计算当前操作中的主题行。
 * 返回 LongTermTheme | null。
 */
const activeTheme = computed((): LongTermTheme | null => {
  if (!activeThemeId.value) return null;
  return store.selectedThemes.find((t) => t.id === activeThemeId.value) ?? null;
});

onMounted(() => {
  // 优先从 agentbuilder 后端加载；后端不可用时 store 自动回退 Mock
  void store.loadBattlefields();
  // 预加载 regions 数据源，供跳转态势页时把战场关注区解析为英文 region（facilities.region）。
  void listRegions()
    .then((list) => setRegions(list))
    .catch((error) => console.warn("[BattlefieldPage] regions 加载失败:", error));
});

/** 把本地聚合根写回后端，失败只告警不阻断页面操作。 */
async function persistBattlefield(battlefieldId: string) {
  const bf = store.battlefields.find((b) => b.id === battlefieldId);
  if (!bf) return;
  try {
    const saved = await replaceBattlefieldApi(battlefieldId, bf);
    store.replaceBattlefield(saved);
  } catch (error) {
    console.warn("[BattlefieldPage] 配置写入后端失败:", error);
  }
}

/**
 * 监听选中战场 id。
 * 回调不返回清理函数。
 * 作用：切换战场时收起配置 v1 长页，避免展示上一战场配置。
 */
watch(
  () => store.selectedBattlefieldId,
  () => {
    configV1Visible.value = false;
  },
);

function openConfigV1() {
  configV1Visible.value = true;
  nextTick(() => {
    configV1Ref.value?.sectionRoot?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function openCreateBattlefield() {
  battlefieldWizardMode.value = "create";
  showBattlefieldWizard.value = true;
}

function openEditBattlefield() {
  battlefieldWizardMode.value = "edit";
  showBattlefieldWizard.value = true;
}

async function onWizardSaveDraft(payload: BattlefieldCreateWizardSubmit) {
  if (battlefieldWizardMode.value === "edit") {
    const id = store.selectedBattlefieldId;
    if (!id) return;
    store.updateBattlefieldFromWizard(id, payload);
    await persistBattlefield(id);
    ElMessage.success("已保存战场草稿");
    return;
  }
  const { battlefieldId } = store.createBattlefieldFromWizard(payload);
  const bf = store.battlefields.find((b) => b.id === battlefieldId);
  if (bf) {
    try {
      const saved = await createBattlefieldApi(bf);
      store.replaceBattlefield(saved);
    } catch (error) {
      console.warn("[BattlefieldPage] 创建战场写入后端失败:", error);
    }
  }
  ElMessage.success("已保存战场草稿");
}

async function onWizardCreateAndEnter(payload: BattlefieldCreateWizardSubmit) {
  if (battlefieldWizardMode.value === "edit") {
    const id = store.selectedBattlefieldId;
    if (!id) return;
    const { themeId } = store.updateBattlefieldFromWizard(id, payload);
    const bf = store.selectedBattlefield;
    if (!bf) return;
    showBattlefieldWizard.value = false;
    await persistBattlefield(id);
    await nextTick();
    ElMessage.success("已保存战场");
    navigateToSituationMonitor(bf.id, bf.name, themeId);
    return;
  }
  const { battlefieldId, themeId } = store.createBattlefieldFromWizard(payload);
  const bf = store.battlefields.find((b) => b.id === battlefieldId);
  if (!bf) return;
  showBattlefieldWizard.value = false;
  try {
    const saved = await createBattlefieldApi(bf);
    store.replaceBattlefield(saved);
  } catch (error) {
    console.warn("[BattlefieldPage] 创建战场写入后端失败:", error);
  }
  await nextTick();
  ElMessage.success("已创建战场");
  navigateToSituationMonitor(bf.id, bf.name, themeId);
}

function openPublishPreview() {
  showPublishPreview.value = true;
}

function openFocusRuleCheck() {
  showFocusRuleCheck.value = true;
}

function onFocusRuleViewPublishDiff() {
  showFocusRuleCheck.value = false;
  showPublishPreview.value = true;
}

async function onPublishConfirm() {
  const bfId = store.selectedBattlefieldId;
  if (!bfId) return;
  try {
    const published = await publishBattlefieldApi(bfId);
    store.replaceBattlefield(published);
    showPublishPreview.value = false;
    ElMessage.success("已发布关注配置");
  } catch (error) {
    console.warn("[BattlefieldPage] 发布失败:", error);
  }
}

/**
 * 删除战场：二次确认 → 调用后端 DELETE → 成功后从本地列表移除。
 * 后端删除失败时不改动本地数据，避免出现「页面已删、库中仍在」的不一致。
 * @param id 战场 id；详情面板入口不传时取当前选中项
 */
async function onDeleteBattlefield(id?: string) {
  const targetId = id ?? store.selectedBattlefieldId;
  if (!targetId) return;
  const bf = store.battlefields.find((b) => b.id === targetId);
  if (!bf) return;
  try {
    await ElMessageBox.confirm(
      `确定删除战场「${bf.name}」吗？其下 ${bf.themes.length} 个长期主题及全部分析配置将一并删除，操作不可恢复。`,
      "删除战场",
      {
        type: "warning",
        confirmButtonText: "确认删除",
        cancelButtonText: "取消",
        confirmButtonClass: "el-button--danger",
      },
    );
  } catch {
    return; // 用户取消
  }
  try {
    await deleteBattlefieldApi(targetId);
    store.removeBattlefield(targetId);
    configV1Visible.value = false;
    ElMessage.success("已删除战场");
  } catch (error) {
    // 请求工具已统一弹出错误提示，这里仅记录；本地数据保持不变以免与后端不一致
    console.warn("[BattlefieldPage] 删除战场失败:", error);
  }
}

function openArchiveTheme(themeId: string) {
  activeThemeId.value = themeId;
  showThemeArchive.value = true;
}

async function onArchiveThemeConfirm() {
  const bfId = store.selectedBattlefieldId;
  if (!bfId || !activeThemeId.value) return;
  store.archiveTheme(bfId, activeThemeId.value);
  await persistBattlefield(bfId);
  ElMessage.success("已归档主题");
}

async function onScopeSubmit(scope: BattlefieldScope) {
  const id = store.selectedBattlefieldId;
  if (!id) return;
  store.updateBattlefieldScope(id, scope);
  await persistBattlefield(id);
  ElMessage.success("已更新战场范围");
}

function openEditTheme(themeId: string) {
  activeThemeId.value = themeId;
  showThemeEdit.value = true;
}

function openProgressTheme(themeId: string) {
  activeThemeId.value = themeId;
  showThemeProgress.value = true;
}

async function onEditTheme(payload: LongTermThemeEditPayload) {
  const bfId = store.selectedBattlefieldId;
  if (!bfId || !activeThemeId.value) return;
  store.updateTheme(bfId, activeThemeId.value, payload);
  await persistBattlefield(bfId);
  ElMessage.success("已保存主题配置");
}

async function onThemeProgress(note: string) {
  const bfId = store.selectedBattlefieldId;
  if (!bfId || !activeThemeId.value) return;
  store.recordThemeProgress(bfId, activeThemeId.value, note);
  await persistBattlefield(bfId);
  ElMessage.success("已记录进展");
}

function openParamDetail(label: string) {
  paramDetailLabel.value = label;
  showParamDetail.value = true;
}

/**
 * 查看态势：携带战场与主题 query 跳转态势监控。
 * SituationMonitorPage 后期读取 battlefieldStore 或 route.query。
 */
function goViewSituation(themeId: string) {
  const bf = store.selectedBattlefield;
  if (!bf) return;
  navigateToSituationMonitor(bf.id, bf.name, themeId);
}

/**
 * 全球总览 · 管理战场：关闭弹窗并选中左侧对应战场。
 */
function onGlobalManageBattlefield(battlefieldId: string) {
  store.selectBattlefield(battlefieldId);
}

/**
 * 全球总览 · 查看态势：跳转态势监控（仅战场维度，无主题 id）。
 */
function onGlobalViewSituation(battlefieldId: string) {
  const bf = store.battlefields.find((b) => b.id === battlefieldId);
  if (!bf) return;
  store.selectBattlefield(battlefieldId);
  navigateToSituationMonitor(bf.id, bf.name);
}

/**
 * 跳转态势监控页；SituationMonitorPage 后期消费 query / battlefieldStore。
 */
function navigateToSituationMonitor(
  battlefieldId: string,
  battlefieldName: string,
  themeId?: string,
) {
  const bf = store.battlefields.find((b) => b.id === battlefieldId);
  const theme = themeId ? bf?.themes.find((t) => t.id === themeId) : undefined;
  // region 为英文区域名（对应 facilities.region），供态势页只显示该区域设施；Global/空则展示全部。
  // 内置战场与存量战场的 scope 可能没有 regionName，交由推导函数按 templatePresetId / bbox 兜底。
  const regionName = resolveBattlefieldRegionName(bf);
  router.push({
    path: "/",
    query: {
      battlefieldId,
      battlefieldName,
      ...(regionName ? { region: regionName } : {}),
      ...(themeId ? { themeId, themeName: theme?.name ?? "" } : {}),
    },
  });
}
</script>

<style scoped lang="scss">
@use "@/components/battlefield/battlefieldTokens.scss" as *;

.bf-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  padding: 20px 24px;
  overflow: hidden;
  color: $bf-text;
  background: $bf-bg;
}

.bf-page__layout {
  display: grid;
  flex: 1;
  grid-template-columns: 280px 1fr;
  gap: 16px;
  min-height: 0;
}

.bf-page__sidebar {
  min-height: 0;
  overflow: hidden;
}

.bf-page__main {
  min-height: 0;
  padding: 14px 16px;
  overflow-y: auto;
  background: rgba($bf-panel, 0.6);
  border: 1px solid $bf-border;
  border-radius: 10px;
}

@media (max-width: 900px) {
  .bf-page__layout {
    grid-template-columns: 1fr;
  }
}
</style>

<!-- 战场管理页 Element 控件：与全站暗色变量对齐的局部强化 -->
<style lang="scss">
.bf-page--dark-ui {
  .el-button--small {
    padding: 6px 12px;
    font-size: 12px;
  }

  .el-table .el-button.is-link {
    padding: 0 4px;
    font-size: 12px;
  }
}
</style>