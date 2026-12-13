<template>
    <div
        class="view"
        :class="{
            'is-active': navigation.isCommandTarget(commandScope.paneId),
        }"
        :data-focus-id="focusId ?? commandScope.paneId"
        v-command-scope="commandScope"
    >
        <header v-if="!hideHeader" class="view-header">
            <div class="view-title">
                <component :is="icon" class="ui-icon icon-view-title" />
                <h2 class="text-view-title">
                    <slot name="title">{{ title }}</slot>
                </h2>
                <span v-if="$slots.titleHint" class="view-title-hint">
                    <slot name="titleHint" />
                </span>
            </div>
            <div
                v-if="$slots.actions || canSplit || closeLabel"
                class="view-actions"
            >
                <slot name="actions" />
                <button
                    v-if="canSplit && !isMobile && !workspace.isSplit"
                    class="view-action-btn"
                    type="button"
                    title="向右分屏"
                    aria-label="向右分屏"
                    @click.stop="$emit('split')"
                >
                    <SquareSplitHorizontal class="ui-icon" />
                </button>
                <button
                    v-if="closeLabel"
                    class="view-action-btn"
                    type="button"
                    :title="closeLabel"
                    :aria-label="closeLabel"
                    @click.stop="navigation.closePane(commandScope.paneId)"
                >
                    <X class="ui-icon" />
                </button>
            </div>
        </header>
        <slot />
    </div>
</template>

<script setup lang="ts">
import { SquareSplitHorizontal, X } from '@lucide/vue';
import type { Component } from 'vue';
import { useEditorNavigation } from '@/composables/application/useEditorNavigation';
import { useResponsiveMode } from '@/composables/ui/useResponsiveMode';
import { vCommandScope } from '@/directives/commandScope';
import { useWorkspaceStore } from '@/stores/ui/workspaceStore';
import type { CommandContext } from '@/types/commandContext';

defineProps<{
    commandScope: Exclude<CommandContext, { area: 'panel' }>;
    title: string;
    icon: Component;
    focusId?: string;
    hideHeader?: boolean;
    canSplit?: boolean;
    closeLabel?: string;
}>();
defineEmits<{ split: [] }>();

const navigation = useEditorNavigation();
const workspace = useWorkspaceStore();
const { isMobile } = useResponsiveMode();
</script>

<style scoped>
.view {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    background-color: var(--bg-workspace);
    border-right: 1px solid var(--border-color);
}

.view-header {
    height: 40px;
    flex-shrink: 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 10px 0 20px;
    border-bottom: 1px solid var(--border-color);
    background-color: var(--bg-workspace);
    z-index: 2;
}

.view-title {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
}

.text-view-title {
    font-size: 16px;
    margin: 0;
    color: var(--view-title-color, var(--text-primary));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.view.is-active .text-view-title {
    color: var(--active-accent);
}

.icon-view-title {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
    color: var(--icon-color);
}

.view-title-hint {
    flex-shrink: 0;
    font-size: 12px;
    color: var(--text-muted);
}

.view-actions {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: 4px;
    margin-left: auto;
}
</style>
