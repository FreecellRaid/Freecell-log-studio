<template>
    <div
        ref="containerRef"
        class="message-list-container"
        @scroll.capture="placement.schedule"
        @dragover.prevent="handleContainerDragOver"
        @drop.prevent="handleContainerDrop"
    >
        <DynamicScroller
            ref="scrollerRef"
            :items="messages"
            :min-item-size="uiStore.compactMessages ? 56 : 95"
            key-field="messageId"
            list-class="scene-message-body"
            class="scroller scene-scroll-area"
        >
            <template #before>
                <div ref="beforeRef">
                    <SceneBoundary
                        direction="previous"
                        :target="previous"
                        :pane-id="paneId"
                    />
                </div>
            </template>
            <template #after>
                <SceneBoundary
                    direction="next"
                    :target="next"
                    :pane-id="paneId"
                />
            </template>
            <template #default="{ item: msg, index, active }">
                <DynamicScrollerItem
                    :item="msg"
                    :key="msg.messageId"
                    :active="active"
                    :size-dependencies="[
                        msg.content,
                        msg.images,
                        uiStore.compactMessages,
                        msg.messageId === editingMessageId,
                        msg.messageId === editingMessageId
                            ? placement.height.value
                            : null,
                    ]"
                    :emit-resize="index === 0"
                    @resize="index === 0 && alignFirstMessage()"
                    :data-index="index"
                    class="message-slot"
                    :class="{
                        'is-drop-target':
                            dropIndicatorIndex === index &&
                            dragDropTool.isDragging.value,
                    }"
                >
                    <div
                        v-if="editingMessageId === msg.messageId"
                        class="message-edit-placeholder"
                        :data-edit-placeholder="msg.messageId"
                        :style="{ height: `${placement.height.value}px` }"
                        aria-hidden="true"
                    />
                    <MessageItem
                        v-else
                        :message="msg"
                        :chunk-id="currentChunkId"
                        :index="index"
                        :is-selected="
                            activeContext.selectedMessageIds.value.has(
                                msg.messageId,
                            )
                        "
                        :is-active="isViewFocused"
                        @select="handleMessageSelect"
                        @dragstart="handleMessageDragStart"
                        @dragover="handleMessageDragOver($event, index)"
                        @drop="handleMessageDrop"
                        @dragend="handleDragEnd"
                        @action-insert="handleActionInsert(msg)"
                        @action-merge="handleActionMerge(msg)"
                        @action-split="handleActionSplit(msg.messageId)"
                        @action-delete="handleActionDelete(msg.messageId)"
                        @start-edit="handleStartEdit"
                    />
                </DynamicScrollerItem>
            </template>
            <template #empty>
                <div class="view-empty-hint">
                    {{
                        chunk.messages.length
                            ? '当前筛选下没有可见消息。'
                            : '该场景目前没有任何消息。'
                    }}
                    <template v-if="!chunk.messages.length">
                        <br />
                        可以从左侧其他场景中拖拽消息到此处。
                    </template>
                </div>
            </template>
        </DynamicScroller>
        <div class="message-editor-layer">
            <InlineMessageEditor
                v-if="editingMessage"
                :key="editingMessage.messageId"
                ref="editorRef"
                class="positioned-editor"
                :style="placement.position.value"
                :message="editingMessage"
                :is-selected="
                    activeContext.selectedMessageIds.value.has(
                        editingMessage.messageId,
                    )
                "
                :is-active="isViewFocused"
                :content="editingContent"
                :player-name="editingPlayerName"
                :name-options="playerNameOptions"
                @update-content="handleUpdateContent"
                @update-player-name="handleUpdatePlayerName"
                @save="handleSaveEdit(editingMessage.messageId)"
                @cancel="handleCancelEdit"
                @action-insert="handleActionInsert(editingMessage)"
                @action-merge="handleActionMerge(editingMessage)"
                @action-split="handleActionSplit(editingMessage.messageId)"
                @action-delete="handleActionDelete(editingMessage.messageId)"
                @wheel="placement.forwardWheel"
            />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { DynamicScroller, DynamicScrollerItem } from 'vue-virtual-scroller';
import 'vue-virtual-scroller/dist/vue-virtual-scroller.css';

import SceneBoundary from './ChunkBoundary.vue';
import InlineMessageEditor from './InlineMessageEditor.vue';
import {
    useInlineEditorPlacement,
    type MessageScroller,
} from '@/composables/interaction/useInlineEditorPlacement';
import MessageItem from '@/components/workspace/chunkView/MessageItem.vue';
import { useSelectionContext } from '@/composables/application/useSelectionContext';
import { useMessageReveal } from '@/composables/application/useMessageReveal';
import { useMessageDragDrop } from '@/composables/interaction/useDragDrop';
import { useLogCommands } from '@/stores/project/logCommands';
import { useLogStore } from '@/stores/project/logStore';
import { useEditorSessionStore } from '@/stores/editor/editorSessionStore';
import { useEditorNavigation } from '@/composables/application/useEditorNavigation';
import { useUiStore } from '@/stores/ui/uiStore';
import type { Chunk, Message } from '@/types/log';

const props = defineProps<{
    paneId: string;
    chunk: Chunk;
    previous?: Chunk;
    next?: Chunk;
    messages: Message[];
}>();

const effectivePaneId = computed(() => props.paneId);
const currentChunkId = computed(() => props.chunk.chunkId);
const currentChunk = computed(() => props.chunk);
const messages = computed(() => props.messages);

interface ScrollAnchor {
    scrollTop: number;
    scrollHeight: number;
}

const navigation = useEditorNavigation();
const uiStore = useUiStore();
const logCommands = useLogCommands();
const editorSessionStore = useEditorSessionStore();
const activeContext = useSelectionContext(() => ({
    kind: 'scene',
    chunkId: props.chunk.chunkId,
}));
const dragDropTool = useMessageDragDrop(() => ({
    kind: 'scene',
    chunkId: props.chunk.chunkId,
}));

const isViewFocused = computed(() =>
    navigation.isCommandTarget(effectivePaneId.value),
);

const scrollerRef = ref<MessageScroller | null>(null);

const beforeRef = ref<HTMLElement | null>(null);
function scrollToMessage(index: number) {
    scrollerRef.value?.scrollToItem(index, {
        offset: beforeRef.value?.offsetHeight ?? 0,
    });
}
// DynamicScroller corrects scrollTop when it replaces its estimated row height.
let needsInitialAlignment = props.messages.length > 0;
async function alignFirstMessage() {
    await nextTick();
    if (!needsInitialAlignment) return;
    needsInitialAlignment = false;
    scrollToMessage(0);
}

useMessageReveal({
    paneId: effectivePaneId,
    messages,
    ready: () => Boolean(scrollerRef.value),
    reveal: (index) => {
        if (!scrollerRef.value) return false;
        needsInitialAlignment = false;
        scrollToMessage(index);
        return true;
    },
});

function getScrollerElement() {
    const root = scrollerRef.value?.$el;
    return root instanceof HTMLElement ? root : null;
}

function captureScrollAnchor(): ScrollAnchor | null {
    const scrollerEl = getScrollerElement();
    if (!scrollerEl) {
        return null;
    }

    return {
        scrollTop: scrollerEl.scrollTop,
        scrollHeight: scrollerEl.scrollHeight,
    };
}

async function restoreScrollAnchor(anchor: ScrollAnchor | null) {
    if (!anchor) {
        return;
    }

    await nextTick();

    const scrollerEl = getScrollerElement();
    if (!scrollerEl) {
        return;
    }

    const heightDelta = scrollerEl.scrollHeight - anchor.scrollHeight;
    scrollerEl.scrollTop = Math.max(0, anchor.scrollTop + heightDelta);
}

function withScrollAnchor(action: () => void) {
    const anchor = captureScrollAnchor();
    action();
    void restoreScrollAnchor(anchor);
}

function handleMessageSelect(event: MouseEvent, msgId: string) {
    activeContext.handleMessageClickSelection(event, msgId, messages.value);
}

const editingMessageId = computed(() => {
    const target = editorSessionStore.activeTarget;
    return target?.kind === 'message' &&
        target.chunkId === currentChunkId.value &&
        editorSessionStore.editingPaneId === props.paneId
        ? target.messageId
        : null;
});
const editingContent = computed(
    () => editorSessionStore.messageDraft?.content ?? '',
);

const editingPlayerName = computed(
    () => editorSessionStore.messageDraft?.playerName ?? '',
);
const logStore = useLogStore();
const playerNameOptions = computed(() => [
    ...new Set(logStore.allMessages.map((message) => message.playerName)),
]);

const containerRef = ref<HTMLElement | null>(null);
const editorRef = ref<{ element: HTMLElement | null } | null>(null);
const editingIndex = computed(() =>
    messages.value.findIndex(
        (message) => message.messageId === editingMessageId.value,
    ),
);
const editingMessage = computed(
    () => messages.value[editingIndex.value] ?? null,
);
const placement = useInlineEditorPlacement({
    container: containerRef,
    before: beforeRef,
    scroller: scrollerRef,
    editor: editorRef,
    messageId: editingMessageId,
    index: editingIndex,
});

function handleUpdatePlayerName(value: string) {
    if (!editingMessageId.value) return;
    editorSessionStore.updateMessageDraft('playerName', value);
}

function handleStartEdit(message: Message) {
    const row = Array.from(
        containerRef.value?.querySelectorAll<HTMLElement>(
            '[data-message-id]',
        ) ?? [],
    ).find((element) => element.dataset.messageId === message.messageId);
    placement.height.value = row?.getBoundingClientRect().height ?? 95;
    editorSessionStore.startEditing(
        {
            kind: 'message',
            chunkId: currentChunkId.value,
            messageId: message.messageId,
        },
        props.paneId,
    );
    placement.schedule();
}

function handleUpdateContent(value: string) {
    if (!editingMessageId.value) return;
    editorSessionStore.updateMessageDraft('content', value);
}

function handleSaveEdit(messageId: string) {
    if (editingMessageId.value !== messageId) return;
    withScrollAnchor(() => {
        const message = messages.value.find(
            (item) => item.messageId === messageId,
        );
        if (
            message &&
            (message.content !== editingContent.value ||
                message.playerName !== editingPlayerName.value)
        ) {
            logCommands.updateMessage(currentChunkId.value, messageId, {
                content: editingContent.value,
                playerName: editingPlayerName.value,
            });
        }
        editorSessionStore.stopEditing();
    });
}

function handleCancelEdit() {
    if (!editingMessageId.value) return;
    withScrollAnchor(() => {
        editorSessionStore.stopEditing();
    });
}

const dropIndicatorIndex = ref<number | null>(null);

function handleMessageDragStart(
    event: DragEvent,
    messageId: string,
    chunkId: string,
    index: number,
) {
    dropIndicatorIndex.value = index;
    dragDropTool.onDragStart(event, messageId, chunkId);
}

function handleMessageDragOver(event: DragEvent, index: number) {
    dropIndicatorIndex.value = index;
    dragDropTool.onDragOver(event);
}

function handleMessageDrop(event: DragEvent, chunkId: string, index: number) {
    dropIndicatorIndex.value = null;
    const targetMessage = messages.value[index];
    const rawIndex = currentChunk.value.messages.findIndex(
        (message) => message.messageId === targetMessage?.messageId,
    );
    if (rawIndex !== -1) dragDropTool.onDrop(event, chunkId, rawIndex);
}

function handleDragEnd() {
    dropIndicatorIndex.value = null;
    dragDropTool.onDragEnd();
}

function handleContainerDragOver(event: DragEvent) {
    const target = event.target;
    if (!(target instanceof Element) || !target.closest('.message-item')) {
        dropIndicatorIndex.value = null;
    }
    dragDropTool.onDragOver(event);
}

function handleContainerDrop(event: DragEvent) {
    const target = event.target;
    if (target instanceof Element && target.closest('.message-item')) {
        return;
    }

    dropIndicatorIndex.value = null;
    dragDropTool.onDrop(
        event,
        currentChunkId.value,
        currentChunk.value?.messages.length ?? 0,
    );
}

function handleActionInsert(message: Message) {
    logCommands.insertNewMessageAfter(currentChunkId.value, message);
}

function handleActionMerge(message: Message) {
    withScrollAnchor(() => {
        const visibleIds = messages.value.map((item) => item.messageId);
        const selectedIds = new Set(
            visibleIds.filter((id) =>
                activeContext.selectedMessageIds.value.has(id),
            ),
        );
        if (selectedIds.has(message.messageId) && selectedIds.size > 1) {
            logCommands.mergeMessages(
                currentChunkId.value,
                Array.from(selectedIds),
                message.messageId,
            );
            activeContext.clearMessageSelection();
            return;
        }

        logCommands.mergeWithNextMessage(
            currentChunkId.value,
            message.messageId,
            visibleIds,
        );
    });
}

function handleActionSplit(messageId: string) {
    logCommands.splitChunk(currentChunkId.value, messageId);
}

function handleActionDelete(messageId: string) {
    const selectedIds = activeContext.selectedMessageIds.value;

    if (selectedIds.has(messageId)) {
        logCommands.batchDeleteMessages(selectedIds);
        activeContext.clearMessageSelection();
        return;
    }

    logCommands.deleteMessage(currentChunkId.value, messageId);
}
</script>

<style scoped>
.message-list-container {
    min-height: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    overflow-anchor: none;
    padding: 0px 0px;
    position: relative;
    background-color: var(--bg-workspace);
}

.scroller {
    flex: 1;
    height: 100%;
    overflow-anchor: none;
}

/* The scroller sets an inline min-height to the total virtual row height. */
.scroller :deep(.scene-message-body) {
    height: var(--scene-body-min-height);
}

.message-editor-layer {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
}
.positioned-editor {
    position: absolute;
    pointer-events: auto;
}

.message-slot {
    position: relative;
}

.message-slot.is-drop-target::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    border-top: 2px solid var(--active-accent);
    pointer-events: none;
    z-index: 1;
}
</style>
