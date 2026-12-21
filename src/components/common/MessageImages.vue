<template>
    <div v-if="message.images?.length" class="message-images">
        <ImageCard
            v-for="image in message.images"
            :key="image.imageId"
            mode="message"
            class="message-image"
            :source="{ attachment: image }"
            :name="image.name"
            @click.stop
            @pointerdown.stop
            @dragstart.prevent.stop
            @edit="editor.open(message.messageId, image.imageId)"
            @remove="remove(image.imageId)"
        />
    </div>
</template>
<script setup lang="ts">
import ImageCard from './ImageCard.vue';
import { useImageInsertStore } from '@/stores/editor/imageInsertStore';
import type { Message } from '@/types/log';
import { useLogCommands } from '@/stores/project/logCommands';
const props = defineProps<{ message: Message }>();
const commands = useLogCommands();
const editor = useImageInsertStore();
function commit(images: NonNullable<Message['images']>) {
    commands.updateMessage(props.message.chunkId, props.message.messageId, {
        images,
    });
}
function remove(id: string) {
    commit(
        (props.message.images ?? []).filter((image) => image.imageId !== id),
    );
}
</script>
<style scoped>
.message-images {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    min-width: 0;
}
.message-image {
    width: 108px;
    max-width: 100%;
    flex: 0 0 auto;
}
</style>
