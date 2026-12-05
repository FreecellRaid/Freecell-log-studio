<template>
    <WorkspaceViewFrame
        :command-scope="{ area: 'scene', paneId, chunkId: originalId }"
        :title="chunk?.chunkName || '未知场景'"
        :icon="FileText"
        :can-split="!!chunk"
        close-label="关闭场景"
        @split="navigation.splitPane({ kind: 'scene', chunkId: originalId })"
    >
        <template #titleHint>({{ messages.length }} 条消息)</template>
        <template #actions>
            <button
                v-if="isMobile && chunk"
                class="view-action-btn"
                type="button"
                title="重命名场景"
                aria-label="重命名场景"
                @click.stop="startChunkRename"
            >
                <Pencil class="ui-icon" />
            </button>
        </template>

        <component
            v-if="chunk"
            :is="isMobile ? MobileMessageList : DesktopMessageList"
            :pane-id="paneId"
            :key="chunk.chunkId"
            :chunk="chunk"
            :previous="siblings[chunk.chunkIndex - 1]"
            :next="siblings[chunk.chunkIndex + 1]"
            :messages="messages"
        />
        <div v-else class="view-empty-hint">
            当前场景已不存在，请从场景列表选择其他场景。
        </div>
    </WorkspaceViewFrame>
</template>

<script setup lang="ts">
import WorkspaceViewFrame from '@/components/workspace/WorkspaceViewFrame.vue';
import {
    defineAsyncComponent,
    computed,
    toValue,
    type MaybeRefOrGetter,
} from 'vue';
import { FileText, Pencil } from '@lucide/vue';
import { useResponsiveMode } from '@/composables/ui/useResponsiveMode';
import { useEditorNavigation } from '@/composables/application/useEditorNavigation';
import { useMobileUiStore } from '@/stores/ui/mobileUiStore';
import { useEditorSessionStore } from '@/stores/editor/editorSessionStore';
import { useLogStore } from '@/stores/project/logStore';
import { useStyleStore } from '@/stores/project/styleStore';
import { getVisibleMessages } from '@/editor/messageVisibility';
import { useUiStore } from '@/stores/ui/uiStore';

const DesktopMessageList = defineAsyncComponent(
    () => import('@/components/workspace/chunkView/DesktopMessageActions.vue'),
);
const MobileMessageList = defineAsyncComponent(
    () => import('@/components/workspace/chunkView/MobileMessageList.vue'),
);
const props = defineProps<{ paneId: string; originalId: string }>();
const { isMobile } = useResponsiveMode();
const { chunk, messages, siblings } = useChunkView(() => props.originalId);
const navigation = useEditorNavigation();
const mobileUiStore = useMobileUiStore();
const editorSessionStore = useEditorSessionStore();

function startChunkRename() {
    if (!chunk.value) return;
    editorSessionStore.startEditing(
        { kind: 'chunkName', chunkId: chunk.value.chunkId },
        props.paneId,
    );
    mobileUiStore.openSheet('chunkName');
}

function useChunkView(chunkId: MaybeRefOrGetter<string>) {
    const logStore = useLogStore();
    const styleStore = useStyleStore();
    const uiStore = useUiStore();
    const chunk = computed(() => logStore.findChunkById(toValue(chunkId)));
    const messages = computed(() =>
        getVisibleMessages(
            chunk.value?.messages ?? [],
            styleStore.viewSettings,
            uiStore.showHidden,
        ),
    );
    const siblings = computed(() =>
        chunk.value
            ? (logStore.findDocumentById(chunk.value.docId)?.chunks ?? [])
            : [],
    );
    return { chunk, messages, siblings };
}
</script>
