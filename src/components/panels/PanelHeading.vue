<template>
    <Teleport v-if="side" :to="'#dock-actions-' + side"><slot /></Teleport>
    <header v-else class="panel-header">
        <div class="header-title">
            <h3>{{ title }}</h3>
        </div>
        <slot />
    </header>
</template>

<script setup lang="ts">
import { computed, inject, type ComputedRef } from 'vue';
import { panelSlots } from './panelSlots';
import type { DockSide, DockPanel } from '@/types/editorLayout';

const props = defineProps<{ panel: DockPanel }>();
const side = inject<ComputedRef<DockSide | undefined>>('dockSide');
const title = computed(
    () => panelSlots.find((item) => item.name === props.panel)?.title,
);
</script>

<style scoped>
.panel-header {
    position: sticky;
    top: 0;
    z-index: 2;
    background: var(--bg-sidebar);
}
</style>
