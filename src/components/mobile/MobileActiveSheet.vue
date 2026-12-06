<template>
    <div
        v-if="mobileUiStore.activeSheet"
        class="mobile-sheet-backdrop"
        @click.self="closeSheet"
        @touchstart="closeGesture.onTouchStart"
        @touchend="closeGesture.onTouchEnd"
        @touchcancel="closeGesture.onTouchCancel"
    >
        <section class="mobile-sheet">
            <header class="mobile-drawer-header">
                <h2>编辑消息</h2>
                <button
                    class="mobile-icon-button"
                    type="button"
                    title="关闭"
                    @click="closeSheet"
                >
                    <X class="ui-icon" />
                </button>
            </header>

            <div
                v-if="
                    mobileUiStore.activeSheet === 'message' &&
                    editingMessage &&
                    messageDraft
                "
                class="mobile-form"
            >
                <MessageDetailEditor
                    :message="editingMessage"
                    :values="messageDraft"
                    :show-meta="false"
                    :content-rows="7"
                    @text-input="updateMessageDraftText"
                    @commit-text="commitMessageDraftText"
                    @field-change="updateMessageDraftField"
                />
            </div>
        </section>
    </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, watch } from 'vue';
import { X } from '@lucide/vue';
import type {
    MessageDetailTextField,
    MessageDetailValues,
} from '@/components/common/MessageDetailEditor.vue';
import { useLogCommands } from '@/stores/project/logCommands';
import { useLogStore } from '@/stores/project/logStore';
import { useMobileUiStore } from '@/stores/ui/mobileUiStore';
import { useEditorSessionStore } from '@/stores/editor/editorSessionStore';
import { useSwipeGesture } from '@/composables/interaction/useSwipeGesture';

const MessageDetailEditor = defineAsyncComponent(
    () => import('@/components/common/MessageDetailEditor.vue'),
);

const mobileUiStore = useMobileUiStore();
const editorSessionStore = useEditorSessionStore();
const logStore = useLogStore();
const logCommands = useLogCommands();
const editingMessage = computed(() => {
    const target = editorSessionStore.activeTarget;
    if (target?.kind !== 'message') return null;
    return logStore.messagesById.get(target.messageId) ?? null;
});
const messageDraft = computed(() => editorSessionStore.messageDraft);
const closeGesture = useSwipeGesture({
    direction: 'down',
    canStart: (event) => {
        const target = event.target;
        const sheet =
            target instanceof Element ? target.closest('.mobile-sheet') : null;
        return !(sheet instanceof HTMLElement) || sheet.scrollTop === 0;
    },
    onSwipe: closeSheet,
});

function updateMessageDraftText(field: MessageDetailTextField, value: string) {
    editorSessionStore.updateMessageDraft(field, value);
}

function commitMessageDraftText(field: MessageDetailTextField) {
    const target = editorSessionStore.activeTarget;
    if (target?.kind !== 'message' || !messageDraft.value) return;
    logCommands.updateMessage(target.chunkId, target.messageId, {
        [field]: messageDraft.value[field],
    });
}

function updateMessageDraftField<K extends keyof MessageDetailValues>(
    field: K,
    value: MessageDetailValues[K],
) {
    editorSessionStore.updateMessageDraft(field, value);
    const target = editorSessionStore.activeTarget;
    if (target?.kind !== 'message' || !messageDraft.value) return;
    logCommands.updateMessage(target.chunkId, target.messageId, {
        [field]: value,
    });
}

function closeSheet() {
    mobileUiStore.closeOverlay();
    editorSessionStore.stopEditing();
}

watch(
    () => editorSessionStore.activeTarget,
    (target) => {
        if (!target) {
            mobileUiStore.closeOverlay();
        }
    },
);
</script>

<style scoped>
.mobile-sheet-backdrop {
    align-items: flex-end;
}

.mobile-sheet {
    width: 100%;
    max-height: min(78dvh, 720px);
    overflow-y: auto;
    background: var(--bg-workspace);
    border-radius: 12px 12px 0 0;
    padding-bottom: env(safe-area-inset-bottom);
    box-shadow: 0 -8px 30px var(--box-shadow);
}
</style>
