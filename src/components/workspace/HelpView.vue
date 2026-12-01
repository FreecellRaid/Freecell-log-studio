<template>
    <div
        class="view help-view"
        :class="{ 'is-active': navigation.isCommandTarget(paneId) }"
        :data-focus-id="paneId"
        v-command-scope="{ area: 'help', paneId }"
    >
        <header class="view-header">
            <div class="view-title">
                <BookOpen class="ui-icon icon-view-title" />
                <h2 class="text-view-title">帮助文档</h2>
                <a
                    target="_blank"
                    href="https://github.com/FreecellRaid/Freecell-log-studio"
                    class="view-title-hint"
                >
                    (GitHub项目地址)
                </a>
            </div>
            <div class="view-actions">
                <button
                    v-if="!isMobile && !workspace.isSplit"
                    class="view-action-btn"
                    type="button"
                    title="向右分屏"
                    aria-label="向右分屏"
                    @click.stop="navigation.splitPane({ kind: 'help' })"
                >
                    <SquareSplitHorizontal class="ui-icon" />
                </button>
                <button
                    class="view-action-btn"
                    type="button"
                    title="关闭帮助"
                    aria-label="关闭帮助"
                    @click.stop="navigation.closePane(paneId)"
                >
                    <X class="ui-icon" />
                </button>
            </div>
        </header>

        <div class="help-scroll">
            <article class="help-document">
                <MarkdownContent :content="helpDocument" enabled />
            </article>
        </div>
    </div>
</template>

<script setup lang="ts">
import { BookOpen, SquareSplitHorizontal, X } from '@lucide/vue';
import MarkdownContent from '@/components/common/MarkdownContent.vue';
import { useEditorNavigation } from '@/composables/application/useEditorNavigation';
import { useResponsiveMode } from '@/composables/ui/useResponsiveMode';
import { vCommandScope } from '@/directives/commandScope';
import helpDocument from '@/data/helpDocument.md?raw';
import { useWorkspaceStore } from '@/stores/ui/workspaceStore';

defineProps<{ paneId: string }>();
const navigation = useEditorNavigation();
const workspace = useWorkspaceStore();
const { isMobile } = useResponsiveMode();
</script>

<style scoped>
.help-view {
    min-height: 0;
}

.view-header {
    flex-shrink: 0;
}

.help-scroll {
    flex: 1;
    min-height: 0;
    overflow: auto;
}

.help-document {
    max-width: 76ch;
    margin-inline: auto;
    padding: 16px clamp(16px, 4vw, 40px) 32px 20px;
    color: var(--text-primary);
    font-size: 14px;
    line-height: 1.65;
}

.help-document :deep(:is(h1, h2, h3, h4, h5, h6)) {
    color: var(--active-accent);
}

.help-document :deep(th:last-child),
.help-document :deep(td:last-child) {
    white-space: normal;
}

.view-title-hint {
    text-decoration: none;
}
.view-title-hint:hover {
    color: var(--active-accent);
}
</style>
