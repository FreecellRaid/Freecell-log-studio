<template>
    <MessageDetailPanel
        v-if="panel === 'inspector'"
        :session-target="sessionTarget"
        :show-header="showHeader"
        @close="$emit('close')"
    />
    <component v-else :is="panels[panel]" />
</template>

<script setup lang="ts">
import type { LeftPanel } from '@/types/editorLayout';
import ChunkListPanel from './ChunkListPanel.vue';
import StylePanel from '@/components/panels/stylePanel/StylePanel.vue';
import SearchPanel from './SearchPanel.vue';
import ExportFormatPanel from './ExportFormatPanel.vue';
import ResourcePanel from './ResourcePanel.vue';
import MessageDetailPanel from '@/components/panels/messageDetailPanel/MessageDetailPanel.vue';

withDefaults(
    defineProps<{
        panel: LeftPanel | 'inspector';
        sessionTarget?: boolean;
        showHeader?: boolean;
    }>(),
    { showHeader: true },
);
defineEmits<{ close: [] }>();
const panels = {
    chunkList: ChunkListPanel,
    coloring: StylePanel,
    search: SearchPanel,
    exportFormat: ExportFormatPanel,
    resources: ResourcePanel,
};
</script>
