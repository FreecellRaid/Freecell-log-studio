<template>
    <button
        type="button"
        class="scene-boundary"
        :class="{
            'is-drop-target':
                target && (touchTarget || (isDragging && hovered)),
        }"
        :data-scene-boundary="direction"
        :aria-disabled="!target"
        :tabindex="target ? 0 : -1"
        :title="target ? dropHint : undefined"
        @click.stop="target && navigation.showScene(target.chunkId, paneId)"
        @dragover.stop="handleDragOver"
        @dragleave="hovered = false"
        @drop.stop="handleDrop"
    >
        <component
            v-if="target"
            :is="previous ? ChevronUp : ChevronDown"
            class="ui-icon"
        />
        <span v-if="target">
            {{
                dragging
                    ? dropHint
                    : (previous ? '点击前往上一场景' : '点击前往下一场景') +
                      ' · ' +
                      (target.chunkName || '未命名场景')
            }}
        </span>
        <span v-else>
            {{ previous ? '已经是第一个场景啦！' : '已经是最后一个场景啦！' }}
        </span>
    </button>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ChevronUp, ChevronDown } from '@lucide/vue';
import { useMessageDragDrop } from '@/composables/interaction/useDragDrop';
import { useEditorNavigation } from '@/composables/application/useEditorNavigation';
import type { Chunk } from '@/types/log';

const props = defineProps<{
    paneId: string;
    direction: 'previous' | 'next';
    target?: Chunk;
    touchDragging?: boolean;
    touchTarget?: boolean;
}>();
const navigation = useEditorNavigation();
const { isDragging, onDragOver, onDrop } = useMessageDragDrop();
const hovered = ref(false);
const previous = computed(() => props.direction === 'previous');
const dragging = computed(() => isDragging.value || props.touchDragging);
const dropHint = computed(() =>
    previous.value
        ? '拖到此处，移至上一场景末尾'
        : '拖到此处，移至下一场景开头',
);

function handleDragOver(event: DragEvent) {
    if (!props.target || !isDragging.value) return;
    hovered.value = true;
    onDragOver(event);
}

function handleDrop(event: DragEvent) {
    hovered.value = false;
    if (!props.target || !isDragging.value) return;
    onDrop(
        event,
        props.target.chunkId,
        previous.value ? props.target.messages.length : 0,
    );
}
</script>

<style scoped>
.scene-boundary {
    width: 100%;
    height: var(--scene-boundary-height);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 0 12px;
    background: var(--bg-secondary);
    color: var(--text-muted);
    border: 0;
    font: inherit;
    font-size: 13px;
    cursor: pointer;
}
.scene-boundary[aria-disabled='true'] {
    cursor: default;
}
.scene-boundary:not([aria-disabled='true']):hover {
    background: var(--hover-bg);
}
.scene-boundary.is-drop-target {
    background: var(--selection-bg);
    color: var(--active-accent);
    outline: 2px dashed var(--active-accent);
    outline-offset: -3px;
}
.scene-boundary > * {
    pointer-events: none;
}
.scene-boundary span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
</style>
