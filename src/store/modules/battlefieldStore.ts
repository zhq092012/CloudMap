/**
 * 战场管理全局状态。
 * SituationMonitorPage 后续可消费 selectedBattlefield / themes，与战场管理页共用选中战场上下文。
 */
import { defineStore } from "pinia";
import {
  DEFAULT_ANALYSIS_ONTOLOGY_ROWS,
  DEFAULT_ANALYSIS_WORKFLOW_NODES,
} from "@/mock/battlefieldAnalysisConfig";
import {
  createInitialBattlefieldsMock,
  DEFAULT_BATTLEFIELD_ID,
} from "@/mock/battlefieldManagement";
import type {
  AnalysisDataConfig,
  Battlefield,
  BattlefieldCreateWizardSubmit,
  BattlefieldScope,
  FocusContent,
  LongTermTheme,
  LongTermThemeEditPayload,
  LongTermThemeStatus,
  OperationalStrategy,
} from "@/types/battlefieldManagement";
import {
  getScopePresetById,
} from "@/utils/battlefieldCreateWizard";
import { formatPatrolConfigLabel } from "@/utils/battlefieldDisplay";
import { bumpBattlefieldVersionLabel } from "@/utils/battlefieldPublishPreview";
import { isValidScopeBBox } from "@/utils/leafletOfflineMap";

const DEFAULT_OPERATIONAL_STRATEGY: OperationalStrategy = {
  observationWindowHours: 24,
  updateIntervalMinutes: 60,
  assistanceMode: "analysis_human_confirm",
};

/** 长期主题扩展字段默认值（persist 缺字段时补齐） */
const DEFAULT_THEME_EXTRAS: Pick<
  LongTermTheme,
  | "purpose"
  | "keyFocus"
  | "relatedKeywords"
  | "themeKind"
  | "phase"
  | "observationWindowHours"
  | "scopeDisplayLabel"
  | "initialStatusLabel"
> = {
  purpose: "",
  keyFocus: [],
  relatedKeywords: [],
  themeKind: "long_situational_topic",
  phase: "data_pending",
  observationWindowHours: 24,
  scopeDisplayLabel: "战场关注区",
  initialStatusLabel: "草稿",
};

/** 将 persist 旧主题结构迁移为当前 LongTermTheme 形态 */
function normalizeThemeShape(theme: LongTermTheme, seed?: LongTermTheme) {
  const raw = theme as LongTermTheme & Record<string, unknown>;
  if (typeof raw.purpose !== "string") {
    raw.purpose = seed?.purpose ?? DEFAULT_THEME_EXTRAS.purpose;
  }
  const keyFocusRaw: unknown = raw.keyFocus;
  if (Array.isArray(keyFocusRaw)) {
    raw.keyFocus = keyFocusRaw.filter((s): s is string => typeof s === "string");
  } else if (typeof keyFocusRaw === "string") {
    raw.keyFocus = keyFocusRaw
      .split(/[,，]/)
      .map((s: string) => s.trim())
      .filter(Boolean);
  } else {
    raw.keyFocus = seed?.keyFocus ? [...seed.keyFocus] : [...DEFAULT_THEME_EXTRAS.keyFocus];
  }
  if (!Array.isArray(raw.relatedKeywords)) {
    raw.relatedKeywords = seed?.relatedKeywords
      ? [...seed.relatedKeywords]
      : [...DEFAULT_THEME_EXTRAS.relatedKeywords];
  }
  if (!raw.themeKind) {
    raw.themeKind = seed?.themeKind ?? DEFAULT_THEME_EXTRAS.themeKind;
  }
  if (!raw.phase) {
    raw.phase = seed?.phase ?? DEFAULT_THEME_EXTRAS.phase;
  }
  if (
    typeof raw.observationWindowHours !== "number" ||
    !Number.isFinite(raw.observationWindowHours)
  ) {
    raw.observationWindowHours =
      seed?.observationWindowHours ?? DEFAULT_THEME_EXTRAS.observationWindowHours;
  }
  if (!raw.scopeDisplayLabel) {
    raw.scopeDisplayLabel = seed?.scopeDisplayLabel ?? DEFAULT_THEME_EXTRAS.scopeDisplayLabel;
  }
  if (!raw.initialStatusLabel) {
    raw.initialStatusLabel = seed?.initialStatusLabel ?? DEFAULT_THEME_EXTRAS.initialStatusLabel;
  }
}

/** 将 persist 旧结构迁移为当前 FocusContent / OperationalStrategy 形态 */
function normalizeBattlefieldShape(bf: Battlefield, seed?: Battlefield) {
  const rawFocus = bf.focusContent as FocusContent | string[] | undefined;
  if (Array.isArray(rawFocus)) {
    bf.focusContent = {
      keywords: [...rawFocus],
      excludes: seed?.focusContent.excludes ?? [],
    };
  } else if (!rawFocus || !Array.isArray(rawFocus.keywords)) {
    bf.focusContent = seed?.focusContent
      ? structuredClone(seed.focusContent)
      : { keywords: [], excludes: [] };
  }

  const strategy = bf.operationalStrategy as OperationalStrategy & {
    monitoringWindow?: string;
    updateFrequency?: string;
  };
  if (strategy.observationWindowHours == null || strategy.updateIntervalMinutes == null) {
    bf.operationalStrategy = seed?.operationalStrategy
      ? structuredClone(seed.operationalStrategy)
      : structuredClone(DEFAULT_OPERATIONAL_STRATEGY);
  } else {
    if (!strategy.assistanceMode) {
      strategy.assistanceMode = "analysis_human_confirm";
    }
    bf.operationalStrategy = {
      observationWindowHours: strategy.observationWindowHours,
      updateIntervalMinutes: strategy.updateIntervalMinutes,
      assistanceMode: strategy.assistanceMode,
    };
  }
  bf.patrolConfigLabel = formatPatrolConfigLabel(bf.operationalStrategy);

  if (!bf.scope?.crs) {
    bf.scope = seed?.scope
      ? structuredClone(seed.scope)
      : { crs: "WGS84", bbox: { south: 20, west: 30, north: 35, east: 50 } };
  } else if (!isValidScopeBBox(bf.scope.bbox)) {
    bf.scope.bbox = seed?.scope.bbox
      ? structuredClone(seed.scope.bbox)
      : { south: 20, west: 30, north: 35, east: 50 };
  }
  if (!bf.scope.displayLabel && seed?.scope?.displayLabel) {
    bf.scope.displayLabel = seed.scope.displayLabel;
  }
  if (!bf.scope.templatePresetId && seed?.scope?.templatePresetId) {
    bf.scope.templatePresetId = seed.scope.templatePresetId;
  }
  if (!bf.scope.boundaryGeoJson && seed?.scope?.boundaryGeoJson) {
    bf.scope.boundaryGeoJson = seed.scope.boundaryGeoJson;
  }

  for (const theme of bf.themes) {
    const seedTheme = seed?.themes.find((t) => t.id === theme.id);
    normalizeThemeShape(theme, seedTheme);
  }

  normalizeAnalysisConfig(bf.analysisDataConfig, seed?.analysisDataConfig);
}

/** persist 旧 analysisDataConfig 补齐流程与本体字段 */
function normalizeAnalysisConfig(cfg: AnalysisDataConfig, seed?: AnalysisDataConfig) {
  if (!Array.isArray(cfg.capabilities)) {
    cfg.capabilities = seed?.capabilities ? structuredClone(seed.capabilities) : [];
  }
  if (!Array.isArray(cfg.dataSources)) {
    cfg.dataSources = seed?.dataSources ? structuredClone(seed.dataSources) : [];
  }
  if (!Array.isArray(cfg.versionRecords)) {
    cfg.versionRecords = seed?.versionRecords ? structuredClone(seed.versionRecords) : [];
  }
  if (!Array.isArray(cfg.workflowNodes) || cfg.workflowNodes.length === 0) {
    cfg.workflowNodes = seed?.workflowNodes
      ? seed.workflowNodes.map((n) => ({ ...n }))
      : DEFAULT_ANALYSIS_WORKFLOW_NODES.map((n) => ({ ...n }));
  }
  if (!Array.isArray(cfg.ontologyRows) || cfg.ontologyRows.length === 0) {
    cfg.ontologyRows = seed?.ontologyRows
      ? seed.ontologyRows.map((r) => ({ ...r }))
      : DEFAULT_ANALYSIS_ONTOLOGY_ROWS.map((r) => ({ ...r }));
  }
}

export function cloneAnalysisDataConfig(cfg: AnalysisDataConfig): AnalysisDataConfig {
  return {
    capabilities: cfg.capabilities.map((c) => ({ ...c })),
    dataSources: cfg.dataSources.map((d) => ({ ...d })),
    versionRecords: cfg.versionRecords.map((v) => ({ ...v })),
    workflowNodes: cfg.workflowNodes.map((n) => ({ ...n })),
    ontologyRows: cfg.ontologyRows.map((r) => ({ ...r })),
  };
}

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
     * 计算当前战场关注内容配置。
     * 返回 FocusContent | undefined。
     */
    selectedFocusContent(): FocusContent | undefined {
      return this.selectedBattlefield?.focusContent;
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
      if (!this.listLoaded || this.battlefields.length === 0) {
        this.battlefields = cloneBattlefields(createInitialBattlefieldsMock());
        this.listLoaded = true;
      } else {
        const seed = createInitialBattlefieldsMock();
        for (const bf of this.battlefields) {
          const hit = seed.find((s) => s.id === bf.id);
          if (!bf.overviewDescription) {
            bf.overviewDescription = hit?.overviewDescription ?? "暂无简介";
          }
          normalizeBattlefieldShape(bf, hit);
        }
      }
      for (const bf of this.battlefields) {
        const hit = createInitialBattlefieldsMock().find((s) => s.id === bf.id);
        normalizeBattlefieldShape(bf, hit);
      }
      if (!this.selectedBattlefieldId) {
        this.selectedBattlefieldId = DEFAULT_BATTLEFIELD_ID;
      } else if (!this.battlefields.some((b) => b.id === this.selectedBattlefieldId)) {
        this.selectedBattlefieldId = DEFAULT_BATTLEFIELD_ID;
      }
    },

    /**
     * 从后端拉取战场列表；后端不可用时回退 Mock，保证页面可用。
     */
    async loadBattlefields() {
      try {
        const { listBattlefields } = await import("@/api/battlefieldManagement");
        const list = await listBattlefields();
        this.battlefields = cloneBattlefields(list);
        this.listLoaded = true;
        for (const bf of this.battlefields) {
          normalizeBattlefieldShape(bf);
        }
        if (!this.selectedBattlefieldId || !this.battlefields.some((b) => b.id === this.selectedBattlefieldId)) {
          this.selectedBattlefieldId = this.battlefields[0]?.id ?? DEFAULT_BATTLEFIELD_ID;
        }
      } catch (error) {
        console.warn("[battlefieldStore] API 加载失败，回退 Mock 数据:", error);
        this.loadBattlefieldsFromMock();
      }
    },

    /** 用后端返回的最新聚合根替换本地对象。 */
    replaceBattlefield(battlefield: Battlefield) {
      const idx = findBattlefieldIndex(this, battlefield.id);
      if (idx < 0) {
        this.battlefields.push(structuredClone(battlefield));
        this.selectedBattlefieldId = battlefield.id;
        return;
      }
      this.battlefields[idx] = structuredClone(battlefield);
    },

    /**
     * 从本地列表移除战场（后端删除成功后调用）。
     * 若删除的是当前选中项，自动切到列表第一项；列表清空时置为 null。
     * @param id 战场 id
     */
    removeBattlefield(id: string) {
      const idx = findBattlefieldIndex(this, id);
      if (idx < 0) return;
      this.battlefields.splice(idx, 1);
      if (this.selectedBattlefieldId === id) {
        this.selectedBattlefieldId = this.battlefields[0]?.id ?? null;
      }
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
     * 新建战场（简易入口，兼容旧调用）。
     */
    createBattlefield(payload: { name: string; owner?: string }) {
      return this.createBattlefieldFromWizard({
        battlefieldName: payload.name,
        themeName: "长期态势专题",
        scopePresetId: "middle-east",
        observationWindowHours: DEFAULT_OPERATIONAL_STRATEGY.observationWindowHours,
        intentDescription: "新建战场简介待完善",
        focusTags: [],
        owner: payload.owner,
      });
    },

    /**
     * 新建战场三步向导提交：创建草稿战场 + 首个长期主题。
     * @returns 新战场 id 与主题 id
     */
    createBattlefieldFromWizard(payload: BattlefieldCreateWizardSubmit): {
      battlefieldId: string;
      themeId: string;
    } {
      const preset = getScopePresetById(payload.scopePresetId);
      const observationWindowHours = payload.observationWindowHours;
      const operationalStrategy: OperationalStrategy = {
        observationWindowHours,
        updateIntervalMinutes: DEFAULT_OPERATIONAL_STRATEGY.updateIntervalMinutes,
        assistanceMode: DEFAULT_OPERATIONAL_STRATEGY.assistanceMode,
      };
      const keywords = [
        ...payload.focusTags,
        ...(payload.supplementalKeywords ?? []),
      ].filter(Boolean);
      const battlefieldId = `bf-${Date.now()}`;
      const themeId = `theme-${Date.now()}`;
      const theme: LongTermTheme = {
        id: themeId,
        name: payload.themeName.trim(),
        status: "active",
        participants: "",
        progressNotes: "",
        purpose: payload.intentDescription.trim(),
        keyFocus: [...payload.focusTags],
        relatedKeywords: payload.supplementalKeywords ?? [],
        themeKind: "long_situational_topic",
        phase: "data_pending",
        observationWindowHours,
        scopeDisplayLabel: preset.label,
        initialStatusLabel: "草稿",
      };
      const bf: Battlefield = {
        id: battlefieldId,
        name: payload.battlefieldName.trim(),
        overviewDescription: payload.intentDescription.trim(),
        owner: payload.owner?.trim() || "区域管理员",
        versionLabel: "v1",
        publishStatus: "draft",
        hasPendingChanges: true,
        dataStatusLabel: "待接入",
        patrolConfigLabel: formatPatrolConfigLabel(operationalStrategy),
        scope: {
          crs: "WGS84",
          bbox: { ...preset.bbox },
          templatePresetId: payload.scopePresetId,
          regionName: payload.regionName ?? preset.regionName,
          regionLabel: payload.regionLabel ?? preset.label,
          displayLabel: payload.regionLabel ?? preset.label,
        },
        focusContent: { keywords, excludes: [] },
        operationalStrategy,
        analysisDataConfig: structuredClone(
          createInitialBattlefieldsMock()[0].analysisDataConfig,
        ),
        themes: [theme],
      };
      this.battlefields.push(bf);
      this.selectedBattlefieldId = battlefieldId;
      return { battlefieldId, themeId };
    },

    /**
     * 编辑战场：三步向导提交，更新聚合根与主长期主题（Mock）。
     */
    updateBattlefieldFromWizard(
      battlefieldId: string,
      payload: BattlefieldCreateWizardSubmit,
    ): { battlefieldId: string; themeId: string | undefined } {
      const idx = findBattlefieldIndex(this, battlefieldId);
      if (idx < 0) throw new Error(`updateBattlefieldFromWizard: 未知战场 id=${battlefieldId}`);
      const preset = getScopePresetById(payload.scopePresetId);
      const bf = this.battlefields[idx];
      const observationWindowHours = payload.observationWindowHours;
      bf.name = payload.battlefieldName.trim();
      bf.overviewDescription = payload.intentDescription.trim();
      if (payload.owner?.trim()) {
        bf.owner = payload.owner.trim();
      }
      // 编辑后同样保留关注区信息（regionName 用于态势页设施过滤），避免丢失后退化为展示全部设施。
      bf.scope = {
        crs: "WGS84",
        bbox: { ...preset.bbox },
        templatePresetId: payload.scopePresetId,
        regionName: payload.regionName ?? preset.regionName,
        regionLabel: payload.regionLabel ?? preset.label,
        displayLabel: payload.regionLabel ?? preset.label,
      };
      bf.focusContent = {
        keywords: [...payload.focusTags, ...(payload.supplementalKeywords ?? [])].filter(Boolean),
        excludes: [...bf.focusContent.excludes],
      };
      bf.operationalStrategy = {
        observationWindowHours,
        updateIntervalMinutes: bf.operationalStrategy.updateIntervalMinutes,
        assistanceMode: bf.operationalStrategy.assistanceMode,
      };
      bf.patrolConfigLabel = formatPatrolConfigLabel(bf.operationalStrategy);
      const theme = bf.themes.find((t) => t.status === "active") ?? bf.themes[0];
      if (theme) {
        theme.name = payload.themeName.trim();
        theme.purpose = payload.intentDescription.trim();
        theme.keyFocus = [...payload.focusTags];
        theme.relatedKeywords = payload.supplementalKeywords ?? [];
        theme.observationWindowHours = observationWindowHours;
        theme.scopeDisplayLabel = preset.label;
      }
      bf.hasPendingChanges = true;
      return { battlefieldId, themeId: theme?.id };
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
      const nextVersion = bumpBattlefieldVersionLabel(bf.versionLabel);
      const operatedAt = new Date()
        .toISOString()
        .slice(0, 16)
        .replace("T", " ");
      bf.analysisDataConfig.versionRecords.unshift({
        version: nextVersion,
        description: "发布关注配置并全量应用",
        operator: bf.owner,
        operatedAt,
      });
      bf.versionLabel = nextVersion;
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
    updateFocusContent(id: string, focus: FocusContent) {
      const idx = findBattlefieldIndex(this, id);
      if (idx < 0) throw new Error(`updateFocusContent: 未知战场 id=${id}`);
      this.battlefields[idx].focusContent = {
        keywords: [...focus.keywords],
        excludes: [...focus.excludes],
      };
      this.battlefields[idx].hasPendingChanges = true;
    },

    /**
     * 更新运行策略。
     */
    updateOperationalStrategy(id: string, strategy: OperationalStrategy) {
      const idx = findBattlefieldIndex(this, id);
      if (idx < 0) throw new Error(`updateOperationalStrategy: 未知战场 id=${id}`);
      this.battlefields[idx].operationalStrategy = {
        observationWindowHours: strategy.observationWindowHours,
        updateIntervalMinutes: strategy.updateIntervalMinutes,
        assistanceMode: strategy.assistanceMode,
      };
      this.battlefields[idx].patrolConfigLabel = formatPatrolConfigLabel(strategy);
      this.battlefields[idx].hasPendingChanges = true;
    },

    /**
     * 更新分析与数据配置。
     */
    updateAnalysisDataConfig(id: string, config: AnalysisDataConfig) {
      const idx = findBattlefieldIndex(this, id);
      if (idx < 0) throw new Error(`updateAnalysisDataConfig: 未知战场 id=${id}`);
      this.battlefields[idx].analysisDataConfig = cloneAnalysisDataConfig(config);
      this.battlefields[idx].hasPendingChanges = true;
    },

    /**
     * 编辑长期主题事件。
     */
    updateTheme(
      battlefieldId: string,
      themeId: string,
      patch: Partial<LongTermThemeEditPayload & Pick<LongTermTheme, "progressNotes">>,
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