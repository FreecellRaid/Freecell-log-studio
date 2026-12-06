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
            <PanelHost panel="inspector" session-target @close="closeSheet" />
        </section>
    </div>
</template>

<script setup lang="ts">
import { watch } from 'vue';
import PanelHost from '@/components/panels/PanelHost.vue';
import { useMobileUiStore } from '@/stores/ui/mobileUiStore';
import { useEditorSessionStore } from '@/stores/editor/editorSessionStore';
import { useSwipeGesture } from '@/composables/interaction/useSwipeGesture';

const mobileUiStore = useMobileUiStore();
const editorSessionStore = useEditorSessionStore();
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

function closeSheet() {
    mobileUiStore.closeOverlay();
    editorSessionStore.stopEditing();
}

watch(
    () => editorSessionStore.activeTarget,
    (target) => {
        if (target?.kind !== 'message') {
            mobileUiStore.closeOverlay();
        }
    },
);
</script>

<style scoped>
.mobile-sheet-backdrop {
    align-items: flex-end;
}

.mobile-sheet :deep(.panel) {
    height: auto;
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
