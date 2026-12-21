<template>
    <ImageAttachmentView
        compact
        :open-original="openOriginal"
        :attachment="'attachment' in source ? source.attachment : undefined"
        :preview-src="preview"
    />
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useObjectUrl } from '@vueuse/core';
import ImageAttachmentView from '@/components/common/ImageAttachmentView.vue';
import type { ImageSource } from '@/stores/editor/imageInsertStore';
const props = defineProps<{ source: ImageSource; openOriginal?: boolean }>();
const local = useObjectUrl(
    computed(() => ('file' in props.source ? props.source.file : undefined)),
);
const remote = ref<string>();
watch(
    () => ('url' in props.source ? props.source.url : undefined),
    (url, _, onCleanup) => {
        remote.value = undefined;
        if (!url) return;
        const timer = setTimeout(() => (remote.value = url), 350);
        onCleanup(() => clearTimeout(timer));
    },
    { immediate: true },
);
const preview = computed(() => local.value ?? remote.value);
</script>
