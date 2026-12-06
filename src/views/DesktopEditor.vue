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

            <aside v-if="layout.inspectorOpen" class="sidebar-right">
                <SidebarDock side="right" />
            </aside>
        </main>

        <footer class="desktop-statusbar">
            <StatusBar />
        </footer>
    </div>
</template>

<script setup lang="ts">
import { useLayoutStore } from '@/stores/ui/layoutStore';
import { onMounted } from 'vue';
import { useKeyboardShortcuts } from '@/composables/interaction/useKeyboardShortcuts';
import { useScrollbarVisibility } from '@/composables/ui/useScrollbarVisibility';
import TopMenuBar from '@/components/desktop/TopMenuBar.vue';
import SidebarDock from '@/components/desktop/SidebarDock.vue';
import MainWorkspace from '@/components/desktop/MainWorkspace.vue';
import StatusBar from '@/components/desktop/StatusBar.vue';

const layout = useLayoutStore();
useKeyboardShortcuts();
onMounted(() => {
    useScrollbarVisibility();
});
</script>
