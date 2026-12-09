/**
 * 战场管理全局状态。
 * SituationMonitorPage 后续可消费 selectedBattlefield / themes，与战场管理页共用选中战场上下文。
 */
import { defineStore } from "pinia";
import {
  createInitialBattlefieldsMock,
  DEFAULT_BATTLEFIELD_ID,
} from "@/mock/battlefieldManagement";
import type {
  AnalysisDataConfig,
  Battlefield,
  BattlefieldScope,
  LongTermTheme,
  LongTermThemeStatus,
  OperationalStrategy,
} from "@/types/battlefieldManagement";

interface BattlefieldState {
  /** 全部战场（含主题与配置） */
  battlefields: Battlefield[];
  /** 当前选中战场 id */
  selectedBattlefieldId: string | null;
  /** Mock/API 是否已初始化 */
  listLoaded: boolean;
}

function cloneBattlefields(list: Battlefield[]): Battlefield[] {
  return structuredClone(list);
}

function findBattlefieldIndex(state: BattlefieldState, id: string): number {
  return state.battlefields.findIndex((b) => b.id === id);
}

export const useBattlefieldStore = defineStore("battlefield", {
  state: (): BattlefieldState => ({
    battlefields: [],
    selectedBattlefieldId: null,
    listLoaded: false,
  }),

  getters: {
    /**
     * 计算战场总数。
     * 返回 number。供左栏「共 N 个战场」在未过滤时的参考。
     */
    battlefieldCount(state): number {
      return state.battlefields.length;
    },

    /**
     * 计算当前选中的战场完整对象。
     * 返回 Battlefield | undefined。无选中或 id 不存在时为 undefined。
     */
    selectedBattlefield(state): Battlefield | undefined {
      if (!state.selectedBattlefieldId) return undefined;
      return state.battlefields.find((b) => b.id === state.selectedBattlefieldId);
    },

    /**
     * 计算当前战场的长期主题列表。
     * 返回 LongTermTheme[]。无选中战场时为空数组。
     */
    selectedThemes(): LongTermTheme[] {
      return this.selectedBattlefield?.themes ?? [];
    },

    /**
     * 计算当前战场空间范围。
     * 返回 BattlefieldScope | undefined。
     */
    selectedScope(): BattlefieldScope | undefined {
      return this.selectedBattlefield?.scope;
    },

    /**
     * 计算当前战场关注内容标签。
     * 返回 string[]。
     */
    selectedFocusContent(): string[] {
      return this.selectedBattlefield?.focusContent ?? [];
    },

    /**
     * 计算当前战场运行策略。
     * 返回 OperationalStrategy | undefined。
     */
    selectedOperationalStrategy(): OperationalStrategy | undefined {
      return this.selectedBattlefield?.operationalStrategy;
    },

    /**
     * 计算当前战场分析与数据配置。
     * 返回 AnalysisDataConfig | undefined。
     */
    selectedAnalysisDataConfig(): AnalysisDataConfig | undefined {
      return this.selectedBattlefield?.analysisDataConfig;
    },
  },

  actions: {
    /**
     * 从 Mock 灌入战场列表（本期数据源）。
     * 若尚未选中战场，默认选中俄乌战场。
     */
    loadBattlefieldsFromMock() {
      if (this.listLoaded && this.battlefields.length > 0) return;
      this.battlefields = cloneBattlefields(createInitialBattlefieldsMock());
      this.listLoaded = true;
      if (!this.selectedBattlefieldId) {
        this.selectedBattlefieldId = DEFAULT_BATTLEFIELD_ID;
      } else if (!this.battlefields.some((b) => b.id === this.selectedBattlefieldId)) {
        this.selectedBattlefieldId = DEFAULT_BATTLEFIELD_ID;
      }
    },

    /**
     * 从后端拉取战场列表（占位，后期对接 API）。
     */
    async loadBattlefields() {
      throw new Error("loadBattlefields: 请对接 listBattlefields API 后实现");
    },

    /**
     * 切换当前选中战场。
     * @param id 战场 id
     */
    selectBattlefield(id: string) {
      const exists = this.battlefields.some((b) => b.id === id);
      if (!exists) {
        throw new Error(`selectBattlefield: 未知战场 id=${id}`);
      }
      this.selectedBattlefieldId = id;
    },

    /**
     * 新建战场（Mock 本地写入）。
     */
    createBattlefield(payload: { name: string; owner?: string }) {
      const id = `bf-${Date.now()}`;
      const bf: Battlefield = {
        id,
        name: payload.name.trim(),
        owner: payload.owner?.trim() || "区域管理员",
        versionLabel: "v1",
        publishStatus: "draft",
        hasPendingChanges: true,
        dataStatusLabel: "待接入",
        patrolConfigLabel: "近24小时 • 每60分钟",
        scope: {
          crs: "WGS84",
          bbox: { south: 20, west: 30, north: 35, east: 50 },
        },
        focusContent: [],
        operationalStrategy: {
          monitoringWindow: "近24小时",
          updateFrequency: "每60分钟",
        },
        analysisDataConfig: structuredClone(
          createInitialBattlefieldsMock()[0].analysisDataConfig,
        ),
        themes: [],
      };
      this.battlefields.push(bf);
      this.selectedBattlefieldId = id;
    },

    /**
     * 更新战场元数据（名称、负责人等）。
     */
    updateBattlefieldMeta(
      id: string,
      patch: Partial<Pick<Battlefield, "name" | "owner" | "dataStatusLabel" | "patrolConfigLabel">>,
    ) {
      const idx = findBattlefieldIndex(this, id);
      if (idx < 0) throw new Error(`updateBattlefieldMeta: 未知战场 id=${id}`);
      Object.assign(this.battlefields[idx], patch);
      this.battlefields[idx].hasPendingChanges = true;
    },

    /**
     * 全量发布并应用当前战场配置（Mock）。
     */
    publishBattlefield(id: string) {
      const idx = findBattlefieldIndex(this, id);
      if (idx < 0) throw new Error(`publishBattlefield: 未知战场 id=${id}`);
      const bf = this.battlefields[idx];
      bf.publishStatus = "published";
      bf.hasPendingChanges = false;
    },

    /**
     * 更新战场空间范围。
     */
    updateBattlefieldScope(id: string, scope: BattlefieldScope) {
      const idx = findBattlefieldIndex(this, id);
      if (idx < 0) throw new Error(`updateBattlefieldScope: 未知战场 id=${id}`);
      this.battlefields[idx].scope = structuredClone(scope);
      this.battlefields[idx].hasPendingChanges = true;
    },

    /**
     * 更新关注内容标签。
     */
    updateFocusContent(id: string, tags: string[]) {
      const idx = findBattlefieldIndex(this, id);
      if (idx < 0) throw new Error(`updateFocusContent: 未知战场 id=${id}`);
      this.battlefields[idx].focusContent = [...tags];
      this.battlefields[idx].hasPendingChanges = true;
    },

    /**
     * 更新运行策略。
     */
    updateOperationalStrategy(id: string, strategy: OperationalStrategy) {
      const idx = findBattlefieldIndex(this, id);
      if (idx < 0) throw new Error(`updateOperationalStrategy: 未知战场 id=${id}`);
      this.battlefields[idx].operationalStrategy = structuredClone(strategy);
      this.battlefields[idx].hasPendingChanges = true;
    },

    /**
     * 更新分析与数据配置。
     */
    updateAnalysisDataConfig(id: string, config: AnalysisDataConfig) {
      const idx = findBattlefieldIndex(this, id);
      if (idx < 0) throw new Error(`updateAnalysisDataConfig: 未知战场 id=${id}`);
      this.battlefields[idx].analysisDataConfig = structuredClone(config);
      this.battlefields[idx].hasPendingChanges = true;
    },

    /**
     * 编辑长期主题事件。
     */
    updateTheme(
      battlefieldId: string,
      themeId: string,
      patch: Partial<Pick<LongTermTheme, "name" | "participants" | "progressNotes">>,
    ) {
      const bf = this.battlefields.find((b) => b.id === battlefieldId);
      if (!bf) throw new Error(`updateTheme: 未知战场 id=${battlefieldId}`);
      const theme = bf.themes.find((t) => t.id === themeId);
      if (!theme) throw new Error(`updateTheme: 未知主题 id=${themeId}`);
      Object.assign(theme, patch);
    },

    /**
     * 归档长期主题事件。
     */
    archiveTheme(battlefieldId: string, themeId: string) {
      const bf = this.battlefields.find((b) => b.id === battlefieldId);
      if (!bf) throw new Error(`archiveTheme: 未知战场 id=${battlefieldId}`);
      const theme = bf.themes.find((t) => t.id === themeId);
      if (!theme) throw new Error(`archiveTheme: 未知主题 id=${themeId}`);
      theme.status = "archived" satisfies LongTermThemeStatus;
    },

    /**
     * 记录主题进展备注（Mock）。
     */
    recordThemeProgress(battlefieldId: string, themeId: string, note: string) {
      this.updateTheme(battlefieldId, themeId, { progressNotes: note });
    },
  },

  persist: {
    pick: ["battlefields", "selectedBattlefieldId", "listLoaded"],
  },
});