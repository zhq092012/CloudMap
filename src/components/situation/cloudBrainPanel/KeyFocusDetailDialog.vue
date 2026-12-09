<!-- 重点关注条目详情弹窗（Mock），样式对齐设计稿卡片形态 -->
<template>
  <el-dialog
    v-model="visible"
    append-to-body
    class="kf-detail-dialog"
    width="420px"
    :close-on-click-modal="true"
    :show-close="true"
    @closed="emit('closed')"
  >
    <template #header>
      <div v-if="detail" class="kf-detail-dialog__head">
        <span class="kf-detail-dialog__icon" aria-hidden="true">{{ detail.icon }}</span>
        <div class="kf-detail-dialog__titles">
          <h2 class="kf-detail-dialog__title">{{ detail.title }}</h2>
          <div class="kf-detail-dialog__code">{{ detail.code }}</div>
        </div>
      </div>
    </template>

    <div v-if="detail" class="kf-detail-dialog__body">
      <div class="kf-detail-dialog__stats">
        <div class="kf-stat">
          <span class="kf-stat__label">事件类型</span>
          <span class="kf-stat__val">{{ detail.eventType }}</span>
        </div>
        <div class="kf-stat">
          <span class="kf-stat__label">发生时刻</span>
          <span class="kf-stat__val">{{ detail.occurredAt }}</span>
        </div>
      </div>

      <section class="kf-block">
        <h3 class="kf-block__title">事件详情</h3>
        <dl class="kf-kv">
          <div class="kf-kv__row">
            <dt>交战双方</dt>
            <dd>{{ detail.parties }}</dd>
          </div>
          <div class="kf-kv__row">
            <dt>持续时间</dt>
            <dd>{{ detail.duration }}</dd>
          </div>
          <div class="kf-kv__row">
            <dt>距离核设施</dt>
            <dd>{{ detail.distanceToFacility }}</dd>
          </div>
          <div class="kf-kv__row">
            <dt>当前状态</dt>
            <dd>{{ detail.currentStatus }}</dd>
          </div>
        </dl>
      </section>

      <section class="kf-block kf-block--summary">
        <h3 class="kf-block__title">摘要</h3>
        <p class="kf-block__text">{{ detail.summary }}</p>
      </section>
    </div>

    <template #footer>
      <div class="kf-detail-dialog__footer">
        <button type="button" class="link-btn" @click="emit('brain-read')">查看云脑解读 →</button>
        <button type="button" class="foot-btn" @click="emit('locate')">定位</button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { getKeyFocusDetail } from "@/mock/keyFocusDetail";

const visible = defineModel<boolean>({ required: true });

const props = defineProps<{
  /** 打开详情的重点关注条目 id */
  focusItemId?: string;
}>();

const emit = defineEmits<{
  closed: [];
  locate: [];
  "brain-read": [];
}>();

/**
 * 根据列表项 id 解析详情 Mock。
 * 返回 KeyFocusDetail | undefined；id 缺失或未知时不展示正文。
 */
const detail = computed(() => {
  if (!props.focusItemId) return undefined;
  return getKeyFocusDetail(props.focusItemId);
});
</script>

<style scoped lang="scss">
.kf-detail-dialog__head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.kf-detail-dialog__icon {
  font-size: 14px;
  color: #9ca3af;
  line-height: 1.2;
  margin-top: 2px;
}

.kf-detail-dialog__titles {
  min-width: 0;
}

.kf-detail-dialog__title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #f9fafb;
  line-height: 1.35;
}

.kf-detail-dialog__code {
  margin-top: 4px;
  font-size: 11px;
  color: #6b7280;
  font-family: ui-monospace, monospace;
}

.kf-detail-dialog__body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.kf-detail-dialog__stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0;
  padding: 10px 0 12px;
  border-bottom: 1px solid #2d3a4d60;
}

.kf-stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0 8px;
}

.kf-stat:first-child {
  border-right: 1px solid #2d3a4d60;
  padding-left: 0;
}

.kf-stat__label {
  font-size: 10.5px;
  color: #6b7280;
}

.kf-stat__val {
  font-size: 14px;
  font-weight: 600;
  color: #f3f4f6;
}

.kf-block__title {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 600;
  color: #9ca3af;
  letter-spacing: 0.02em;
}

.kf-kv {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.kf-kv__row {
  display: grid;
  grid-template-columns: 72px 1fr;
  gap: 8px;
  font-size: 11.5px;
  line-height: 1.45;
}

.kf-kv__row dt {
  margin: 0;
  color: #6b7280;
}

.kf-kv__row dd {
  margin: 0;
  color: #e5e7eb;
}

.kf-block--summary {
  padding-top: 12px;
  border-top: 1px solid #2d3a4d60;
}

.kf-block__text {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.55;
  color: #cbd5e1;
}

.kf-detail-dialog__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.link-btn {
  padding: 0;
  font-size: 12px;
  color: #3b82f6;
  background: none;
  border: none;
  cursor: pointer;
}

.link-btn:hover {
  color: #60a5fa;
}

.foot-btn {
  padding: 4px 10px;
  font-size: 11.5px;
  color: #9ca3af;
  background: transparent;
  border: 1px solid #2d3a4d;
  border-radius: 4px;
  cursor: pointer;
}

.foot-btn:hover {
  color: #e5e7eb;
  border-color: #3d4d64;
}
</style>

<style lang="scss">
.kf-detail-dialog.el-dialog {
  background: #111827;
  border: 1px solid #2d3a4d;
  border-radius: 8px;
}

.kf-detail-dialog .el-dialog__header {
  margin-right: 0;
  padding: 14px 16px 8px;
  border-bottom: none;
}

.kf-detail-dialog .el-dialog__body {
  padding: 0 16px 8px;
  color: #e5e7eb;
}

.kf-detail-dialog .el-dialog__footer {
  padding: 10px 16px 14px;
  border-top: 1px solid #2d3a4d50;
}

.kf-detail-dialog .el-dialog__headerbtn .el-dialog__close {
  color: #6b7280;
}

.kf-detail-dialog .el-dialog__headerbtn:hover .el-dialog__close {
  color: #cbd5e1;
}
</style>