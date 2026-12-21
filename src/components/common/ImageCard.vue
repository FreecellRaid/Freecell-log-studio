<template>
    <div class="image-card" :class="{ selected }">
        <div class="thumbnail">
            <ImageAttachmentView
                v-if="mode !== 'draft' && 'attachment' in source"
                compact
                :attachment="source.attachment"
            />
            <ImageDraftPreview v-else :source="source" open-original />
            <Check v-if="selected" class="corner check" aria-hidden="true" />
            <button
                v-if="mode !== 'library'"
                type="button"
                class="corner remove"
                :aria-label="
                    mode === 'message'
                        ? '删除图片：' + (name || '图片')
                        : '移除 ' + name
                "
                :title="mode === 'message' ? '删除图片' : '移除'"
                @click="emit('remove')"
            >
                <X />
            </button>
            <div v-if="count > 1" class="sort">
                <button
                    type="button"
                    :aria-label="'前移 ' + name"
                    title="前移"
                    :disabled="index === 0"
                    @click="emit('move', -1)"
                >
                    <ArrowLeft />
                </button>
                <button
                    type="button"
                    :aria-label="'后移 ' + name"
                    title="后移"
                    :disabled="index === count - 1"
                    @click="emit('move', 1)"
                >
                    <ArrowRight />
                </button>
            </div>
        </div>
        <input
            v-if="editable"
            class="caption"
            type="text"
            :value="name"
            :title="name"
            :aria-label="'第 ' + (index + 1) + ' 张图片名称'"
            placeholder="图片名称"
            @input="
                emit('update:name', ($event.target as HTMLInputElement).value)
            "
        />
        <span v-else class="caption" :title="name">{{ name || '图片' }}</span>
        <button
            v-if="mode !== 'draft'"
            type="button"
            class="select"
            :aria-pressed="mode === 'library' ? selected : undefined"
            :aria-label="
                mode === 'message'
                    ? '编辑图片：' + (name || '图片')
                    : name || '图片'
            "
            @click="mode === 'message' ? emit('edit') : emit('toggle')"
        ></button>
    </div>
</template>
<script setup lang="ts">
import { ArrowLeft, ArrowRight, Check, X } from '@lucide/vue';
import ImageAttachmentView from '@/components/common/ImageAttachmentView.vue';
import ImageDraftPreview from './ImageDraftPreview.vue';
import type { ImageSource } from '@/stores/editor/imageInsertStore';
withDefaults(
    defineProps<{
        source: ImageSource;
        name: string;
        mode?: 'draft' | 'message' | 'library';
        selected?: boolean;
        editable?: boolean;
        index?: number;
        count?: number;
    }>(),
    { index: 0, count: 1, mode: 'draft' },
);
const emit = defineEmits<{
    edit: [];
    toggle: [];
    remove: [];
    move: [delta: number];
    'update:name': [name: string];
}>();
</script>
<style scoped>
.image-card {
    position: relative;
    min-width: 0;
    color: var(--text-primary);
}
.thumbnail {
    position: relative;
    aspect-ratio: 4 / 3;
    border: 1px solid var(--border-color);
    border-radius: 4px;
    overflow: hidden;
}
.thumbnail > :deep(.image-attachment-view) {
    position: absolute;
    inset: 0;
}
.selected .thumbnail,
.image-card:hover .thumbnail,
.image-card:focus-within .thumbnail {
    border-color: var(--active-accent);
}
button {
    display: grid;
    place-items: center;
    background: transparent;
    padding: 0;
    border: 0;
    color: inherit;
    cursor: pointer;
}
.select:focus-visible,
.remove:focus-visible {
    outline: 2px solid var(--active-accent);
    outline-offset: -2px;
}
.select {
    position: absolute;
    inset: 0;
}
.corner,
.sort {
    position: absolute;
    background: color-mix(in srgb, var(--bg-topbar) 75%, transparent);
}
.corner {
    z-index: 1;
    top: 4px;
    right: 4px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
}
.check {
    pointer-events: none;
    padding: 3px;
    color: var(--bg-topbar);
    background: color-mix(in srgb, var(--active-accent) 78%, transparent);
}
button svg {
    width: 15px;
    height: 15px;
}
.remove:hover {
    color: var(--color-warning);
}
.sort {
    display: flex;
    bottom: 4px;
    left: 50%;
    transform: translateX(-50%);
    border-radius: 4px;
}
.sort button {
    width: 28px;
    height: 24px;
}
.sort button:hover:not(:disabled) {
    color: var(--active-accent);
}
.sort button:disabled {
    opacity: 0.35;
    cursor: default;
}
@media (hover: hover) and (pointer: fine) {
    .image-card:not(:hover):not(:focus-within) .sort {
        opacity: 0;
        pointer-events: none;
    }
}
.caption {
    display: block;
    width: 100%;
    padding: 3px 2px;
    font: inherit;
    font-size: 12px;
    line-height: 20px;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: inherit;
}
input.caption:hover,
input.caption:focus {
    background: var(--bg-workspace);
}
</style>
