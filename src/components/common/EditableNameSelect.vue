<template>
    <ComboboxRoot
        v-model:open="open"
        :model-value="modelValue"
        :reset-search-term-on-blur="false"
        :reset-search-term-on-select="false"
        open-on-click
        class="editable-name-select"
        @update:model-value="selectName"
        @highlight="highlighted = $event?.value !== undefined"
        @focusout="handleFocusOut"
    >
        <ComboboxAnchor class="name-control">
            <ComboboxInput
                :model-value="modelValue"
                aria-label="角色名"
                @update:model-value="emit('update:modelValue', $event)"
                @keydown.capture="handleKeydown"
            />
            <ComboboxTrigger aria-label="切换角色名" tabindex="-1">
                <ChevronDown class="ui-icon" />
            </ComboboxTrigger>
        </ComboboxAnchor>
        <ComboboxPortal v-if="portalTarget" :to="portalTarget">
            <ComboboxContent
                :id="popupId"
                :data-message-editor-id="ownerId"
                class="name-options"
                position="popper"
                align="start"
                :side-offset="4"
                :collision-padding="8"
                @pointerdown.prevent
                @click.stop
                @dblclick.stop
            >
                <ComboboxViewport>
                    <ComboboxItem
                        v-for="name in options.filter(Boolean)"
                        :key="name"
                        :value="name"
                        class="name-option"
                    >
                        {{ name }}
                    </ComboboxItem>
                    <ComboboxEmpty class="empty-option">
                        无匹配角色，可直接输入新名称
                    </ComboboxEmpty>
                </ComboboxViewport>
            </ComboboxContent>
        </ComboboxPortal>
    </ComboboxRoot>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref, useId } from 'vue';
import { ChevronDown } from '@lucide/vue';
import {
    ComboboxRoot,
    ComboboxAnchor,
    ComboboxInput,
    ComboboxTrigger,
    ComboboxPortal,
    ComboboxContent,
    ComboboxViewport,
    ComboboxItem,
    ComboboxEmpty,
} from 'reka-ui';

const props = defineProps<{
    modelValue: string;
    options: readonly string[];
    ownerId?: string;
}>();
const emit = defineEmits<{
    'update:modelValue': [value: string];
    select: [];
    commit: [];
    cancel: [];
    blur: [];
}>();
const open = ref(false);
const highlighted = ref(false);
const portalTarget = ref<HTMLElement>();
const popupId = useId();
onMounted(() => {
    portalTarget.value = document.getElementById('editor') ?? undefined;
});
function selectName(value: unknown) {
    if (typeof value !== 'string') return;
    emit('update:modelValue', value);
    emit('select');
}
function handleKeydown(event: KeyboardEvent) {
    if (event.isComposing) return;
    if (event.key === 'Enter' && (!open.value || !highlighted.value)) {
        event.preventDefault();
        event.stopPropagation();
        open.value = false;
        emit('commit');
    } else if (event.key === 'Escape' && !open.value) {
        event.preventDefault();
        event.stopPropagation();
        emit('cancel');
    }
}
function handleFocusOut(event: FocusEvent) {
    const root = event.currentTarget as HTMLElement;
    void nextTick(() => {
        const active = document.activeElement;
        if (
            root.contains(active) ||
            document.getElementById(popupId)?.contains(active)
        )
            return;
        // 节点移动导致的临时失焦交由消息编辑器恢复。
        if (!event.relatedTarget && props.ownerId && active === document.body)
            return;
        emit('blur');
    });
}
</script>

<style scoped>
.editable-name-select {
    width: 100%;
    min-width: 0;
    font-weight: normal;
}
.name-control {
    display: flex;
    border: 1px solid var(--border-color);
    border-radius: 4px;
    background: var(--bg-workspace);
}
.name-control:focus-within {
    border-color: var(--active-accent);
}
.name-control input {
    min-width: 0;
    width: 100%;
    padding: 6px 8px;
    border: none;
    outline: none;
    background: transparent;
    color: var(--text-primary);
    font: inherit;
}
.name-control button {
    display: flex;
    align-items: center;
    padding: 3px 5px;
    border: none;
    background: transparent;
    color: var(--text-muted);
    cursor: pointer;
}
.name-control .ui-icon {
    width: 14px;
    height: 14px;
}
:global(.name-options) {
    z-index: 2100;
    box-sizing: border-box;
    min-width: var(--reka-combobox-trigger-width);
    max-width: min(300px, var(--reka-combobox-content-available-width));
    max-height: min(200px, var(--reka-combobox-content-available-height));
    overflow: auto;
    padding: 4px;
    border: 1px solid var(--border-color);
    border-radius: 4px;
    background: var(--bg-topbar);
    color: var(--text-primary);
    box-shadow: 0 6px 20px var(--box-shadow);
}
.name-option {
    padding: 5px 8px;
    cursor: pointer;
    overflow-wrap: anywhere;
}
.name-option[data-highlighted],
.name-option[data-state='checked'] {
    background: var(--selection-bg);
}
.empty-option {
    padding: 5px 8px;
    color: var(--text-muted);
}
</style>
