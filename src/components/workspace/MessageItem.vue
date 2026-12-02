<template>
    <div
        class="message-item"
        :data-message-id="message.messageId"
        :class="{
            'is-selected': isSelected,
            'is-active': isActive,
            'is-hidden-active': isHidden,
            'is-compact': uiStore.compactMessages,
            'is-editing': isEditing,
        }"
        :draggable="!isEditing"
        @click="handleClick"
        @focusout="handleEditorBlur"
        @dragstart="handleDragStart"
        @dragenter.prevent
        @dragover.prevent="handleDragOver"
        @drop.prevent.stop="handleDrop"
        @dragend="handleDragEnd"
        v-click-outside="handleClickOutside"
    >
        <div class="message-actions">
            <button
                class="action-button"
                type="button"
                title="插入图片"
                aria-label="插入图片"
                @click.stop="imageInsert.open(message.messageId)"
            >
                <ImagePlus class="ui-icon" />
            </button>
            <button
                class="action-button"
                title="在下方插入新消息"
                @click.stop="$emit('actionInsert')"
            >
                <Plus class="ui-icon" />
            </button>
            <button
                class="action-button"
                title="向下合并/合并选中项"
                @click.stop="$emit('actionMerge')"
            >
                <ChevronsDown class="ui-icon" />
            </button>
            <button
                class="action-button"
                title="从此拆分为新块"
                @click.stop="$emit('actionSplit')"
            >
                <Scissors class="ui-icon" />
            </button>
            <button
                class="action-button action-button-warning"
                title="删除消息"
                @click.stop="$emit('actionDelete')"
            >
                <Trash2 class="ui-icon" />
            </button>
        </div>

        <div class="message-header">
            <span class="message-name" :style="computedStyles.nameStyle">
                <span
                    v-if="isEditing"
                    class="name-editor"
                    @click.stop
                    @dblclick.stop
                >
                    <EditableNameSelect
                        :model-value="editingPlayerName"
                        :owner-id="message.messageId"
                        :options="playerNameOptions"
                        @update:model-value="emit('updatePlayerName', $event)"
                        @commit="emit('saveEdit', message.messageId)"
                        @cancel="emit('cancelEdit')"
                    />
                </span>
                <template v-else>{{ message.playerName }}</template>
                <span v-if="uiStore.showAccount" class="message-account">
                    ({{ message.account }})
                </span>
            </span>

            <span class="message-time" v-if="uiStore.showTime">
                {{ formatDate(message.time) }}
            </span>
        </div>

        <div
            class="message-content"
            :style="computedStyles.contentStyle"
            @dblclick.stop="$emit('startEdit', message)"
        >
            <div
                class="textarea-wrapper"
                v-if="isEditing"
                @click.stop
                @dblclick.stop
            >
                <div class="height-mirror">{{ editContentLocal }}&nbsp;</div>
                <textarea
                    ref="editInput"
                    v-model="editContentLocal"
                    class="content-editor absolute-editor"
                    @keydown.enter.exact.prevent="
                        $emit('saveEdit', message.messageId)
                    "
                    @keydown.esc="$emit('cancelEdit')"
                ></textarea>
            </div>
            <MarkdownContent
                v-else
                :content="message.content"
                :enabled="styleStore.viewSettings.enableMarkdown"
                :compact="uiStore.compactMessages"
            />
        </div>
        <MessageImages :message="message" />
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { Message } from '@/types/log';
import { useStyleStore } from '@/stores/project/styleStore';
import { useUiStore } from '@/stores/ui/uiStore';
import { formatDate } from '@/utils/date';
import { computeStyleForMessage } from '@/editor/styleEngine';
import { Trash2, Plus, Scissors, ChevronsDown, ImagePlus } from '@lucide/vue';
import MessageImages from '@/components/common/MessageImages.vue';
import { useImageInsertStore } from '@/stores/editor/imageInsertStore';
import { vClickOutside } from '@/directives/clickOutside';
import MarkdownContent from '@/components/common/MarkdownContent.vue';
import EditableNameSelect from '@/components/common/EditableNameSelect.vue';

// 加入虚拟滚动之后，把编辑状态放在messageItem里会导致状态丢失
// 统一改成父组件传入
const props = defineProps<{
    message: Message;
    chunkId: string;
    index: number;
    isSelected: boolean;
    isActive: boolean;
    isEditing: boolean;
    editingContent: string;
    editingPlayerName: string;
    playerNameOptions: readonly string[];
}>();

const emit = defineEmits<{
    (e: 'select', event: MouseEvent, messageId: string, index: number): void;
    (
        e: 'dragstart',
        event: DragEvent,
        messageId: string,
        chunkId: string,
        index: number,
    ): void;
    (e: 'dragover', event: DragEvent): void;
    (e: 'drop', event: DragEvent, chunkId: string, index: number): void;
    (e: 'dragend'): void;
    (e: 'actionInsert'): void;
    (e: 'actionMerge'): void;
    (e: 'actionSplit'): void;
    (e: 'actionDelete'): void;
    (e: 'startEdit', message: Message): void;
    (e: 'updateContent', content: string): void;
    (e: 'updatePlayerName', name: string): void;
    (e: 'saveEdit', messageId: string): void;
    (e: 'cancelEdit'): void;
}>();

const styleStore = useStyleStore();
const uiStore = useUiStore();
const imageInsert = useImageInsertStore();

const computedStyles = computed(function () {
    return computeStyleForMessage(props.message, styleStore.activeRules);
});

function handleClickOutside(event: PointerEvent) {
    if (!props.isEditing) return;
    if (
        event
            .composedPath()
            .some(
                (node) =>
                    node instanceof HTMLElement &&
                    node.dataset.messageEditorId === props.message.messageId,
            )
    )
        return;
    emit('saveEdit', props.message.messageId);
}

function handleClick(event: MouseEvent) {
    emit('select', event, props.message.messageId, props.index);
}

function handleDragStart(event: DragEvent) {
    if (props.isEditing) {
        event.preventDefault();
        return;
    }

    emit(
        'dragstart',
        event,
        props.message.messageId,
        props.chunkId,
        props.index,
    );
}

function handleDragOver(event: DragEvent) {
    emit('dragover', event);
}

function handleDrop(event: DragEvent) {
    emit('drop', event, props.chunkId, props.index);
}

function handleDragEnd() {
    emit('dragend');
}

// 计算消息是否应该被隐藏(纯粹样式判断)
const isHidden = computed(() => {
    const { hideOoc, hideCommand } = styleStore.viewSettings;
    return (
        (hideOoc && props.message.isOoc) ||
        (hideCommand && props.message.isCommand)
    );
});

const editContentLocal = computed({
    get: () => props.editingContent,
    set: (val) => emit('updateContent', val),
});
const editInput = ref<HTMLTextAreaElement | null>(null);

function handleEditorBlur(event: FocusEvent) {
    // 虚拟列表延迟排序会移动 DOM，浏览器因此把焦点退回 body
    // 有明确的新焦点时（点击控件或 Tab 切换）再失焦
    if (event.relatedTarget) return;
    const input = event.target;
    const item = event.currentTarget as HTMLElement;
    if (
        !(
            input instanceof HTMLInputElement ||
            input instanceof HTMLTextAreaElement
        )
    )
        return;
    void nextTick(() => {
        if (
            props.isEditing &&
            item.contains(input) &&
            input.isConnected &&
            document.hasFocus() &&
            document.activeElement === document.body
        ) {
            input.focus({ preventScroll: true });
        }
    });
}

// 跟随输入框挂载聚焦，也覆盖虚拟列表在编辑期间重新挂载消息的情况
watch(
    editInput,
    (input) => {
        if (!input || !props.isEditing) return;
        input.focus({ preventScroll: true });
        input.setSelectionRange(
            props.editingContent.length,
            props.editingContent.length,
        );
    },
    { flush: 'post' },
);
</script>

<style scoped>
.message-item {
    padding: 10px 20px;
    background-color: var(--bg-workspace);
    cursor: pointer;
    position: relative;
}

.is-hidden-active {
    opacity: 0.5;
    filter: grayscale(0.5);
}

.message-item:hover {
    box-shadow: inset 0 0 0 1px var(--active-accent);
}

.message-item.is-selected.is-active {
    background-color: var(--selection-bg);
}

.message-item.is-selected:not(.is-active) {
    background-color: var(--inactive-selection-bg);
}

.message-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
    font-size: 0.9em;
    color: var(--text-muted);
}

.name-editor {
    width: 200px;
    display: inline-block;
    vertical-align: middle;
    max-width: 100%;
}

.message-item:focus-within {
    z-index: 1;
}

.message-name {
    font-weight: bold;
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

.message-item.is-compact {
    padding-block: 6px;
}

.is-compact .message-header {
    margin-bottom: 2px;
}

.is-compact .name-editor {
    width: 200px;
    display: inline-block;
    vertical-align: middle;
    max-width: 100%;
}

.message-item:focus-within {
    z-index: 1;
}

.message-name {
    min-width: 0;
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

.message-actions {
    position: absolute;
    top: 8px;
    right: 12px;
    display: flex;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.1s;
    align-items: center;
    gap: 4px;
    padding: 2px 4px;
    border-radius: 4px;
    border: none;
    z-index: 10;
}

.message-item:hover .message-actions {
    opacity: 1;
    pointer-events: auto;
}
.message-item:focus-within .message-actions {
    opacity: 1;
    pointer-events: auto;
}

.action-button {
    background: none;
    border: none;
    padding: 2px;
    cursor: pointer;
    border-radius: 4px;
    color: var(--icon-color);
    opacity: 0.75;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
}

/* 悬停效果 */
.action-button:hover {
    opacity: 1;
}

.action-button-warning:hover {
    color: var(--color-warning);
}

.action-button :deep(.ui-icon),
.action-button .ui-icon {
    width: 14px;
    height: 14px;
}

.content-editor {
    min-height: 1em;
    line-height: 1.5;
    padding: 4px 0;
    font-family: inherit;
    word-break: break-word;
    white-space: pre-wrap;
    box-sizing: border-box;
}
.content-editor {
    width: 100%;
    min-height: 3em;
    padding: 4px 8px;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    border: 1px solid var(--active-accent);
    border-radius: 4px;
    color: var(--text-main);
    resize: vertical;
    outline: none;
}

.textarea-wrapper {
    position: relative;
    width: 100%;
    min-height: 1em;
}

.height-mirror {
    visibility: hidden;
    white-space: pre-wrap;
    word-break: break-word;
    padding: 4px 8px;
    border: 1px solid transparent;
    min-height: 3em;
}

.absolute-editor {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%; /* 继承 mirror 撑开的高度 */
    resize: none;
    overflow: hidden;
}
</style>
