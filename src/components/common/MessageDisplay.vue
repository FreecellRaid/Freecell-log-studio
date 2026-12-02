<template>
    <div
        class="message-display"
        :class="[`variant-${variant}`, { 'is-compact': ui.compactMessages }]"
    >
        <header class="message-header">
            <span class="message-name" :style="styles.nameStyle">
                <slot name="name">
                    {{
                        message.playerName ||
                        (variant === 'mobile' ? '未知角色' : '')
                    }}
                </slot>
            </span>
            <span
                v-if="
                    ui.showAccount && (message.account || variant === 'desktop')
                "
                class="message-account"
            >
                {{
                    variant === 'desktop'
                        ? `(${message.account})`
                        : message.account
                }}
            </span>
            <time v-if="ui.showTime" class="message-time">
                {{ formatDate(message.time) }}
            </time>
        </header>
        <div
            class="message-content"
            :style="styles.contentStyle"
            @dblclick.stop="emit('contentDblclick')"
        >
            <slot name="content">
                <MarkdownContent
                    :content="
                        message.content ||
                        (variant === 'mobile' && !message.images?.length
                            ? '空消息'
                            : '')
                    "
                    :enabled="style.viewSettings.enableMarkdown"
                    :compact="ui.compactMessages"
                />
            </slot>
        </div>
        <MessageImages :message="message" />
    </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import type { Message } from '@/types/log';
import { useStyleStore } from '@/stores/project/styleStore';
import { useUiStore } from '@/stores/ui/uiStore';
import { computeStyleForMessage } from '@/editor/styleEngine';
import { formatDate } from '@/utils/date';
import MarkdownContent from './MarkdownContent.vue';
import MessageImages from './MessageImages.vue';
const props = withDefaults(
    defineProps<{ message: Message; variant?: 'desktop' | 'mobile' }>(),
    { variant: 'desktop' },
);
const emit = defineEmits<{ contentDblclick: [] }>();
const style = useStyleStore();
const ui = useUiStore();
const styles = computed(() =>
    computeStyleForMessage(props.message, style.activeRules),
);
</script>
<style scoped>
.message-display {
    color: var(--text-primary);
}
.message-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
    font-size: 0.9em;
    color: var(--text-muted);
}
.message-name {
    font-weight: bold;
    min-width: 0;
}
.message-account {
    font-weight: normal;
    font-size: 0.85em;
    color: var(--text-secondary);
}
.message-content {
    min-height: 1em;
    line-height: 1.5;
    word-break: break-word;
    white-space: pre-wrap;
    margin-bottom: 8px;
}
.is-compact .message-header {
    margin-bottom: 2px;
}
.is-compact .message-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.is-compact .message-time {
    flex-shrink: 0;
    white-space: nowrap;
}
.is-compact .message-content {
    margin-bottom: 4px;
}
.variant-mobile .message-header {
    display: grid;
    grid-template-columns: minmax(0, auto) minmax(0, 1fr) max-content;
    align-items: baseline;
    margin-bottom: 0;
    font-size: 13px;
    color: var(--text-secondary);
}
.variant-mobile .message-name {
    max-width: 42vw;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--text-primary);
    font-size: 14px;
}
.variant-mobile .message-account {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: inherit;
}
.variant-mobile .message-time {
    max-width: 34vw;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: right;
}
.variant-mobile .message-header:not(:has(.message-account)) {
    grid-template-columns: minmax(0, 1fr) max-content;
}
.variant-mobile .message-content {
    margin: 8px 0 0;
    line-height: 1.55;
}
.variant-mobile.is-compact .message-content {
    margin-top: 4px;
}
</style>
