import { readonly, ref, shallowRef } from 'vue';
import { defineStore } from 'pinia';
import type { RightPanel } from '@/components/panels/panelSlots';
import type { LeftPanel } from '@/types/editorLayout';

function createSidebar<Panel extends string>(initial: Panel) {
    const active = shallowRef<Panel>(initial);
    const visible = ref(false);
    function select(panel: Panel) {
        active.value = panel;
    }
    function open(panel = active.value) {
        select(panel);
        visible.value = true;
    }
    function close() {
        visible.value = false;
    }
    function toggle() {
        visible.value = !visible.value;
    }
    return {
        active: readonly(active),
        visible: readonly(visible),
        select,
        open,
        close,
        toggle,
    };
}

export const useLayoutStore = defineStore('layout', () => {
    const left = createSidebar<LeftPanel>('chunkList');
    const right = createSidebar<RightPanel>('inspector');
    let initialized = false;
    function initialize(isMobile: boolean) {
        if (initialized) return;
        initialized = true;
        if (!isMobile) left.open();
    }
    return {
        sidebarOpen: left.visible,
        activePanel: left.active,
        rightPanel: right.active,
        inspectorOpen: right.visible,
        initialize,
        selectPanel: left.select,
        openPanel: left.open,
        closePanel: left.close,
        togglePanel: left.toggle,
        openInspector: right.open,
        closeInspector: right.close,
        toggleInspector: right.toggle,
    };
});
