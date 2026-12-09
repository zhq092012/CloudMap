<template>
  <!-- 左栏：战场列表（非主题列表）；搜索 + 共 N 个战场 -->
  <aside class="bf-sidebar">
    <el-input
      v-model="keyword"
      clearable
      placeholder="搜索战场名称"
      class="bf-sidebar__search"
    />
    <p class="bf-sidebar__count">共 {{ filtered.length }} 个战场</p>
    <ul class="bf-sidebar__list">
      <li
        v-for="item in filtered"
        :key="item.id"
        class="bf-sidebar__item"
        :class="{ 'is-active': item.id === store.selectedBattlefieldId }"
        @click="store.selectBattlefield(item.id)"
      >
        <span class="bf-sidebar__dot" aria-hidden="true" />
        <div class="bf-sidebar__body">
          <div class="bf-sidebar__name">{{ item.name }}</div>
          <div class="bf-sidebar__meta">
            {{ item.owner }} · {{ item.versionLabel }} ·
            {{ item.publishStatus === "draft" ? "草稿" : "已发布" }}
          </div>
        </div>
      </li>
    </ul>
  </aside>
</template>

<script setup lang="ts">
/**
 * 战场列表左栏：绑定 battlefieldStore.battlefields；
 * keyword 为本地 UI 态，过滤后条数即「共 N 个战场」。
 */
import { computed, ref } from "vue";
import { useBattlefieldStore } from "@/store/modules/battlefieldStore";

const store = useBattlefieldStore();
const keyword = ref("");

/**
 * 计算关键字过滤后的战场列表。
 * 返回 Battlefield[]。匹配战场名称（忽略大小写）。
 */
const filtered = computed(() => {
  const q = keyword.value.trim().toLowerCase();
  if (!q) return store.battlefields;
  return store.battlefields.filter((b) => b.name.toLowerCase().includes(q));
});
</script>

<style scoped lang="scss">
@use "./battlefieldTokens.scss" as *;

.bf-sidebar {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 12px;
  background: rgba($bf-panel, 0.95);
  border: 1px solid $bf-border;
  border-radius: 10px;
}

.bf-sidebar__search {
  flex: 0 0 auto;
}

.bf-sidebar__count {
  margin: 10px 2px 8px;
  font-size: 0.78rem;
  color: $bf-text-muted;
}

.bf-sidebar__list {
  flex: 1;
  min-height: 0;
  padding: 0;
  margin: 0;
  overflow-y: auto;
  list-style: none;
}

.bf-sidebar__item {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  padding: 10px 10px;
  margin-bottom: 6px;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 8px;
  transition: border-color 0.15s, background 0.15s;

  &:hover {
    background: rgba($bf-accent, 0.08);
  }

  &.is-active {
    background: rgba($bf-accent, 0.12);
    border-color: $bf-border-strong;
  }
}

.bf-sidebar__dot {
  flex: 0 0 auto;
  width: 8px;
  height: 8px;
  margin-top: 6px;
  background: $bf-text-muted;
  border-radius: 50%;

  .is-active & {
    background: $bf-accent;
  }
}

.bf-sidebar__name {
  font-size: 0.92rem;
  font-weight: 600;
  color: $bf-text;
}

.bf-sidebar__meta {
  margin-top: 4px;
  font-size: 0.75rem;
  color: $bf-text-muted;
}
</style>