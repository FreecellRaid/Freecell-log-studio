import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { useLocalStorage, usePreferredDark } from '@vueuse/core';

// 侧边栏面板布局常量
export const PANEL_MIN_WIDTH = 150;
export const PANEL_MAX_WIDTH = 600;
const LEGACY_UI_SETTINGS_STORAGE_KEY = 'freecell-log-studio.ui-settings';
type ThemeMode = 'dark' | 'light' | 'system';
const NEXT_THEME_MODE: Record<ThemeMode, ThemeMode> = {
    dark: 'light',
    light: 'system',
    system: 'dark',
};

interface StoredUiSettings {
    showTime?: boolean;
    showAccount?: boolean;
}

function readLegacyUiSettings(): StoredUiSettings {
    try {
        const raw = localStorage.getItem(LEGACY_UI_SETTINGS_STORAGE_KEY);
        if (!raw) {
            return {};
        }

        const parsed = JSON.parse(raw) as unknown;
        if (typeof parsed !== 'object' || parsed === null) {
            return {};
        }

        return {
            showTime:
                typeof (parsed as StoredUiSettings).showTime === 'boolean'
                    ? (parsed as StoredUiSettings).showTime
                    : undefined,
            showAccount:
                typeof (parsed as StoredUiSettings).showAccount === 'boolean'
                    ? (parsed as StoredUiSettings).showAccount
                    : undefined,
        };
    } catch {
        return {};
    }
}

function readLegacyThemeMode(systemDark: boolean): ThemeMode {
    try {
        if (
            localStorage.getItem('freecell-log-studio.ui.followSystem') !==
            'false'
        ) {
            return 'system';
        }
        const storedDark = localStorage.getItem(
            'freecell-log-studio.ui.isDarkMode',
        );
        return (storedDark === null ? systemDark : storedDark === 'true')
            ? 'dark'
            : 'light';
    } catch {
        return 'system';
    }
}

function uiStore() {
    const quickOpen = ref(false);
    const legacyUiSettings = readLegacyUiSettings();
    const coloringIdentityExpanded = ref(true);
    const coloringRulesExpanded = ref(true);
    const coloringSplitRatio = useLocalStorage(
        'freecell-log-studio.ui.coloringSplitRatio',
        0.5,
    );
    const leftPanelWidth = useLocalStorage(
        'freecell-log-studio.ui.leftPanelWidth',
        280,
    );
    const rightPanelWidth = useLocalStorage(
        'freecell-log-studio.ui.rightPanelWidth',
        280,
    );
    // 搜索面板筛选区高度上限；null 表示随内容自适应
    const searchFilterMaxHeight = useLocalStorage<number | null>(
        'freecell-log-studio.ui.searchFilterMaxHeight',
        null,
    );
    const showTime = useLocalStorage(
        'freecell-log-studio.ui.showTime',
        legacyUiSettings.showTime ?? true,
    );
    const showAccount = useLocalStorage(
        'freecell-log-studio.ui.showAccount',
        legacyUiSettings.showAccount ?? true,
    );
    const compactMessages = useLocalStorage(
        'freecell-log-studio.ui.compactMessages',
        false,
    );
    const systemDark = usePreferredDark();
    const themeMode = useLocalStorage<ThemeMode>(
        'freecell-log-studio.ui.themeMode',
        readLegacyThemeMode(systemDark.value),
        {
            serializer: {
                read: (value) =>
                    value === 'dark' || value === 'light' ? value : 'system',
                write: (value) => value,
            },
        },
    );
    const isDarkMode = computed(
        () =>
            themeMode.value === 'dark' ||
            (themeMode.value === 'system' && systemDark.value),
    );
    const nextThemeMode = computed(() => NEXT_THEME_MODE[themeMode.value]);
    function cycleThemeMode() {
        themeMode.value = nextThemeMode.value;
    }
    // 显示隐藏消息
    const showHidden = useLocalStorage(
        'freecell-log-studio.ui.showHidden',
        false,
    );
    function toggleShowHidden() {
        showHidden.value = !showHidden.value;
    }

    const exportPreviewAlwaysWhite = useLocalStorage(
        'freecell-log-studio.ui.exportPreviewAlwaysWhite',
        false,
    );

    return {
        quickOpen,
        coloringIdentityExpanded,
        coloringRulesExpanded,
        coloringSplitRatio,
        leftPanelWidth,
        rightPanelWidth,
        searchFilterMaxHeight,
        showTime,
        showAccount,
        compactMessages,
        exportPreviewAlwaysWhite,
        isDarkMode,
        themeMode,
        nextThemeMode,
        showHidden,
        cycleThemeMode,
        toggleShowHidden,
    };
}

export const useUiStore = defineStore('ui', uiStore);
