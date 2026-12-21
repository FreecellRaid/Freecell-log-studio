import { useDialogStore } from '@/stores/ui/dialogStore';
import { normalizeImageUrl } from '@/utils/imageUrl';
import { retryAfterResourceCleanup } from '@/io/storage/resourceCleanup';
import { currentResourceRoots } from '@/composables/application/resourceRoots';
import { defineStore } from 'pinia';
import { ref, shallowRef } from 'vue';
import { useLogStore } from '@/stores/project/logStore';
import { useLogCommands } from '@/stores/project/logCommands';
import { resourceRepository } from '@/io/storage/resourceStorage';
import { generateId } from '@/utils/id';
import type { ImageAttachment } from '@/types/resource';
import type { LogDocument } from '@/types/log';

export type ImageSource =
    | { file: File }
    | { url: string }
    | { attachment: ImageAttachment };
export type ImageDraft = ImageSource & { name: string };

function persist(source: ImageSource) {
    if ('attachment' in source) return source.attachment.resourceId;
    if ('file' in source) {
        const { file } = source;
        return retryAfterResourceCleanup(
            () => resourceRepository.addLocal(file, file.name),
            currentResourceRoots,
        );
    }
    const url = normalizeImageUrl(source.url);
    return retryAfterResourceCleanup(
        () => resourceRepository.addRemote(url),
        currentResourceRoots,
    );
}

export const useImageInsertStore = defineStore('imageInsert', () => {
    const target = shallowRef<{
        projectId: string;
        messageId: string;
        documents: LogDocument[];
        imageId?: string;
        resourceId?: string;
    } | null>(null);
    const loading = ref(false);
    const error = ref('');
    let attempt = 0;
    const log = useLogStore();
    const commands = useLogCommands();
    const editorDialogs = useDialogStore();
    function open(messageId: string, imageId?: string) {
        const image = log.messagesById
            .get(messageId)
            ?.images?.find((item) => item.imageId === imageId);
        if (imageId && !image) return;
        attempt++;
        target.value = {
            projectId: log.projectId,
            messageId,
            documents: log.documents,
            imageId,
            resourceId: image?.resourceId,
        };
        loading.value = false;
        error.value = '';
        editorDialogs.open('imageInsert');
    }
    async function saveEdit(input: {
        name: string;
        position: number;
        replacement?: ImageSource;
    }) {
        if (loading.value || !target.value?.imageId) return;
        const destination = target.value;
        const ticket = ++attempt;
        loading.value = true;
        error.value = '';
        try {
            if (!Number.isInteger(input.position) || input.position < 1)
                throw new Error('请输入有效的图片顺序。');
            const resourceId = input.replacement
                ? await persist(input.replacement)
                : destination.resourceId!;
            if (ticket !== attempt) return;
            const message = log.messagesById.get(destination.messageId);
            const images = [...(message?.images ?? [])];
            const index = images.findIndex(
                (image) => image.imageId === destination.imageId,
            );
            if (
                log.projectId !== destination.projectId ||
                log.documents !== destination.documents ||
                !message ||
                index < 0 ||
                images[index]!.resourceId !== destination.resourceId
            )
                throw new Error(
                    '目标图片已变更、删除或工作区已切换，请重新打开编辑。',
                );
            if (input.position > images.length)
                throw new Error('图片顺序超出了当前图片数量。');
            const original = images[index]!;
            const updated = {
                ...original,
                resourceId,
                name: input.name.trim() || '图片',
            };
            if (
                original.resourceId !== updated.resourceId ||
                original.name !== updated.name ||
                index !== input.position - 1
            ) {
                images.splice(index, 1);
                images.splice(input.position - 1, 0, updated);
                commands.updateMessage(message.chunkId, message.messageId, {
                    images,
                });
            }
            close();
        } catch (reason) {
            if (ticket === attempt)
                error.value =
                    reason instanceof Error
                        ? reason.message
                        : '图片保存失败，请重试。';
        } finally {
            if (ticket === attempt) loading.value = false;
        }
    }
    function cancel() {
        attempt++;
        loading.value = false;
        target.value = null;
    }
    function close() {
        cancel();
        editorDialogs.close('imageInsert');
    }
    async function insert(items: readonly ImageDraft[]) {
        if (loading.value || !target.value || !items.length) return;
        const ticket = ++attempt;
        const destination = target.value;
        loading.value = true;
        error.value = '';
        try {
            const attachments: ImageAttachment[] = [];
            for (const item of items) {
                const resourceId = await persist(item);
                if (ticket !== attempt) return;
                attachments.push({
                    imageId: generateId(),
                    resourceId,
                    name:
                        item.name.trim() ||
                        ('file' in item ? item.file.name : '图片'),
                });
            }
            const message = log.messagesById.get(destination.messageId);
            if (
                ticket !== attempt ||
                log.projectId !== destination.projectId ||
                log.documents !== destination.documents ||
                !message
            )
                throw new Error('目标消息已删除或工作区已切换，未插入图片。');
            commands.updateMessage(message.chunkId, message.messageId, {
                images: [...(message.images ?? []), ...attachments],
            });
            close();
        } catch (reason) {
            if (ticket === attempt)
                error.value =
                    reason instanceof Error
                        ? reason.message
                        : '图片保存失败，请重试。';
        } finally {
            if (ticket === attempt) loading.value = false;
        }
    }
    return { target, loading, error, open, close, cancel, insert, saveEdit };
});
