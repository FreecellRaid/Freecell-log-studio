<template>
    <div
        class="message-item"
        :data-message-id="message.messageId"
        :class="{
            'is-selected': isSelected,
            'is-active': isActive,
            'is-hidden-active': isHidden,
            'is-compact': uiStore.compactMessages,
        }"
        draggable="true"
        @click="handleClick"
        @dragstart="handleDragStart"
        @dragenter.prevent
        @dragover.prevent="handleDragOver"
        @drop.prevent.stop="handleDrop"
        @dragend="handleDragEnd"
    >
        <DesktopMessageActions
            :message-id="message.messageId"
            @insert="emit('actionInsert')"
            @merge="emit('actionMerge')"
            @split="emit('actionSplit')"
            @delete="emit('actionDelete')"
        />

        <MessageDisplay
            :message="message"
            @content-dblclick="emit('startEdit', message)"
        />
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Message } from '@/types/log';
import { useStyleStore } from '@/stores/project/styleStore';
import { useUiStore } from '@/stores/ui/uiStore';
import DesktopMessageActions from './DesktopMessageActions.vue';

import MessageDisplay from '@/components/common/MessageDisplay.vue';
const props = defineProps<{
    message: Message;
    chunkId: string;
    index: number;
    isSelected: boolean;
    isActive: boolean;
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
}>();

const styleStore = useStyleStore();
const uiStore = useUiStore();

function handleClick(event: MouseEvent) {
    emit('select', event, props.message.messageId, props.index);
}

function handleDragStart(event: DragEvent) {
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

.message-item.is-compact {
    padding-block: 6px;
}
</style>
