<template>
  <el-dialog
    :model-value="visible"
    class="bf-publish-preview-dialog"
    width="520px"
    :show-close="false"
    :close-on-click-modal="false"
    align-center
    @update:model-value="emit('update:visible', $event)"
  >
    <template #header>
      <div class="bf-publish-preview__head">
        <span class="bf-publish-preview__title">
          配置发布预览 · {{ preview?.battlefieldName ?? "战场" }}
        </span>
        <el-button class="bf-publish-preview__close" text @click="close">关闭</el-button>
      </div>
    </template>

    <template v-if="preview">
      <h3 class="bf-publish-preview__lead">
        将更新 {{ preview.battlefieldName }} 的关注配置
      </h3>
      <p class="bf-publish-preview__sub">
        发布后新任务使用新配置；已有历史记录保留。
      </p>

      <dl class="bf-publish-preview__list">
        <div class="bf-publish-preview__row">
          <dt>适用主题</dt>
          <dd>{{ preview.applicableThemes }}</dd>
        </div>
        <div class="bf-publish-preview__row">
          <dt>关注范围</dt>
          <dd>{{ preview.scopeLine }}</dd>
        </div>
        <div class="bf-publish-preview__row">
          <dt>关注词</dt>
          <dd>{{ preview.keywordsLine }}</dd>
        </div>
        <div class="bf-publish-preview__row">
          <dt>观察窗口</dt>
          <dd>{{ preview.observationWindowLine }}</dd>
        </div>
        <div class="bf-publish-preview__row">
          <dt>配置版本</dt>
          <dd>{{ preview.versionFrom }} → {{ preview.versionTo }}</dd>
        </div>
      </dl>

      <p class="bf-publish-preview__note">沿用现有案例资料。</p>
    </template>

    <template #footer>
      <el-button @click="close">取消</el-button>
      <el-button type="primary" :disabled="!preview" @click="confirm">确认发布</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
/**
 * 查看修改并发布：发布前配置摘要预览（Mock 确认后写 store.publishBattlefield）。
 */
import { computed } from "vue";
import type { Battlefield } from "@/types/battlefieldManagement";
import {
  buildBattlefieldPublishPreview,
  type BattlefieldPublishPreviewModel,
} from "@/utils/battlefieldPublishPreview";

const props = defineProps<{
  visible: boolean;
  battlefield: Battlefield | undefined;
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  confirm: [];
}>();

const preview = computed((): BattlefieldPublishPreviewModel | null => {
  if (!props.battlefield) return null;
  return buildBattlefieldPublishPreview(props.battlefield);
});

function close() {
  emit("update:visible", false);
}

function confirm() {
  emit("confirm");
  emit("update:visible", false);
}
</script>

<style scoped lang="scss">
@use "../battlefieldTokens.scss" as *;

.bf-publish-preview__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bf-publish-preview__title {
  font-size: 1rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-publish-preview__close {
  color: $bf-text-muted !important;
}

.bf-publish-preview__lead {
  margin: 0 0 8px;
  font-size: 0.95rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-publish-preview__sub {
  margin: 0 0 16px;
  font-size: 0.8rem;
  line-height: 1.5;
  color: $bf-text-muted;
}

.bf-publish-preview__list {
  margin: 0 0 14px;
}

.bf-publish-preview__row {
  display: grid;
  grid-template-columns: 88px 1fr;
  gap: 12px;
  padding: 10px 0;
  font-size: 0.82rem;
  border-bottom: 1px solid rgba(26, 58, 99, 0.55);

  &:last-child {
    border-bottom: 0;
  }

  dt {
    margin: 0;
    color: $bf-text-muted;
  }

  dd {
    margin: 0;
    line-height: 1.45;
    color: $bf-text;
  }
}

.bf-publish-preview__note {
  margin: 0;
  font-size: 0.78rem;
  color: $bf-text-muted;
}
</style>