<template>
    <div class="ide-container">
        <TopMenuBar />

        <main class="middle-section">
            <aside class="sidebar-left">
                <SidebarDock side="left" />
            </aside>

            <section class="workspace">
                <MainWorkspace />
            </section>

            <aside
                v-show="layout.inspectorOpen || layout.dragging"
                class="sidebar-right"
            >
                <SidebarDock side="right" />
            </aside>
            <Teleport
                v-for="item in visiblePanels"
                :key="item.panel"
                defer
                :to="'#dock-content-' + item.side"
            >
                <PanelHost
                    :panel="item.panel"
                    :show-header="false"
                    :side="item.side"
                    @close="layout.closeSide(item.side)"
                />
            </Teleport>
        </main>

        <footer class="desktop-statusbar">
            <StatusBar />
        </footer>
    </div>
</template>

<script setup lang="ts">
import { useLayoutStore } from '@/stores/ui/layoutStore';
import PanelHost from '@/components/panels/PanelHost.vue';
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { useKeyboardShortcuts } from '@/composables/interaction/useKeyboardShortcuts';
import { useScrollbarVisibility } from '@/composables/ui/useScrollbarVisibility';
import TopMenuBar from '@/components/desktop/TopMenuBar.vue';
import SidebarDock from '@/components/desktop/SidebarDock.vue';
import MainWorkspace from '@/components/desktop/MainWorkspace.vue';
import StatusBar from '@/components/desktop/StatusBar.vue';

const layout = useLayoutStore();
const visiblePanels = computed(() =>
    (['left', 'right'] as const).flatMap((side) => {
        const panel = layout.active(side);
        return panel && layout.visible(side) ? [{ panel, side }] : [];
    }),
);
onBeforeUnmount(() => {
    layout.dragging = null;
});
useKeyboardShortcuts();
onMounted(() => {
    useScrollbarVisibility();
});
</script>
