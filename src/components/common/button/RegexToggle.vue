<template>
    <button
        type="button"
        class="icon-button regex-toggle"
        :class="{ 'is-active': enabled }"
        :aria-pressed="enabled"
        aria-label="启用正则"
        :title="enabled ? '关闭正则' : '启用正则'"
        @click="enabled = !enabled"
    >
        <RegexIcon class="ui-icon" />
    </button>
</template>
<script setup lang="ts">
import { RegexIcon } from '@lucide/vue';
const enabled = defineModel<boolean>({ required: true });
</script>
<style scoped>
.regex-toggle {
    position: absolute;
    right: 6px;
    top: 50%;
    transform: translateY(-50%);
    border-radius: 4px;
    width: 20px;
    height: 20px;
    padding: 0;
}

.regex-toggle .ui-icon {
    width: 14px;
    height: 14px;
}

.regex-toggle:hover {
    background: var(--hover-bg);
    color: var(--text-primary);
}

.regex-toggle.is-active {
    border-color: var(--active-accent);
    background: var(--selection-bg);
    color: var(--text-primary);
}
</style>
