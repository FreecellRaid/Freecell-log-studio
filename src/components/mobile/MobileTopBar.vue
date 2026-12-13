<template>
    <header class="mobile-topbar" :class="{ searching: ui.quickOpen }">
        <input
            :ref="setFileInput"
            type="file"
            accept=".txt,.trpglog,.json,.docx,application/json,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            multiple
            hidden
            @change="handleFileChange"
        />

        <button
            class="mobile-topbar-button"
            type="button"
            title="打开全局菜单"
            @click="mobileUiStore.openLeftDrawer"
        >
            <PanelLeftOpen class="ui-icon" />
        </button>

        <div class="mobile-project-summary">
            <h4><EditableName /></h4>
            <p>({{ logStore.totalMessages }} 条)</p>
        </div>
        <div class="mobile-topbar-actions">
            <QuickOpenButton compact />
            <div class="mobile-import-container">
                <TopbarPopover
                    v-model:open="showImportPopover"
                    label="导入文档/工程"
                >
                    <template #trigger>
                        <button
                            class="mobile-topbar-button"
                            type="button"
                            title="导入文档/工程"
                        >
                            <Upload class="ui-icon" />
                        </button>
                    </template>
                    <ImportPopover
                        @file="handleSelectFileImport"
                        @clipboard="handleClipboardImport"
                        @link="handleLinkImport"
                    />
                </TopbarPopover>
            </div>
            <div class="mobile-export-container">
                <TopbarPopover
                    v-model:open="showExportPopover"
                    label="导出记录"
                >
                    <template #trigger>
                        <button
                            class="mobile-topbar-button"
                            type="button"
                            title="导出记录"
                        >
                            <Download class="ui-icon" />
                        </button>
                    </template>
                    <ExportPopover />
                </TopbarPopover>
            </div>
        </div>
    </header>
</template>

<script setup lang="ts">
import QuickOpenButton from '@/components/common/QuickOpenButton.vue';
import EditableName from '@/components/common/input/EditableText.vue';
import { defineAsyncComponent, ref } from 'vue';
import { Download, PanelLeftOpen, Upload } from '@lucide/vue';
import ImportPopover from '@/components/popovers/ImportPopover.vue';
import TopbarPopover from '@/components/popovers/TopbarPopover.vue';
import { useFileImportInput } from '@/composables/application/useImporter';
import { useRemoteImportStore } from '@/stores/io/remoteImportStore';
import { useUiStore } from '@/stores/ui/uiStore';
import { useLogStore } from '@/stores/project/logStore';
import { useMobileUiStore } from '@/stores/ui/mobileUiStore';

const ExportPopover = defineAsyncComponent(
    () => import('@/components/popovers/ExportPopover.vue'),
);

const remoteImport = useRemoteImportStore();
const showImportPopover = ref(false);
const showExportPopover = ref(false);
const ui = useUiStore();
const logStore = useLogStore();
const mobileUiStore = useMobileUiStore();
const { setFileInput, triggerImport, handleFileChange, importFromClipboard } =
    useFileImportInput();

function closeImportPopover() {
    showImportPopover.value = false;
}

function handleSelectFileImport() {
    closeImportPopover();
    triggerImport();
}

async function handleClipboardImport() {
    closeImportPopover();
    await importFromClipboard();
}

function handleLinkImport() {
    closeImportPopover();
    remoteImport.open();
}
</script>

<style scoped>
.mobile-topbar {
    position: relative;
    height: calc(48px + env(safe-area-inset-top));
    padding: env(safe-area-inset-top) 10px 0;
    display: flex;
    align-items: center;
    background: var(--bg-topbar);
    border-bottom: 1px solid var(--border-color);
    flex-shrink: 0;
}

.mobile-topbar-actions {
    display: grid;
    grid-template-columns: repeat(3, 40px);
    align-items: center;
}
.searching .mobile-topbar-actions {
    grid-template-columns: minmax(0, 1fr);
    width: 100%;
}
.searching > .mobile-topbar-button,
.searching .mobile-project-summary,
.searching .mobile-import-container,
.searching .mobile-export-container {
    display: none;
}
.mobile-topbar.searching {
    z-index: 110;
}
.mobile-project-summary {
    min-width: 0;
    flex: 1;
    display: flex;
    gap: 8px;
    align-items: center;
}

.mobile-project-summary h4,
.mobile-project-summary p {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.mobile-project-summary h4 {
    line-height: 1.25;
}

.mobile-project-summary p {
    font-size: 14px;
    color: var(--text-secondary);
}

.mobile-export-container,
.mobile-import-container {
    position: relative;
    flex-shrink: 0;
}
</style>
