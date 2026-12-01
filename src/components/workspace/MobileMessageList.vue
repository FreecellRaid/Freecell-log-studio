<template>
    <section ref="listRef" class="mobile-message-list">
        <div v-if="messages.length === 0" class="view-empty-hint">
            {{
                chunk.messages.length
                    ? '当前筛选下没有可见消息。'
                    : '该场景目前没有任何消息。'
            }}
        </div>
        <article
            v-for="message in messages"
            :key="message.messageId"
            class="mobile-message"
            :data-message-id="message.messageId"
            :class="{
                'is-compact': uiStore.compactMessages,
                'has-drag-handle': messages.length > 1,
                'is-dragging': reorder.draggedId.value === message.messageId,
                'is-drop-before':
                    reorder.dropTarget.value?.messageId === message.messageId &&
                    reorder.dropTarget.value.position === 'before',
                'is-drop-after':
                    reorder.dropTarget.value?.messageId === message.messageId &&
                    reorder.dropTarget.value.position === 'after',
                'is-selected': activeContext.selectedMessageIds.value.has(
                    message.messageId,
                ),
            }"
            @click="toggleMessageSelection(message.messageId)"
        >
            <button
                v-if="messages.length > 1"
                class="mobile-message-drag-handle"
                type="button"
                aria-label="拖动消息排序"
                @touchstart.prevent="
                    reorder.onTouchStart($event, message.messageId)
                "
                @touchmove="reorder.onTouchMove"
                @touchend="reorder.onTouchEnd"
                @touchcancel="reorder.cancel"
                @contextmenu.prevent
                @selectstart.prevent
                @click.stop
            >
                <GripVertical class="ui-icon" aria-hidden="true" />
            </button>

            <header class="mobile-message-header">
                <strong
                    class="mobile-message-name"
                    :style="getMessageStyle(message).nameStyle"
                >
                    {{ message.playerName || '未知角色' }}
                </strong>
                <span
                    v-if="uiStore.showAccount && message.account"
                    class="mobile-message-account"
                >
                    {{ message.account }}
                </span>
                <time v-if="uiStore.showTime" class="mobile-message-time">
                    {{ formatDate(message.time) }}
                </time>
            </header>

            <div
                class="mobile-message-content"
                :style="getMessageStyle(message).contentStyle"
            >
                <MarkdownContent
                    :content="
                        message.content ||
                        (message.images?.length ? '' : '空消息')
                    "
                    :enabled="styleStore.viewSettings.enableMarkdown"
                    :compact="uiStore.compactMessages"
                />
            </div>

            <MessageImages :message="message" />

            <div
                v-if="
                    activeContext.selectedMessageIds.value.has(
                        message.messageId,
                    )
                "
                class="mobile-message-actions"
            >
                <button
                    class="mobile-action-button"
                    title="在下方插入新消息"
                    type="button"
                    @click.stop="insertAfter(message)"
                >
                    <Plus class="ui-icon" />
                </button>
                <button
                    class="mobile-action-button"
                    title="编辑消息"
                    type="button"
                    @click.stop="startMessageEdit(message)"
                >
                    <Pencil class="ui-icon" />
                </button>
                <button
                    class="mobile-action-button"
                    title="插入图片"
                    type="button"
                    @click.stop="imageInsert.open(message.messageId)"
                >
                    <ImagePlus class="ui-icon" />
                </button>
                <button
                    class="mobile-action-button"
                    title="向下合并"
                    type="button"
                    @click.stop="mergeWithNext(message.messageId)"
                >
                    <ChevronsDown class="ui-icon" />
                </button>
                <button
                    class="mobile-action-button"
                    title="从此拆分为新块"
                    type="button"
                    @click.stop="splitChunk(message.messageId)"
                >
                    <Scissors class="ui-icon" />
                </button>
                <button
                    class="mobile-action-button is-warning"
                    title="删除"
                    type="button"
                    @click.stop="deleteMessage(message.messageId)"
                >
                    <Trash2 class="ui-icon" />
                </button>
            </div>
        </article>
    </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import MessageImages from '@/components/common/MessageImages.vue';
import { useImageInsertStore } from '@/stores/editor/imageInsertStore';
const imageInsert = useImageInsertStore();
import { useMobileMessageReorder } from '@/composables/interaction/useMobileMessageReorder';
import { useLogCommands } from '@/stores/project/logCommands';
import { useMobileUiStore } from '@/stores/ui/mobileUiStore';
import { useEditorSessionStore } from '@/stores/editor/editorSessionStore';
import { computeStyleForMessage } from '@/editor/styleEngine';
import { useStyleStore } from '@/stores/project/styleStore';
import { useUiStore } from '@/stores/ui/uiStore';
import { useMessageReveal } from '@/composables/application/useMessageReveal';
import { useSelectionContext } from '@/composables/application/useSelectionContext';
import type { Chunk, Message } from '@/types/log';
import { formatDate } from '@/utils/date';
import MarkdownContent from '@/components/common/MarkdownContent.vue';
import {
    Trash2,
    Plus,
    ChevronsDown,
    ImagePlus,
    Pencil,
    Scissors,
    GripVertical,
} from '@lucide/vue';

const props = defineProps<{
    paneId: string;
    chunk: Chunk;
    messages: Message[];
}>();

const uiStore = useUiStore();
const styleStore = useStyleStore();
const activeContext = useSelectionContext(() => ({
    kind: 'scene',
    chunkId: props.chunk.chunkId,
}));

const logCommands = useLogCommands();
const mobileUiStore = useMobileUiStore();
const editorSessionStore = useEditorSessionStore();
const listRef = ref<HTMLElement | null>(null);
const reorder = useMobileMessageReorder({
    chunk: () => props.chunk,
    messages: () => props.messages,
    container: listRef,
});

useMessageReveal({
    paneId: () => props.paneId,
    messages: () => props.messages,
    ready: () => Boolean(listRef.value),
    reveal: (_index, messageId) => {
        const element = Array.from(
            listRef.value?.querySelectorAll<HTMLElement>('[data-message-id]') ??
                [],
        ).find((item) => item.dataset.messageId === messageId);
        if (!element) return false;
        element.scrollIntoView({ block: 'center' });
        return true;
    },
});

function startMessageEdit(message: Message) {
    editorSessionStore.startEditing(
        {
            kind: 'message',
            chunkId: props.chunk.chunkId,
            messageId: message.messageId,
        },
        props.paneId,
    );
    mobileUiStore.openSheet('message');
}
function insertAfter(message: Message) {
    logCommands.insertNewMessageAfter(props.chunk.chunkId, message);
}
function mergeWithNext(messageId: string) {
    logCommands.mergeWithNextMessage(
        props.chunk.chunkId,
        messageId,
        props.messages.map((message) => message.messageId),
    );
}
function splitChunk(messageId: string) {
    logCommands.splitChunk(props.chunk.chunkId, messageId);
}
function deleteMessage(messageId: string) {
    logCommands.deleteMessage(props.chunk.chunkId, messageId);
    if (activeContext.selectedMessageIds.value.has(messageId))
        activeContext.clearMessageSelection();
}
// 从桌面切换到移动端时，继续展示同一份编辑草稿。
watch(
    () => editorSessionStore.activeTarget,
    (target) => {
        if (
            target?.kind === 'message' &&
            target.chunkId === props.chunk.chunkId
        ) {
            editorSessionStore.startEditing(target, props.paneId);
            mobileUiStore.openSheet('message');
        }
    },
    { immediate: true },
);

function toggleMessageSelection(messageId: string) {
    if (activeContext.selectedMessageIds.value.has(messageId)) {
        activeContext.clearMessageSelection();
        return;
    }
    activeContext.setMessagesSelection([messageId]);
}

function getMessageStyle(message: Message) {
    return computeStyleForMessage(message, styleStore.activeRules);
}
</script>

<style scoped>
.mobile-message-list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
}

.mobile-message {
    position: relative;
    padding: 12px 20px;
    border-bottom: 1px solid var(--border-color);
    background: var(--bg-workspace);
}

.mobile-message.has-drag-handle {
    padding-inline-end: 50px;
}

.mobile-message-drag-handle {
    position: absolute;
    inset-block-start: 4px;
    inset-inline-end: 6px;
    display: grid;
    place-items: center;
    width: 38px;
    height: 36px;
    padding: 0;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--icon-color);
    cursor: grab;
    touch-action: none;
    -webkit-user-select: none;
    user-select: none;
    -webkit-touch-callout: none;
}

.mobile-message-drag-handle .ui-icon {
    pointer-events: none;
}

.mobile-message.is-dragging {
    opacity: 0.45;
}
.mobile-message.is-drop-before::before,
.mobile-message.is-drop-after::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    border-top: 2px solid var(--active-accent);
    pointer-events: none;
    z-index: 1;
}
.mobile-message.is-drop-before::before {
    top: 0;
}
.mobile-message.is-drop-after::after {
    bottom: 0;
}
.mobile-message.is-selected {
    background: var(--selection-bg);
    outline: 1px solid var(--active-accent);
    outline-offset: -1px;
}

.mobile-message-header {
    display: grid;
    grid-template-columns: minmax(0, auto) minmax(0, 1fr) max-content;
    align-items: baseline;
    gap: 8px;
    font-size: 13px;
    color: var(--text-secondary);
    min-width: 0;
}

.mobile-message-name {
    min-width: 0;
    max-width: 42vw;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--text-primary);
    font-size: 14px;
}

.mobile-message-account {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.mobile-message-time {
    max-width: 34vw;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: right;
}

.mobile-message-header:not(:has(.mobile-message-account)) {
    grid-template-columns: minmax(0, 1fr) max-content;
}

.mobile-message-content {
    margin: 8px 0 0;
    line-height: 1.55;
    white-space: pre-wrap;
    word-break: break-word;
}

.mobile-message.is-compact {
    padding-block: 8px;
}

.is-compact .mobile-message-content {
    margin-top: 4px;
}

.mobile-message-actions {
    margin-top: 10px;
    display: flex;
    gap: 16px;
    height: 30px;
}

.mobile-action-button {
    background: none;
    border: none;
    padding: 2px;
    cursor: pointer;
    color: var(--icon-color);
    display: flex;
    align-items: center;
    justify-content: center;
}
.ui-icon {
    width: 16px;
    height: 16px;
}
</style>
