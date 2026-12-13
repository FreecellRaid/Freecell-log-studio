<template>
    <PopoverRoot v-model:open="open">
        <PopoverTrigger as-child><slot name="trigger" /></PopoverTrigger>
        <PopoverPortal to="#editor">
            <PopoverContent
                class="topbar-menu-surface"
                side="bottom"
                align="end"
                :side-offset="4"
                :collision-padding="8"
                :aria-label="label"
            >
                <slot />
            </PopoverContent>
        </PopoverPortal>
    </PopoverRoot>
</template>
<script setup lang="ts">
import {
    PopoverRoot,
    PopoverTrigger,
    PopoverPortal,
    PopoverContent,
} from 'reka-ui';
defineProps<{ label: string }>();
const open = defineModel<boolean>('open', { default: false });
</script>
<style scoped>
:global(.topbar-menu-surface) {
    z-index: 150;
    background: var(--bg-topbar);
}
</style>
