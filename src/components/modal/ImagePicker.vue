<template>
    <TabsRoot v-model="tab" class="picker">
        <TabsList class="tabs" aria-label="图片来源">
            <TabsTrigger value="local">本地图片</TabsTrigger>
            <TabsTrigger value="links">图片链接</TabsTrigger>
            <TabsTrigger value="library">已有图片</TabsTrigger>
        </TabsList>
        <TabsContent value="local">
            <input
                hidden
                ref="fileInput"
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                :multiple="!single"
                @change="choose"
            />
            <button
                class="drop"
                :class="{ dragging }"
                @click="fileInput?.click()"
                @dragover.prevent="dragging = true"
                @dragleave="dragging = false"
                @drop.stop.prevent="addFiles($event.dataTransfer?.files)"
            >
                <Upload class="ui-icon" />
                <strong>点击选择、拖入或粘贴图片</strong>
                <span>PNG、JPG、GIF、WebP{{ single ? '' : ' · 可多选' }}</span>
            </button>
            <p v-if="fileError" role="alert">{{ fileError }}</p>
        </TabsContent>
        <TabsContent value="links">
            <textarea
                v-model="links"
                rows="1"
                @keydown.enter.stop
                spellcheck="false"
                aria-label="图片链接"
                :placeholder="
                    single ? '粘贴图片链接' : '粘贴图片链接，按回车输入下一条'
                "
            />
            <p v-if="parsed.error" role="alert">{{ parsed.error }}</p>
            <p v-else>
                {{
                    single ? '仅可更换一张图片' : '每行一个链接，支持批量粘贴'
                }}。无法预览的链接也可以使用。
            </p>
        </TabsContent>
        <TabsContent value="library">
            <input
                v-model="query"
                type="search"
                placeholder="搜索图片名称"
                aria-label="搜索图片名称"
            />
            <div v-if="gallery.length" class="cards gallery">
                <ImageCard
                    v-for="item in gallery"
                    :key="item.resourceId"
                    mode="library"
                    :source="{ attachment: item.attachment }"
                    :name="item.attachment.name"
                    :selected="selected.has(item.resourceId)"
                    :title="item.names.join('、')"
                    @toggle="toggle(item.attachment)"
                />
            </div>
            <p v-else>
                {{
                    resources.resources.length
                        ? '没有找到匹配的图片'
                        : '当前工程还没有图片'
                }}
            </p>
        </TabsContent>
        <p v-if="parsed.error && tab !== 'links'" role="alert">
            请在“图片链接”中修正或移除无效链接。
        </p>
    </TabsRoot>
    <template v-if="items.length">
        <div class="heading">
            <strong aria-live="polite">
                {{ single ? '已选择' : '待插入（' + items.length + '）' }}
            </strong>
            <button v-if="!single" class="icon-interactive" @click="clear">
                清空
            </button>
        </div>
        <div class="cards">
            <ImageCard
                v-for="(item, index) in items"
                :key="item.id"
                :source="item"
                v-model:name="item.name"
                :editable="!single"
                :index="index"
                :count="items.length"
                @move="move(index, $event)"
                @remove="remove(item)"
            />
        </div>
    </template>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useEventListener } from '@vueuse/core';
import { TabsRoot, TabsList, TabsTrigger, TabsContent } from 'reka-ui';
import { Upload } from '@lucide/vue';
import ImageCard from '@/components/common/ImageCard.vue';
import { useResourcePanelStore } from '@/stores/editor/resourcePanelStore';
import {
    useImageInsertStore,
    type ImageDraft,
} from '@/stores/editor/imageInsertStore';
import { useDialogStore } from '@/stores/ui/dialogStore';
import type { ImageAttachment } from '@/types/resource';
import { normalizeImageUrl } from '@/utils/imageUrl';
const props = defineProps<{ single: boolean }>();
const resources = useResourcePanelStore();
const store = useImageInsertStore();
const dialogs = useDialogStore();
const tab = ref('local');
const query = ref('');
const gallery = computed(() => {
    const search = query.value.trim().toLowerCase();
    return resources.resources.filter((item) =>
        item.names.some((name) => name.toLowerCase().includes(search)),
    );
});
type Entry = ImageDraft & { id: number };
let nextId = 0;
const items = ref<Entry[]>([]);
const selected = computed(
    () =>
        new Set(
            items.value.flatMap((item) =>
                'attachment' in item ? [item.attachment.resourceId] : [],
            ),
        ),
);
const fileInput = ref<HTMLInputElement>();
const fileError = ref('');
const dragging = ref(false);
function choose() {
    addFiles(fileInput.value?.files);
    if (fileInput.value) fileInput.value.value = '';
}
function addFiles(files?: FileList | null) {
    dragging.value = false;
    if (store.loading || !files?.length) return;
    const accepted = Array.from(files).filter((file) =>
        /^image\/(png|jpeg|webp|gif)$/.test(file.type),
    );
    fileError.value =
        accepted.length === files.length
            ? ''
            : '仅支持 PNG、JPG、GIF 和 WebP 图片。';
    if (!accepted.length) return;
    if (props.single && accepted.length > 1) {
        fileError.value = '请选择一张图片。';
        return;
    }
    if (props.single) clear();
    for (const file of accepted)
        items.value.push({ id: nextId++, file, name: file.name });
}
useEventListener('paste', (event: ClipboardEvent) => {
    if (
        dialogs.top !== 'imageInsert' ||
        tab.value !== 'local' ||
        !event.clipboardData?.files.length
    )
        return;
    event.preventDefault();
    addFiles(event.clipboardData.files);
});
function toggle(attachment: ImageAttachment) {
    const current = items.value.find(
        (item) =>
            'attachment' in item &&
            item.attachment.resourceId === attachment.resourceId,
    );
    if (current) return remove(current);
    if (props.single) clear();
    items.value.push({ id: nextId++, attachment, name: attachment.name });
}
const links = ref('');
function parseLine(line: string) {
    try {
        return normalizeImageUrl(line);
    } catch {
        return '';
    }
}
const parsed = computed(() => {
    const urls = new Set<string>();
    const invalid: number[] = [];
    links.value.split('\n').forEach((line, index) => {
        if (!line.trim()) return;
        const url = parseLine(line);
        if (url) urls.add(url);
        else invalid.push(index + 1);
    });
    const error = invalid.length
        ? '第 ' + invalid.join('、') + ' 行请输入有效的 HTTP 或 HTTPS 链接。'
        : props.single && urls.size > 1
          ? '请只输入一个链接。'
          : '';
    return { urls, error };
});
watch(links, () => {
    const { urls, error } = parsed.value;
    if (props.single && links.value.trim()) items.value = [];
    items.value = items.value.filter(
        (item) => !('url' in item) || urls.has(item.url),
    );
    if (props.single && error) return;
    const existing = new Set(
        items.value.flatMap((item) => ('url' in item ? [item.url] : [])),
    );
    for (const url of urls)
        if (!existing.has(url))
            items.value.push({ id: nextId++, url, name: '图片' });
});
function remove(item: Entry) {
    items.value = items.value.filter((entry) => entry.id !== item.id);
    if ('url' in item)
        links.value = links.value
            .split('\n')
            .filter((line) => parseLine(line) !== item.url)
            .join('\n');
}
function clear() {
    items.value = [];
    links.value = '';
    fileError.value = '';
}
function move(index: number, delta: number) {
    const [item] = items.value.splice(index, 1);
    items.value.splice(index + delta, 0, item!);
}
const count = computed(() => items.value.length);
const ready = computed(() => count.value > 0 && !parsed.value.error);
defineExpose({ items, count, ready });
</script>
<style scoped>
.tabs,
.heading {
    display: flex;
    align-items: center;
}
.tabs {
    border-bottom: 1px solid var(--border-color);
    margin-bottom: 12px;
}
button {
    background: transparent;
    border: 0;
    color: var(--text-primary);
    font: inherit;
    cursor: pointer;
    padding: 0;
}
button:disabled {
    cursor: default;
}
.tabs button {
    flex: 1;
    padding: 7px 0;
    color: var(--text-muted);
    border-bottom: 2px solid transparent;
}
.tabs button[data-state='active'] {
    color: var(--active-accent);
    border-color: currentColor;
    font-weight: 600;
}
button:hover:not(:disabled),
.drop.dragging {
    background: var(--hover-bg);
}
.drop {
    display: flex;
    width: 100%;
    min-height: 132px;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 6px;
    border: 1px dashed var(--border-color);
    border-radius: 4px;
}
.drop > * {
    pointer-events: none;
}
.drop svg {
    color: var(--active-accent);
    width: 22px;
    height: 22px;
}
.drop span,
p {
    color: var(--text-muted);
    font-size: 12px;
}
p {
    margin: 6px 0;
}
p[role='alert'] {
    color: var(--color-warning);
}
textarea {
    display: block;
    field-sizing: content;
    min-height: calc(1lh + 16px);
    max-height: min(28dvh, 220px);
    overflow-y: auto;
    resize: none;
}
.cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(86px, 1fr));
    align-items: start;
    gap: 8px;
    max-height: 32dvh;
    overflow: auto;
    scrollbar-gutter: stable;
}
.gallery {
    margin-top: 8px;
}
.heading {
    justify-content: space-between;
    border-top: 1px solid var(--border-color);
    padding-top: 8px;
}
.icon-interactive {
    padding: 5px;
}
</style>
