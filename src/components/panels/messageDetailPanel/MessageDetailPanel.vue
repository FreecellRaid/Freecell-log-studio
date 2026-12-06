<template>
    <div class="panel" v-command-scope="{ area: 'panel', panel: 'inspector' }">
        <header v-if="showHeader" class="panel-header">
            <div class="header-title">
                <h3>消息详情</h3>
                <div class="count" v-if="selectedItems.length > 0">
                    {{ selectedItems.length }}
                </div>
            </div>
            <button
                type="button"
                class="panel-header-action-button icon-interactive"
                title="关闭"
                aria-label="关闭"
                @click="$emit('close')"
            >
                <X class="ui-icon" />
            </button>
        </header>

        <div class="inspector-content">
            <div v-if="!selectedItems.length" class="panel-empty-hint">
                <div>
                    未选中消息
                    <br />
                    在编辑器中点击消息以查看详情
                </div>
            </div>

            <div
                v-for="message in selectedItems"
                :key="message.messageId"
                class="message-detail-card"
                @vue:before-unmount="flushDrafts(message)"
            >
                <div class="property-grid">
                    <MessageDetailEditor
                        :message="message"
                        :show-meta="!sessionTarget"
                        :content-rows="sessionTarget ? 7 : 5"
                        :values="getMessageValues(message)"
                        @text-input="
                            (field, value) => updateDraft(message, field, value)
                        "
                        @commit-text="
                            (field) =>
                                commitDraft(
                                    message.chunkId,
                                    message.messageId,
                                    field,
                                )
                        "
                        @field-change="
                            (field, value) =>
                                updateField(
                                    message.chunkId,
                                    message.messageId,
                                    field,
                                    value,
                                )
                        "
                    />
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { vCommandScope } from '@/directives/commandScope';
import { useSelectionStore } from '@/stores/editor/selectionStore';
import { useEditorSessionStore } from '@/stores/editor/editorSessionStore';
import { computed, watch } from 'vue';
import { X } from '@lucide/vue';
import MessageDetailEditor from './MessageDetailEditor.vue';
import type {
    MessageDetailTextField,
    MessageDetailValues,
} from './MessageDetailEditor.vue';
import { useSelectionContext } from '@/composables/application/useSelectionContext';
import { useDraftValues } from '@/composables/application/useDraftValues';
import { useLogStore } from '@/stores/project/logStore';
import { useLogCommands } from '@/stores/project/logCommands';
import type { Message } from '@/types/log';

const props = withDefaults(
    defineProps<{ sessionTarget?: boolean; showHeader?: boolean }>(),
    { showHeader: true },
);
defineEmits<{ close: [] }>();
const session = useEditorSessionStore();
const selection = useSelectionStore();
const activeContext = useSelectionContext(() => selection.inspectorScope);

const logStore = useLogStore();
const logCommands = useLogCommands();
const selectedItems = computed(() => {
    if (!props.sessionTarget) return activeContext.selectedMessages.value;
    const target = session.activeTarget;
    const message =
        target?.kind === 'message' &&
        logStore.messagesById.get(target.messageId);
    return message ? [message] : [];
});

const messageDrafts = useDraftValues<MessageDetailTextField>();

const textFields = ['playerName', 'account', 'content', 'note'] as const;

// 切换到移动布局时，内联编辑器可能已有尚未提交的草稿。
watch(
    () => (props.sessionTarget ? session.activeTarget : null),
    (target) => {
        if (target?.kind !== 'message' || !session.messageDraft) return;
        const message = logStore.messagesById.get(target.messageId);
        if (!message) return;
        for (const field of textFields) {
            const value = session.messageDraft[field];
            if (value !== message[field])
                messageDrafts.update(message.messageId, field, value ?? '');
        }
    },
    { immediate: true },
);

function getDraftValue(message: Message, field: MessageDetailTextField) {
    return messageDrafts.getValue(
        message.messageId,
        field,
        message[field] ?? '',
    );
}

function getMessageValues(message: Message): MessageDetailValues {
    if (props.sessionTarget && session.messageDraft)
        return session.messageDraft;
    return {
        playerName: getDraftValue(message, 'playerName'),
        account: getDraftValue(message, 'account'),
        role: message.role,
        content: getDraftValue(message, 'content'),
        note: getDraftValue(message, 'note'),
        isOoc: message.isOoc,
        isCommand: message.isCommand,
    };
}

function updateDraft(
    message: Message,
    field: MessageDetailTextField,
    value: string,
) {
    if (props.sessionTarget) session.updateMessageDraft(field, value);
    messageDrafts.update(message.messageId, field, value);
}

function commitDraft(
    chunkId: string,
    messageId: string,
    field: MessageDetailTextField,
) {
    messageDrafts.commit(messageId, field, (value) => {
        logCommands.updateMessage(chunkId, messageId, {
            [field]: value,
        });
    });
}

function flushDrafts(message: Message) {
    const current = logStore.messagesById.get(message.messageId);
    if (current !== message) return;
    for (const field of textFields) {
        commitDraft(current.chunkId, current.messageId, field);
    }
}

function updateField<K extends keyof MessageDetailValues>(
    chunkId: string,
    messageId: string,
    field: K,
    value: MessageDetailValues[K],
) {
    if (props.sessionTarget) session.updateMessageDraft(field, value);
    logCommands.updateMessage(chunkId, messageId, {
        [field]: value,
    });
}
</script>

<style scoped>
.panel-header,
.message-detail-card {
    border-bottom: 1px solid var(--border-color);
}

.count {
    font-weight: normal;
    font-size: 12px;
}

.header-title {
    flex-wrap: wrap;
    min-width: 0;
}

.panel-header-action-button {
    flex-shrink: 0;
}

.inspector-content {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
}
</style>
