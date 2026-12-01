<template>
    <button
        type="button"
        :class="showLabel ? 'drawer-row' : 'nav-item'"
        :title="buttonLabel"
        :aria-label="buttonLabel"
        @click="uiStore.cycleThemeMode"
    >
        <span
            :class="showLabel ? 'drawer-row-icon' : 'theme-icon'"
            aria-hidden="true"
        >
            <component :is="currentTheme.icon" class="ui-icon" />
        </span>
        <span v-if="showLabel">主题 · {{ currentTheme.label }}</span>
    </button>
</template>

<script setup lang="ts">
import { SunMoon, Moon, Sun } from '@lucide/vue';
import { computed } from 'vue';
import { useUiStore } from '@/stores/ui/uiStore';

defineProps<{ showLabel?: boolean }>();

const themes = {
    dark: { label: '深色', icon: Moon },
    light: { label: '浅色', icon: Sun },
    system: { label: '跟随系统', icon: SunMoon },
};

const uiStore = useUiStore();
const currentTheme = computed(() => themes[uiStore.themeMode]);
const buttonLabel = computed(
    () =>
        `当前主题：${currentTheme.value.label}，切换为${themes[uiStore.nextThemeMode].label}`,
);
</script>

<style scoped>
.nav-item {
    padding: 0;
    border: 0;
    background: transparent;
}

.theme-icon {
    display: contents;
}
</style>
