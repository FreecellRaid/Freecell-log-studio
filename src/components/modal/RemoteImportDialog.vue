<template>
    <ModalDialog
        title="从链接导入"
        title-id="remote-import-title"
        @close="store.close()"
    >
        <template #icon><Link class="ui-icon" /></template>
        <form @submit.prevent="store.importLink()" class="dialog-content">
            <label for="remote-import-link">机器人日志链接或日志下载地址</label>
            <input
                id="remote-import-link"
                v-model="store.input"
                type="text"
                placeholder="粘贴日志链接"
                :disabled="store.loading"
                data-autofocus
            />
            <div class="status">
                <p v-if="store.loading" class="import-loading" role="status">
                    <LoaderCircle
                        class="ui-icon loading-icon"
                        aria-hidden="true"
                    />
                    {{ loadingLabel }}
                </p>
                <p v-if="store.error" class="remote-import-error" role="alert">
                    {{ store.error }}
                </p>
                <p v-if="store.message" role="status">{{ store.message }}</p>
            </div>
            <div class="remote-import-actions">
                <template v-if="store.fallbackUrl">
                    <a
                        class="text-button"
                        :href="store.fallbackUrl"
                        target="_blank"
                        rel="noreferrer"
                    >
                        下载原文
                    </a>
                    <input
                        ref="localFile"
                        type="file"
                        hidden
                        @change="selectFile"
                    />
                    <button
                        class="text-button"
                        type="button"
                        @click="localFile?.click()"
                    >
                        选择已下载文件
                    </button>
                </template>
                <button
                    v-if="store.canDownloadOriginal"
                    class="text-button"
                    type="button"
                    @click="store.downloadOriginal()"
                >
                    下载原始文件
                </button>
                <button
                    class="text-button is-primary"
                    type="submit"
                    :disabled="store.loading || !store.input.trim()"
                >
                    {{ store.error ? '重试' : '导入' }}
                </button>
            </div>
        </form>
    </ModalDialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { Link, LoaderCircle } from '@lucide/vue';
import ModalDialog from '@/components/modal/ModalDialog.vue';
import { useRemoteImportStore } from '@/stores/io/remoteImportStore';
const store = useRemoteImportStore();

const localFile = ref<HTMLInputElement>();
function selectFile() {
    const file = localFile.value?.files?.[0];
    if (file) void store.importLink(store.input, file);
}

function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

const loadingLabel = computed(() => {
    if (store.parsing) return '正在解析日志…';
    const progress = store.progress;
    if (!progress || progress.stage === 'metadata') return '正在读取日志信息…';
    const loaded = formatSize(progress.loaded);
    return progress.total === undefined
        ? `已下载 ${loaded}`
        : `${loaded} / ${formatSize(progress.total)}`;
});
</script>

<style scoped>
label {
    display: block;
    margin-bottom: 8px;
    font-size: 14px;
}

input {
    width: 100%;
    box-sizing: border-box;
    background-color: var(--bg-sidebar);
    border: 1px solid var(--border-color);
    color: var(--text-primary);
    padding: 8px;
    border-radius: 4px;
    font-size: 14px;
    outline: none;
}

input::placeholder {
    color: var(--text-muted);
}

input:focus-visible {
    outline: 1px solid var(--active-accent);
    outline-offset: -1px;
}

p {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-size: 13px;
    color: var(--text-muted);
}

.import-loading {
    display: flex;
    align-items: center;
    gap: 6px;
}
.loading-icon {
    animation: import-spin 1s linear infinite;
}
@keyframes import-spin {
    to {
        transform: rotate(360deg);
    }
}
@media (prefers-reduced-motion: reduce) {
    .loading-icon {
        animation: none;
    }
}

.status {
    min-height: 16px;
}

.remote-import-error {
    color: var(--color-warning);
}

.remote-import-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 10px;
}
.remote-import-actions .text-button {
    font-size: 13px;
    line-height: normal;
    padding: 6px 12px;
}

.dialog-content {
    padding: 8px;
}
</style>
