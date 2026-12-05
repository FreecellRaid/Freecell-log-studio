<template>
    <section ref="listRef" class="mobile-message-list scene-scroll-area">
        <SceneBoundary
            direction="previous"
            :target="previous"
            :pane-id="paneId"
            :touch-dragging="!!reorder.draggedId.value"
            :touch-target="reorder.boundary.value === 'previous'"
        />
        <div ref="bodyRef" class="mobile-message-body">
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
                    'has-drag-handle': canDrag,
                    'is-dragging':
                        reorder.draggedId.value === message.messageId,
                    'is-drop-before':
                        reorder.dropTarget.value?.messageId ===
                            message.messageId &&
                        reorder.dropTarget.value.position === 'before',
                    'is-drop-after':
                        reorder.dropTarget.value?.messageId ===
                            message.messageId &&
                        reorder.dropTarget.value.position === 'after',
                    'is-selected': activeContext.selectedMessageIds.value.has(
                        message.messageId,
                    ),
                }"
                @click="toggleMessageSelection(message.messageId)"
            >
                <button
                    v-if="canDrag"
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

                <MessageDisplay :message="message" variant="mobile" />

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
        </div>
        <SceneBoundary
            direction="next"
            :target="next"
            :pane-id="paneId"
            :touch-dragging="!!reorder.draggedId.value"
            :touch-target="reorder.boundary.value === 'next'"
        />
    </section>
</template>

<script setup lang="ts">
import SceneBoundary from './ChunkBoundary.vue';
import { computed, onMounted, ref, watch } from 'vue';
import MessageDisplay from '@/components/common/MessageDisplay.vue';
import { useImageInsertStore } from '@/stores/editor/imageInsertStore';
const imageInsert = useImageInsertStore();
import { useMobileMessageReorder } from '@/composables/interaction/useMobileMessageReorder';
import { useLogCommands } from '@/stores/project/logCommands';
import { useMobileUiStore } from '@/stores/ui/mobileUiStore';
import { useEditorSessionStore } from '@/stores/editor/editorSessionStore';
import { useUiStore } from '@/stores/ui/uiStore';
import { useMessageReveal } from '@/composables/application/useMessageReveal';
import { useSelectionContext } from '@/composables/application/useSelectionContext';
import type { Chunk, Message } from '@/types/log';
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
    previous?: Chunk;
    next?: Chunk;
    messages: Message[];
}>();

const uiStore = useUiStore();
const activeContext = useSelectionContext(() => ({
    kind: 'scene',
    chunkId: props.chunk.chunkId,
}));

const logCommands = useLogCommands();
const mobileUiStore = useMobileUiStore();
const editorSessionStore = useEditorSessionStore();
const listRef = ref<HTMLElement | null>(null);
const bodyRef = ref<HTMLElement | null>(null);
const canDrag = computed(
    () => !!(props.previous || props.next || props.messages.length > 1),
);
onMounted(() => {
    if (listRef.value && bodyRef.value && props.messages.length)
        listRef.value.scrollTop = bodyRef.value.offsetTop;
});
const reorder = useMobileMessageReorder({
    chunk: () => props.chunk,
    messages: () => props.messages,
    container: listRef,
    adjacent: (direction) => props[direction],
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
</script>

<style scoped>
.mobile-message-list {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
}

.mobile-message-body {
    min-height: var(--scene-body-min-height);
    display: flow-root;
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

.mobile-message.is-compact {
    padding-block: 8px;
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
