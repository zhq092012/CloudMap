<template>
  <!-- 战场管理路由页：左栏战场列表 + 右侧详情；业务数据在 battlefieldStore -->
  <div class="bf-page bf-page--dark-ui">
    <BattlefieldPageHeader @global-space="showGlobalSpace = true" @create="showCreate = true" />

    <div class="bf-page__layout">
      <BattlefieldSidebar class="bf-page__sidebar" />
      <main class="bf-page__main">
        <BattlefieldDetailPanel
          @open-config-v1="openConfigV1"
          @edit-battlefield="showEditBattlefield = true"
          @publish="openPublishConfirm"
          @adjust-scope="showScope = true"
          @view-situation="goViewSituation"
          @edit-theme="openEditTheme"
          @progress-theme="openProgressTheme"
          @archive-theme="openArchiveTheme"
        />

        <BattlefieldConfigV1Section
          v-if="configV1Visible"
          ref="configV1Ref"
          @param-detail="openParamDetail"
        />
      </main>
    </div>

    <BattlefieldCreateDialog v-model:visible="showCreate" @submit="onCreate" />
    <BattlefieldEditBattlefieldDialog
      v-model:visible="showEditBattlefield"
      :battlefield="store.selectedBattlefield"
      @submit="onEditBattlefield"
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
    <BattlefieldConfirmDialog
      v-model:visible="showConfirm"
      :title="confirmTitle"
      :message="confirmMessage"
      @confirm="onConfirmAction"
    />
  </div>
</template>

<script setup lang="ts">
/**
 * 战场管理页：挂载时灌入 Mock；弹窗 UI 态在本页，写入通过 battlefieldStore actions。
 */
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { useBattlefieldStore } from "@/store/modules/battlefieldStore";
import BattlefieldPageHeader from "@/components/battlefield/BattlefieldPageHeader.vue";
import BattlefieldSidebar from "@/components/battlefield/BattlefieldSidebar.vue";
import BattlefieldDetailPanel from "@/components/battlefield/BattlefieldDetailPanel.vue";
import BattlefieldConfigV1Section from "@/components/battlefield/BattlefieldConfigV1Section.vue";
import BattlefieldCreateDialog from "@/components/battlefield/dialogs/BattlefieldCreateDialog.vue";
import BattlefieldEditBattlefieldDialog from "@/components/battlefield/dialogs/BattlefieldEditBattlefieldDialog.vue";
import BattlefieldThemeEditDialog from "@/components/battlefield/dialogs/BattlefieldThemeEditDialog.vue";
import BattlefieldThemeProgressDialog from "@/components/battlefield/dialogs/BattlefieldThemeProgressDialog.vue";
import BattlefieldScopeMapDialog from "@/components/battlefield/dialogs/BattlefieldScopeMapDialog.vue";
import BattlefieldGlobalSpaceDialog from "@/components/battlefield/dialogs/BattlefieldGlobalSpaceDialog.vue";
import BattlefieldParamDetailDialog from "@/components/battlefield/dialogs/BattlefieldParamDetailDialog.vue";
import BattlefieldConfirmDialog from "@/components/battlefield/dialogs/BattlefieldConfirmDialog.vue";
import type {
  BattlefieldScope,
  LongTermTheme,
  LongTermThemeEditPayload,
} from "@/types/battlefieldManagement";

const store = useBattlefieldStore();
const router = useRouter();

const configV1Visible = ref(false);
const configV1Ref = ref<InstanceType<typeof BattlefieldConfigV1Section> | null>(null);

const showCreate = ref(false);
const showEditBattlefield = ref(false);
const showThemeEdit = ref(false);
const showThemeProgress = ref(false);
const showScope = ref(false);
const showGlobalSpace = ref(false);
const showParamDetail = ref(false);
const showConfirm = ref(false);

const paramDetailLabel = ref("");
const activeThemeId = ref<string | null>(null);
const confirmTitle = ref("");
const confirmMessage = ref("");
const confirmKind = ref<"publish" | "archive">("publish");

/**
 * 计算当前操作中的主题行。
 * 返回 LongTermTheme | null。
 */
const activeTheme = computed((): LongTermTheme | null => {
  if (!activeThemeId.value) return null;
  return store.selectedThemes.find((t) => t.id === activeThemeId.value) ?? null;
});

onMounted(() => {
  store.loadBattlefieldsFromMock();
});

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

function onCreate(payload: { name: string; owner?: string }) {
  store.createBattlefield(payload);
  ElMessage.success("已创建战场（Mock）");
}

function onEditBattlefield(payload: {
  name: string;
  owner: string;
  dataStatusLabel: string;
  patrolConfigLabel: string;
  focusTags: string[];
}) {
  const id = store.selectedBattlefieldId;
  if (!id) return;
  store.updateBattlefieldMeta(id, {
    name: payload.name,
    owner: payload.owner,
    dataStatusLabel: payload.dataStatusLabel,
    patrolConfigLabel: payload.patrolConfigLabel,
  });
  store.updateFocusContent(id, {
    keywords: payload.focusTags,
    excludes: store.selectedFocusContent?.excludes ?? [],
  });
  ElMessage.success("已保存战场信息（Mock）");
}

function openPublishConfirm() {
  confirmKind.value = "publish";
  confirmTitle.value = "全量发布并应用";
  confirmMessage.value = "确认将当前战场配置全量发布并应用？后期对接发布 API。";
  showConfirm.value = true;
}

function openArchiveTheme(themeId: string) {
  activeThemeId.value = themeId;
  confirmKind.value = "archive";
  confirmTitle.value = "归档主题";
  confirmMessage.value = "确认归档该长期主题事件？";
  showConfirm.value = true;
}

function onConfirmAction() {
  const bfId = store.selectedBattlefieldId;
  if (!bfId) return;
  if (confirmKind.value === "publish") {
    store.publishBattlefield(bfId);
    ElMessage.success("已发布（Mock）");
  } else if (activeThemeId.value) {
    store.archiveTheme(bfId, activeThemeId.value);
    ElMessage.success("已归档（Mock）");
  }
}

function onScopeSubmit(scope: BattlefieldScope) {
  const id = store.selectedBattlefieldId;
  if (!id) return;
  store.updateBattlefieldScope(id, scope);
  ElMessage.success("已更新战场范围（Mock）");
}

function openEditTheme(themeId: string) {
  activeThemeId.value = themeId;
  showThemeEdit.value = true;
}

function openProgressTheme(themeId: string) {
  activeThemeId.value = themeId;
  showThemeProgress.value = true;
}

function onEditTheme(payload: LongTermThemeEditPayload) {
  const bfId = store.selectedBattlefieldId;
  if (!bfId || !activeThemeId.value) return;
  store.updateTheme(bfId, activeThemeId.value, payload);
  ElMessage.success("已保存主题配置（Mock）");
}

function onThemeProgress(note: string) {
  const bfId = store.selectedBattlefieldId;
  if (!bfId || !activeThemeId.value) return;
  store.recordThemeProgress(bfId, activeThemeId.value, note);
  ElMessage.success("已记录进展（Mock）");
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
  router.push({
    path: "/",
    query: {
      battlefieldId,
      battlefieldName,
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