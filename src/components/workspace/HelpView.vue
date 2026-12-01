<template>
    <WorkspaceViewFrame
        :command-scope="{ area: 'help', paneId }"
        title="帮助文档"
        :icon="BookOpen"
        can-split
        close-label="关闭帮助"
        @split="navigation.splitPane({ kind: 'help' })"
    >
        <template #titleHint>
            <a
                target="_blank"
                href="https://github.com/FreecellRaid/Freecell-log-studio"
                class="help-repository-link"
            >
                (GitHub项目地址)
            </a>
        </template>

        <div class="help-scroll">
            <article class="help-document">
                <MarkdownContent :content="helpDocument" enabled />
            </article>
        </div>
    </WorkspaceViewFrame>
</template>

<script setup lang="ts">
import { BookOpen } from '@lucide/vue';
import MarkdownContent from '@/components/common/MarkdownContent.vue';
import { useEditorNavigation } from '@/composables/application/useEditorNavigation';
import WorkspaceViewFrame from './WorkspaceViewFrame.vue';
import helpDocument from '@/data/helpDocument.md?raw';

defineProps<{ paneId: string }>();
const navigation = useEditorNavigation();
</script>

<style scoped>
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

.help-repository-link {
    color: inherit;
    text-decoration: none;
}
.help-repository-link:hover {
    color: var(--active-accent);
}
</style>
