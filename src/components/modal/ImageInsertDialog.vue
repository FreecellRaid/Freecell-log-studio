<template>
    <ModalDialog
        class="image-editor"
        :title="!editing ? '插入图片' : replacing ? '更换图片' : '编辑图片'"
        title-id="image-insert-title"
        @close="store.close()"
    >
        <template #icon><ImagePlus class="ui-icon" /></template>
        <fieldset :disabled="store.loading">
            <ImagePicker
                v-if="!editing || replacing"
                ref="picker"
                :single="editing"
            />
            <template v-else-if="attachment">
                <div v-if="replacement" class="preview">
                    <ImageDraftPreview :source="replacement" open-original />
                </div>
                <ImageAttachmentView
                    v-else
                    :attachment="attachment"
                    open-original
                />
                <div v-if="replacement" class="actions">
                    <button
                        class="text-button"
                        @click="replacement = undefined"
                    >
                        恢复原图
                    </button>
                </div>
                <div class="image-fields">
                    <label>
                        图片名称
                        <input
                            v-model="name"
                            type="text"
                            placeholder="图片"
                            @keydown.enter.exact.prevent="submit"
                        />
                    </label>
                    <label v-if="images.length > 1" for="image-order">
                        排列顺序（共 {{ images.length }} 张）
                        <NumberInput
                            id="image-order"
                            v-model="position"
                            :min="1"
                            :max="images.length"
                            required
                            aria-label="图片排列顺序"
                        />
                    </label>
                </div>
            </template>
        </fieldset>
        <p v-if="store.error" role="alert">{{ store.error }}</p>
        <template #footer>
            <div class="actions">
                <button
                    v-if="editing && !replacing"
                    class="text-button replace"
                    :disabled="store.loading || !attachment"
                    @click="replacing = true"
                >
                    更换图片
                </button>
                <button
                    class="text-button"
                    @click="replacing ? (replacing = false) : store.close()"
                >
                    取消
                </button>
                <button
                    class="text-button is-primary"
                    :disabled="
                        store.loading ||
                        (editing && !replacing ? !attachment : !picker?.ready)
                    "
                    @click="submit"
                >
                    {{
                        store.loading
                            ? '保存中…'
                            : replacing
                              ? '确认更换'
                              : editing
                                ? '保存修改'
                                : picker?.count
                                  ? '插入 ' + picker.count + ' 张图片'
                                  : '插入图片'
                    }}
                </button>
            </div>
        </template>
    </ModalDialog>
</template>
<script setup lang="ts">
import { computed, ref, watch, onUnmounted } from 'vue';
import { ImagePlus } from '@lucide/vue';
import ModalDialog from './ModalDialog.vue';
import ImagePicker from './ImagePicker.vue';
import ImageDraftPreview from '@/components/common/ImageDraftPreview.vue';
import NumberInput from '@/components/common/input/NumberInput.vue';
import {
    useImageInsertStore,
    type ImageSource,
} from '@/stores/editor/imageInsertStore';
import { useLogStore } from '@/stores/project/logStore';
import ImageAttachmentView from '@/components/common/ImageAttachmentView.vue';
const store = useImageInsertStore();
const log = useLogStore();
const editing = computed(() => !!store.target?.imageId);
const images = computed(
    () => log.messagesById.get(store.target?.messageId ?? '')?.images ?? [],
);
const attachment = computed(() =>
    images.value.find((item) => item.imageId === store.target?.imageId),
);

const picker = ref<InstanceType<typeof ImagePicker>>();
const replacing = ref(false);
const replacement = ref<ImageSource>();
const name = ref('');
const position = ref(1);
watch(
    () => store.target,
    () => {
        replacing.value = false;
        replacement.value = undefined;
        name.value = attachment.value?.name ?? '';
        position.value = attachment.value
            ? images.value.indexOf(attachment.value) + 1
            : 1;
    },
    { immediate: true },
);
function submit() {
    if (editing.value && !replacing.value) {
        void store.saveEdit({
            name: name.value,
            position: position.value,
            replacement: replacement.value,
        });
        return;
    }
    if (!picker.value?.ready) return;
    if (replacing.value) {
        replacement.value = picker.value.items[0];
        replacing.value = false;
    } else void store.insert([...picker.value.items]);
}
onUnmounted(store.cancel);
</script>
<style scoped>
.image-editor.modal-dialog {
    width: min(520px, calc(100vw - 32px));
    max-height: min(92dvh, 760px);
    padding: 0 8px;
}
fieldset,
label {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    border: 0;
    margin: 0;
    padding: 0;
}
label {
    gap: 4px;
    font-weight: 600;
}
.image-fields {
    display: flex;
    gap: 12px;
    align-items: flex-end;
}
.image-fields label {
    flex: 1;
}
.image-fields label[for='image-order'] {
    flex: 0 1 148px;
}
.image-fields :deep(.number-input) {
    min-height: 36px;
}
.preview {
    height: min(32dvh, 260px);
}
.actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    width: 100%;
    font-size: 13px;
}

.replace {
    margin-right: auto;
}
@media (max-width: 380px) {
    .actions {
        gap: 4px;
    }
    .actions .text-button {
        padding: 6px;
    }
}
.text-button {
    padding: 6px 12px;
    font: inherit;
}
label > input[type='text'],
fieldset :deep(input[type='search']),
fieldset :deep(textarea) {
    line-height: 1.5;
    font-family: inherit;
    font-size: 13px;
    font-weight: 400;
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
    padding: 7px;
    color: var(--text-primary);
    background: var(--bg-workspace);
    border: 1px solid var(--border-color);
    border-radius: 4px;
}
fieldset :deep(:focus-visible) {
    outline: 1px solid var(--active-accent);
    outline-offset: -1px;
}
[role='alert'] {
    color: var(--color-warning);
    margin: 6px 0 0;
}
</style>
