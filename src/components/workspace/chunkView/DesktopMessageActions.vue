<template>
    <div class="message-actions">
        <button
            class="action-button"
            type="button"
            title="插入图片"
            aria-label="插入图片"
            @click.stop="imageInsert.open(messageId)"
        >
            <ImagePlus class="ui-icon" />
        </button>
        <button
            class="action-button"
            title="在下方插入新消息"
            @click.stop="emit('insert')"
        >
            <Plus class="ui-icon" />
        </button>
        <button
            class="action-button"
            title="向下合并/合并选中项"
            @click.stop="emit('merge')"
        >
            <ChevronsDown class="ui-icon" />
        </button>
        <button
            class="action-button"
            title="从此拆分为新块"
            @click.stop="emit('split')"
        >
            <Scissors class="ui-icon" />
        </button>
        <button
            class="action-button action-button-warning"
            title="删除消息"
            @click.stop="emit('delete')"
        >
            <Trash2 class="ui-icon" />
        </button>
    </div>
</template>
<script setup lang="ts">
import { Trash2, Plus, Scissors, ChevronsDown, ImagePlus } from '@lucide/vue';
import { useImageInsertStore } from '@/stores/editor/imageInsertStore';
defineProps<{ messageId: string }>();
const emit = defineEmits<{ insert: []; merge: []; split: []; delete: [] }>();
const imageInsert = useImageInsertStore();
</script>
<style scoped>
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

.message-item:hover .message-actions,
.inline-message-editor:hover .message-actions {
    opacity: 1;
    pointer-events: auto;
}
.message-item:focus-within .message-actions,
.inline-message-editor:focus-within .message-actions {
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
</style>
