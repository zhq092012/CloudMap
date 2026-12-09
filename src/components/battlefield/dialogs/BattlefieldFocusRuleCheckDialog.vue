<template>
  <el-dialog
    :model-value="visible"
    class="bf-focus-rule-dialog"
    width="560px"
    :show-close="false"
    :close-on-click-modal="false"
    align-center
    @update:model-value="emit('update:visible', $event)"
  >
    <template #header>
      <div class="bf-focus-rule__head">
        <span class="bf-focus-rule__title">
          关注规则检查 · {{ battlefield?.name ?? "战场" }}
        </span>
        <el-button class="bf-focus-rule__close" text @click="close">关闭</el-button>
      </div>
    </template>

    <template v-if="summary">
      <h3 class="bf-focus-rule__lead">这些关键词会筛选出什么？</h3>
      <p class="bf-focus-rule__sub">
        本地测试材料，用于核对关注内容，不计入业务资料。
      </p>

      <p class="bf-focus-rule__stats">
        {{ summary.relevantCount }} 条与关键词相关 / {{ summary.totalCount }} 条测试材料
      </p>
      <p class="bf-focus-rule__keywords">
        关注：{{ keywordsLine }}
      </p>

      <ul class="bf-focus-rule__list">
        <li v-for="item in summary.items" :key="item.id" class="bf-focus-rule__item">
          <span
            class="bf-focus-rule__tag"
            :class="item.relevant ? 'bf-focus-rule__tag--hit' : 'bf-focus-rule__tag--miss'"
          >
            {{ item.relevant ? "相关" : "不纳入" }}
          </span>
          <div class="bf-focus-rule__item-body">
            <p class="bf-focus-rule__item-title">{{ item.title }}</p>
            <p class="bf-focus-rule__item-reason">{{ item.reason }}</p>
          </div>
        </li>
      </ul>

      <p class="bf-focus-rule__footnote">
        仅检验概念词匹配。缺少位置与历史基线，不生成异常结论。
      </p>
    </template>

    <template #footer>
      <el-button @click="close">关闭</el-button>
      <el-button type="primary" @click="viewPublishDiff">查看发布差异</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
/**
 * 检验关注规则：本地测试材料与战场关注词 Mock 匹配；可跳转发布预览。
 */
import { computed } from "vue";
import type { Battlefield } from "@/types/battlefieldManagement";
import { runFocusRuleCheck } from "@/utils/battlefieldFocusRuleCheck";

const props = defineProps<{
  visible: boolean;
  battlefield: Battlefield | undefined;
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  /** 关闭本弹窗并打开发布预览 */
  "view-publish-diff": [];
}>();

/**
 * 计算当前战场的规则检验汇总。
 */
const summary = computed(() => {
  if (!props.battlefield) return null;
  return runFocusRuleCheck(props.battlefield.focusContent.keywords);
});

/**
 * 计算关注词展示串。
 * 返回 string。
 */
const keywordsLine = computed(() => {
  if (!summary.value || summary.value.keywords.length === 0) return "（未配置）";
  return summary.value.keywords.join("、");
});

function close() {
  emit("update:visible", false);
}

function viewPublishDiff() {
  emit("update:visible", false);
  emit("view-publish-diff");
}
</script>

<style scoped lang="scss">
@use "../battlefieldTokens.scss" as *;

.bf-focus-rule__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bf-focus-rule__title {
  font-size: 1rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-focus-rule__close {
  color: $bf-text-muted !important;
}

.bf-focus-rule__lead {
  margin: 0 0 6px;
  font-size: 0.92rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-focus-rule__sub {
  margin: 0 0 14px;
  font-size: 0.78rem;
  line-height: 1.5;
  color: $bf-text-muted;
}

.bf-focus-rule__stats {
  margin: 0 0 6px;
  font-size: 0.82rem;
  color: $bf-text;
}

.bf-focus-rule__keywords {
  margin: 0 0 14px;
  font-size: 0.8rem;
  color: $bf-text-muted;
}

.bf-focus-rule__list {
  padding: 0;
  margin: 0 0 12px;
  list-style: none;
}

.bf-focus-rule__item {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 12px 0;
  border-top: 1px solid $bf-border;
}

.bf-focus-rule__tag {
  flex-shrink: 0;
  padding: 2px 10px;
  font-size: 0.72rem;
  border-radius: 4px;

  &--hit {
    color: #93c5fd;
    background: rgba(59, 130, 246, 0.15);
    border: 1px solid rgba(96, 165, 250, 0.45);
  }

  &--miss {
    color: $bf-text-muted;
    background: rgba(55, 65, 81, 0.5);
    border: 1px solid $bf-border;
  }
}

.bf-focus-rule__item-title {
  margin: 0 0 4px;
  font-size: 0.85rem;
  color: $bf-text;
}

.bf-focus-rule__item-reason {
  margin: 0;
  font-size: 0.75rem;
  color: $bf-text-muted;
}

.bf-focus-rule__footnote {
  margin: 0;
  font-size: 0.72rem;
  line-height: 1.5;
  color: $bf-text-muted;
}
</style>