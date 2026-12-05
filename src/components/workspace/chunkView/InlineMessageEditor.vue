<template>
    <div
        ref="root"
        class="inline-message-editor"
        :class="{
            'is-compact': ui.compactMessages,
            'is-selected': isSelected,
            'is-active': isActive,
        }"
        :data-message-editor-id="message.messageId"
        v-click-outside="handleOutside"
        @click.stop
        @dblclick.stop
    >
        <DesktopMessageActions
            :message-id="message.messageId"
            @insert="emit('actionInsert')"
            @merge="emit('actionMerge')"
            @split="emit('actionSplit')"
            @delete="emit('actionDelete')"
        />
        <MessageDisplay :message="message">
            <template #name>
                <div class="name-editor">
                    <EditableNameSelect
                        :model-value="playerName"
                        :options="nameOptions"
                        :owner-id="message.messageId"
                        @update:model-value="emit('updatePlayerName', $event)"
                        @commit="emit('save')"
                        @cancel="emit('cancel')"
                    />
                </div>
            </template>
            <template #content>
                <div class="textarea-wrapper">
                    <div class="height-mirror">{{ content }}&nbsp;</div>
                    <textarea
                        ref="input"
                        class="content-editor"
                        :value="content"
                        aria-label="消息正文"
                        @input="
                            emit(
                                'updateContent',
                                ($event.target as HTMLTextAreaElement).value,
                            )
                        "
                        @keydown="handleKeydown"
                    />
                </div>
            </template>
        </MessageDisplay>
    </div>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { Message } from '@/types/log';
import DesktopMessageActions from './DesktopMessageActions.vue';
import MessageDisplay from '@/components/common/MessageDisplay.vue';
import EditableNameSelect from '@/components/common/input/EditableSelect.vue';
import { useUiStore } from '@/stores/ui/uiStore';
import { vClickOutside } from '@/directives/clickOutside';
const props = defineProps<{
    message: Message;
    content: string;
    playerName: string;
    nameOptions: readonly string[];
    isSelected: boolean;
    isActive: boolean;
}>();
const emit = defineEmits<{
    updateContent: [value: string];
    updatePlayerName: [value: string];
    save: [];
    cancel: [];
    actionInsert: [];
    actionMerge: [];
    actionSplit: [];
    actionDelete: [];
}>();
const ui = useUiStore();
const root = ref<HTMLElement | null>(null);
const input = ref<HTMLTextAreaElement | null>(null);
defineExpose({ element: root });
onMounted(() => {
    input.value?.focus({ preventScroll: true });
    input.value?.setSelectionRange(props.content.length, props.content.length);
});
function handleOutside(event: PointerEvent) {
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
    emit('save');
}
function handleKeydown(event: KeyboardEvent) {
    if (event.isComposing) return;
    if (
        event.key === 'Enter' &&
        !event.shiftKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
    ) {
        event.preventDefault();
        emit('save');
    } else if (event.key === 'Escape') {
        event.stopPropagation();
        emit('cancel');
    }
}
</script>
<style scoped>
.inline-message-editor {
    box-sizing: border-box;
    padding: 10px 20px;
    background: var(--bg-workspace);
    color: var(--text-primary);
    box-shadow: inset 0 0 0 1px var(--active-accent);
}
.inline-message-editor.is-selected.is-active {
    background-color: var(--selection-bg);
}
.inline-message-editor.is-selected:not(.is-active) {
    background-color: var(--inactive-selection-bg);
}
.inline-message-editor.is-compact {
    padding-block: 6px;
}
.name-editor {
    width: 200px;
    max-width: 100%;
}
.textarea-wrapper {
    position: relative;
    width: 100%;
}
.height-mirror,
.content-editor {
    box-sizing: border-box;
    min-height: 3em;
    padding: 4px 8px;
    border: 1px solid transparent;
    font: inherit;
    line-height: inherit;
    white-space: pre-wrap;
    overflow-wrap: break-word;
}
.height-mirror {
    visibility: hidden;
}
.content-editor {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border-color: var(--active-accent);
    border-radius: 4px;
    resize: none;
    outline: none;
    overflow: hidden;
    background-color: var(--bg-workspace);
    color: inherit;
}
</style>
