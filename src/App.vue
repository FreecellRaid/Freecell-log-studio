<template>
    <div id="editor" :class="[{ 'dark-mode': uiStore.isDarkMode }]">
        <div
            :inert="Boolean(editorDialogs.top)"
            :aria-hidden="editorDialogs.top ? true : undefined"
        >
            <component :is="isMobile ? MobileEditor : DesktopEditor" />
        </div>
        <ModalHost />
    </div>
</template>

<script setup lang="ts">
import { useTitle } from '@vueuse/core';
import { useLogStore } from '@/stores/project/logStore';
import { useDialogStore } from '@/stores/ui/dialogStore';

import { useLayoutStore } from '@/stores/ui/layoutStore';

import { defineAsyncComponent, onMounted, onUnmounted, watch } from 'vue';
import { useUiStore } from './stores/ui/uiStore.js';
import { useResponsiveMode } from '@/composables/ui/useResponsiveMode.js';
import { useEditorRuntime } from '@/composables/application/useEditorRuntime';
import { useRemoteImportStore } from '@/stores/io/remoteImportStore.js';
import { useHistoryStore } from '@/stores/editor/historyStore';
import { useProjectStorageStore } from '@/stores/io/projectStorageStore';
import ModalHost from '@/components/modal/ModalHost.vue';

const remoteImport = useRemoteImportStore();
function importFromLocation() {
    const hash = window.location.hash;
    if (
        hash.startsWith('#2-') ||
        new URLSearchParams(hash.slice(1)).has('source')
    ) {
        void remoteImport.importLink(window.location.href);
    } else {
        remoteImport.close();
    }
}

const DesktopEditor = defineAsyncComponent(
    () => import('./views/DesktopEditor.vue'),
);
const MobileEditor = defineAsyncComponent(
    () => import('./views/MobileEditor.vue'),
);

const logStore = useLogStore();
useTitle(() => logStore.projectName || 'Freecell Log Studio');

const uiStore = useUiStore();
const { isMobile } = useResponsiveMode();
const editorDialogs = useDialogStore();
const editorLayout = useLayoutStore();
const historyStore = useHistoryStore();
const projectStorage = useProjectStorageStore();
editorLayout.initialize(isMobile.value);
watch(isMobile, editorLayout.setMobile, { flush: 'sync' });
useEditorRuntime();

onMounted(() => {
    // 后台迁移存档，不等待、不自动替换当前工作区；失败后存储入口仍可重试。
    void projectStorage
        .initialize()
        .catch((error: unknown) => console.error(error));
    window.addEventListener('hashchange', importFromLocation);
    importFromLocation();
    // 有未保存修改时拦截刷新/关闭，交由浏览器弹出确认
    window.addEventListener('beforeunload', handleBeforeUnload);
});
onUnmounted(() => {
    window.removeEventListener('hashchange', importFromLocation);
    window.removeEventListener('beforeunload', handleBeforeUnload);
    remoteImport.cancel();
});

function handleBeforeUnload(event: BeforeUnloadEvent) {
    if (!historyStore.hasUnsavedChanges()) return;
    event.preventDefault();
    event.returnValue = '';
}
</script>
