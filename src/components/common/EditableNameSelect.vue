<template>
    <ComboboxRoot
        v-model:open="open"
        :model-value="modelValue"
        :reset-search-term-on-blur="false"
        :reset-search-term-on-select="false"
        open-on-click
        class="editable-name-select"
        @update:model-value="selectName"
        @focusout="handleFocusOut"
    >
        <ComboboxAnchor class="name-control" :class="{ 'is-open': open }">
            <ComboboxInput
                :model-value="modelValue"
                :aria-label="label"
                @update:model-value="emit('update:modelValue', $event)"
                @keydown.capture="handleKeydown"
            />
            <ComboboxTrigger :aria-label="`切换${label}`" tabindex="-1">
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
                <ComboboxViewport class="name-options-viewport">
                    <ComboboxItem
                        v-for="name in options.filter(Boolean)"
                        :key="name"
                        :value="name"
                        class="name-option"
                    >
                        <span class="item-label" :title="name">{{ name }}</span>
                        <Check
                            class="check-icon"
                            :class="{ 'is-checked': name === modelValue }"
                        />
                    </ComboboxItem>
                    <ComboboxEmpty class="empty-option">
                        无匹配{{ label }}，可直接输入新{{ label }}
                    </ComboboxEmpty>
                </ComboboxViewport>
            </ComboboxContent>
        </ComboboxPortal>
    </ComboboxRoot>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref, useId } from 'vue';
import { Check, ChevronDown } from '@lucide/vue';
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

withDefaults(
    defineProps<{
        modelValue: string;
        options: readonly string[];
        ownerId?: string;
        label?: string;
    }>(),
    { label: '角色名' },
);
const emit = defineEmits<{
    'update:modelValue': [value: string];
    select: [];
    commit: [];
    cancel: [];
    blur: [];
}>();
const open = ref(false);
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
    const activeId = (event.target as HTMLElement).getAttribute(
        'aria-activedescendant',
    );
    const hasHighlightedOption = activeId && document.getElementById(activeId);
    if (event.key === 'Enter' && (!open.value || !hasHighlightedOption)) {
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
    align-items: center;
    gap: 6px;
    width: 100%;
    box-sizing: border-box;
    padding: 5px 8px;
    min-height: 28px;
    border: 1px solid var(--border-color);
    border-radius: 4px;
    background: var(--bg-workspace);
    font-family: inherit;
    font-size: 12px;
    transition: border-color 0.15s;
}
.name-control:hover,
.name-control:focus-within,
.name-control.is-open {
    border-color: var(--active-accent);
}
.name-control input {
    flex: 1;
    min-width: 0;
    width: 100%;
    padding: 0;
    border: none;
    outline: none;
    background: transparent;
    color: inherit;
    font: inherit;
    text-overflow: ellipsis;
}
.name-control button {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    padding: 0;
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
    max-width: var(--reka-combobox-content-available-width);
    max-height: min(240px, var(--reka-combobox-content-available-height));
    overflow: hidden;
    padding: 4px;
    border: 1px solid var(--border-color);
    border-radius: 4px;
    background: var(--bg-topbar);
    color: var(--text-primary);
    box-shadow: 0 6px 20px var(--box-shadow);
}
:global(.name-options-viewport) {
    max-height: min(
        230px,
        calc(var(--reka-combobox-content-available-height) - 10px)
    );
    overflow-y: auto;
}
.name-option {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    padding: 5px 8px;
    border-radius: 4px;
    background: transparent;
    color: var(--text-primary);
    font-family: inherit;
    font-size: 12px;
    text-align: left;
    cursor: pointer;
    outline: none;
    user-select: none;
}
.name-option[data-highlighted] {
    background: var(--hover-bg);
}
.item-label {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.check-icon {
    flex-shrink: 0;
    width: 12px;
    height: 12px;
    color: transparent;
}
.check-icon.is-checked {
    color: var(--active-accent);
}
.empty-option {
    padding: 5px 8px;
    color: var(--text-muted);
}
</style>
