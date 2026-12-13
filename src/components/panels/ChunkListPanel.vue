<template>
    <div
        class="panel chunk-list-panel"
        v-command-scope="{ area: 'panel', panel: 'chunkList' }"
    >
        <PanelHeading panel="chunkList"></PanelHeading>

        <div ref="scrollContainerRef" class="chunk-list-scroll">
            <template
                v-for="(doc, docIndex) in logStore.documents"
                :key="doc.docId"
            >
                <div
                    class="document-drop-zone"
                    :class="{
                        'is-active':
                            documentDropIndex === docIndex &&
                            documentDrag.isDragging.value,
                    }"
                    @dragover="handleDocumentDragOver($event, docIndex)"
                    @drop="handleDocumentDrop($event, docIndex)"
                ></div>
                <div class="document-group">
                    <div
                        class="doc-header"
                        :draggable="renamingDocumentId !== doc.docId"
                        @click="handleToggleExpand(doc)"
                        @dragstart="handleDocumentDragStart($event, doc.docId)"
                        @dragover="
                            handleDocHeaderDragOver(
                                $event,
                                doc.docId,
                                doc.chunks.length,
                            )
                        "
                        @drop="
                            handleChunkDrop(
                                $event,
                                doc.docId,
                                doc.chunks.length,
                            )
                        "
                        @dragend="handleDocumentDragEnd"
                    >
                        <span
                            class="expand-icon"
                            :class="{ 'is-expanded': doc.isExpanded }"
                        >
                            <ChevronRight class="ui-icon" />
                        </span>

                        <input
                            v-if="renamingDocumentId === doc.docId"
                            ref="renameInputRef"
                            v-model="renameDraft"
                            class="rename-input doc-name"
                            type="text"
                            @click.stop
                            @dblclick.stop
                            v-click-outside="
                                () => submitDocumentName(doc.docId)
                            "
                            @keydown.enter.exact.prevent="
                                submitDocumentName(doc.docId)
                            "
                            @keydown.esc.prevent="cancelRename"
                        />
                        <span
                            v-else
                            class="doc-name"
                            title="点击重命名文档"
                            @click.stop="
                                startDocumentRename(doc.docId, doc.docName)
                            "
                        >
                            {{ doc.docName }}
                        </span>

                        <div class="doc-actions">
                            <button
                                class="action-button"
                                title="在下方新建文档"
                                aria-label="在下方新建文档"
                                @click.stop="handleCreateDocument(docIndex + 1)"
                            >
                                <Plus class="ui-icon" />
                            </button>
                            <button
                                class="action-button action-button-warning icon-interactive is-warning"
                                title="移除文档"
                                @click.stop="handleRemoveDoc(doc.docId)"
                            >
                                <Trash2 class="ui-icon" />
                            </button>
                        </div>
                        <span class="doc-count">{{ doc.chunks.length }}</span>
                    </div>

                    <div
                        v-if="doc.isExpanded"
                        class="chunk-items-container"
                        :class="{
                            'is-drop-at-start':
                                dropIndicator.docId === doc.docId &&
                                dropIndicator.index === 0 &&
                                chunkDrag.isDragging.value,
                        }"
                        @dragover.self="
                            handleChunkDragOver($event, doc.docId, 0)
                        "
                        @drop.self="handleChunkDrop($event, doc.docId, 0)"
                    >
                        <div
                            v-for="(chunk, chunkIndex) in doc.chunks"
                            :key="chunk.chunkId"
                            class="chunk-slot"
                            :class="{
                                'is-drop-target':
                                    dropIndicator.docId === doc.docId &&
                                    dropIndicator.index === chunkIndex + 1 &&
                                    chunkDrag.isDragging.value,
                            }"
                        >
                            <div
                                class="chunk-item"
                                :class="{
                                    // 对自身的焦点判断
                                    'is-active':
                                        navigation.isCommandTarget('chunkList'),
                                    // 对view的焦点判断
                                    'is-active-chunk':
                                        editorWorkspace.activePane.view.kind ===
                                            'scene' &&
                                        editorWorkspace.activePane.view
                                            .chunkId === chunk.chunkId,
                                    // 选中判断
                                    'is-selected':
                                        activeContext.selectedChunkIds.value.has(
                                            chunk.chunkId,
                                        ),
                                }"
                                :draggable="
                                    editorSessionStore.activeTarget?.kind !==
                                        'chunkName' ||
                                    editorSessionStore.activeTarget.chunkId !==
                                        chunk.chunkId
                                "
                                @click="
                                    handleChunkSelect(chunk.chunkId, $event)
                                "
                                @dragstart="
                                    handleChunkDragStart($event, chunk.chunkId)
                                "
                                @dragover="
                                    handleChunkDragOver(
                                        $event,
                                        doc.docId,
                                        chunkIndex + 1,
                                    )
                                "
                                @drop="
                                    handleChunkDrop(
                                        $event,
                                        doc.docId,
                                        chunkIndex + 1,
                                    )
                                "
                                @dragend="handleChunkDragEnd"
                            >
                                <EditableName
                                    class="chunk-name"
                                    :chunk="chunk"
                                    :edit-on-mount="
                                        newChunkId === chunk.chunkId
                                    "
                                    @started="newChunkId = null"
                                />

                                <div class="chunk-actions">
                                    <button
                                        v-if="
                                            chunkIndex < doc.chunks.length - 1
                                        "
                                        class="action-button"
                                        title="向下合并"
                                        @click.stop="
                                            handleMerge(
                                                chunk.chunkId,
                                                doc.chunks[chunkIndex + 1]
                                                    .chunkId,
                                            )
                                        "
                                    >
                                        <ChevronsDown class="ui-icon" />
                                    </button>
                                    <button
                                        class="action-button"
                                        title="在下方新建场景"
                                        @click.stop="
                                            handleCreateChunk(
                                                doc.docId,
                                                chunkIndex + 1,
                                            )
                                        "
                                    >
                                        <Plus class="ui-icon" />
                                    </button>

                                    <button
                                        class="action-button action-button-warning"
                                        title="删除分块"
                                        @click.stop="
                                            handleDelete(chunk.chunkId)
                                        "
                                    >
                                        <Trash2 class="ui-icon" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </template>
            <div
                class="document-drop-zone"
                :class="{
                    'is-active':
                        documentDropIndex === logStore.documents.length &&
                        documentDrag.isDragging.value,
                }"
                @dragover="
                    handleDocumentDragOver($event, logStore.documents.length)
                "
                @drop="handleDocumentDrop($event, logStore.documents.length)"
            ></div>

            <div
                v-if="logStore.documents.length === 0"
                class="panel-empty-hint"
            >
                暂无数据，点击
                <Upload class="ui-icon" />
                或拖入文件进行导入
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import PanelHeading from '@/components/panels/PanelHeading.vue';
import EditableName from '@/components/common/input/EditableText.vue';
import { useWorkspaceStore } from '@/stores/ui/workspaceStore';

import { vCommandScope } from '@/directives/commandScope';
import { ChevronRight, ChevronsDown, Plus, Trash2, Upload } from '@lucide/vue';
import { nextTick, reactive, ref } from 'vue';
import {
    useChunkDragDrop,
    useDocumentDragDrop,
} from '@/composables/interaction/useDragDrop';
import { useLogCommands } from '@/stores/project/logCommands';
import { useLogStore } from '@/stores/project/logStore';
import { useEditorNavigation } from '@/composables/application/useEditorNavigation';
import { useEditorSessionStore } from '@/stores/editor/editorSessionStore';
import type { LogDocument } from '@/types/log';
import { useSelectionContext } from '@/composables/application/useSelectionContext';
import { vClickOutside } from '@/directives/clickOutside';

const logStore = useLogStore();
const navigation = useEditorNavigation();
const editorWorkspace = useWorkspaceStore();
const logCommands = useLogCommands();
const editorSessionStore = useEditorSessionStore();
const chunkDrag = useChunkDragDrop();
const documentDrag = useDocumentDragDrop();
const activeContext = useSelectionContext({ kind: 'chunkList' });

const renamingDocumentId = ref<string | null>(null);
const renameDraft = ref('');
const renameInputRef = ref<HTMLInputElement[]>([]);
const newChunkId = ref<string | null>(null);
const scrollContainerRef = ref<HTMLElement | null>(null);
const documentDropIndex = ref<number | null>(null);

const dropIndicator = reactive<{ docId: string; index: number | null }>({
    docId: '',
    index: null,
});

function handleToggleExpand(doc: LogDocument) {
    logCommands.setDocumentExpanded(doc.docId, !doc.isExpanded);
}

function handleRemoveDoc(docId: string) {
    if (confirm('确定要删除这个文档及其所有消息吗？这不会删除原始文件。')) {
        logCommands.deleteDocument(docId);
    }
}

function handleCreateDocument(index: number) {
    const docId = logCommands.createDocument(undefined, index);
    startDocumentRename(docId, '未命名文档');
}

function handleCreateChunk(docId: string, insertIndex: number) {
    newChunkId.value = logCommands.createChunk(
        docId,
        '未命名场景',
        insertIndex,
    );
}

function cancelRename() {
    renamingDocumentId.value = null;
}

function startDocumentRename(id: string, name: string) {
    renamingDocumentId.value = id;
    renameDraft.value = name;
    nextTick(() => {
        renameInputRef.value[0]?.focus();
        renameInputRef.value[0]?.select();
    });
}

function submitDocumentName(id: string) {
    if (renamingDocumentId.value !== id) return;
    const name = renameDraft.value.trim();
    if (name) logCommands.renameDocument(id, name);
    cancelRename();
}

function handleMerge(currentChunkId: string, nextChunkId: string) {
    withScrollAnchor(() => {
        logCommands.mergeChunks([currentChunkId, nextChunkId]);
    });
}

function handleChunkSelect(chunkId: string, event: MouseEvent) {
    activeContext.handleChunkClickSelection(event, chunkId);

    if (!event.ctrlKey && !event.metaKey && !event.shiftKey) {
        navigation.showScene(chunkId);
        navigation.activatePanel('chunkList');
    }
}

function handleDelete(chunkId: string) {
    const { selectedChunkIds, clearSelection } = activeContext;

    const targets = selectedChunkIds.value.has(chunkId)
        ? Array.from(selectedChunkIds.value)
        : [chunkId];

    const isMultiple = targets.length > 1;
    if (
        confirm(
            isMultiple
                ? `确定要删除选中的 ${targets.length} 个场景及其所有消息吗？`
                : '确定要删除这个场景，及其所有消息吗？',
        )
    ) {
        targets.forEach((id) => {
            logCommands.deleteChunk(id);
        });
        navigation.pruneScenes((id) => Boolean(logStore.findChunkById(id)));

        if (selectedChunkIds.value.has(chunkId)) {
            clearSelection();
        }
    }
}

function setDropIndicator(docId: string, index: number) {
    dropIndicator.docId = docId;
    dropIndicator.index = index;
}

function clearDropIndicator() {
    dropIndicator.docId = '';
    dropIndicator.index = null;
}

function handleChunkDragStart(event: DragEvent, chunkId: string) {
    event.stopPropagation();
    clearDropIndicator();
    chunkDrag.onDragStart(event, chunkId);
}

function handleChunkDragOver(event: DragEvent, docId: string, index: number) {
    setDropIndicator(docId, index);
    chunkDrag.onDragOver(event);
}

function handleDocHeaderDragOver(
    event: DragEvent,
    docId: string,
    index: number,
) {
    if (documentDrag.isDragging.value) return;
    setDropIndicator(docId, index);
    chunkDrag.onDragOver(event);
}

function handleChunkDrop(event: DragEvent, docId: string, index: number) {
    if (documentDrag.isDragging.value) return;
    clearDropIndicator();
    chunkDrag.onDrop(event, docId, index);
}

function handleChunkDragEnd() {
    clearDropIndicator();
    chunkDrag.onDragEnd();
}

function handleDocumentDragStart(event: DragEvent, docId: string) {
    clearDropIndicator();
    documentDrag.onDragStart(event, docId);
}

function handleDocumentDragOver(event: DragEvent, index: number) {
    if (!documentDrag.isDragging.value) return;
    documentDropIndex.value = index;
    documentDrag.onDragOver(event);
}

function handleDocumentDrop(event: DragEvent, index: number) {
    if (!documentDrag.isDragging.value) return;
    documentDropIndex.value = null;
    documentDrag.onDrop(event, index);
}

function handleDocumentDragEnd() {
    documentDropIndex.value = null;
    documentDrag.onDragEnd();
}

function captureScrollAnchor() {
    const container = scrollContainerRef.value;
    if (!container) return null;

    return {
        scrollTop: container.scrollTop,
        scrollHeight: container.scrollHeight,
    };
}

async function restoreScrollAnchor(
    anchor: { scrollTop: number; scrollHeight: number } | null,
) {
    if (!anchor) return;

    await nextTick();

    const container = scrollContainerRef.value;
    if (!container) return;

    const heightDelta = container.scrollHeight - anchor.scrollHeight;
    container.scrollTop = Math.max(0, anchor.scrollTop + heightDelta);
}

function withScrollAnchor(action: () => void) {
    const anchor = captureScrollAnchor();
    action();
    void restoreScrollAnchor(anchor);
}
</script>

<style scoped>
.panel-header {
    border-bottom: 1px solid var(--border-color);
}

.header-title {
    min-width: 0;
    display: flex;
    align-items: center;
    flex: 1;
}

.header-title h3 {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.header-action-button {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
    padding: 4px;
    color: var(--icon-color);
    background: none;
    border: none;
    border-radius: 4px;
    cursor: pointer;
}

.header-action-button:hover {
    background: var(--hover-bg);
}

.header-action-button :deep(.ui-icon) {
    width: 16px;
    height: 16px;
}

.chunk-list-scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
}

.document-drop-zone {
    height: 4px;
    width: 100%;
    position: absolute;
}

.document-drop-zone.is-active::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 1px;
    border-top: 2px solid var(--active-accent);
}

.doc-header {
    display: flex;
    align-items: center;
    min-height: 22px;
    box-sizing: content-box;
    padding: 8px 12px;
    cursor: grab;
    user-select: none;
    font-weight: 600;
    border-bottom: none;
}

.doc-header:active {
    cursor: grabbing;
}

.doc-header:hover {
    background-color: var(--hover-bg);
}

.doc-name {
    flex: 1;
    font-size: 13px;
    min-width: 0;
    margin-right: clamp(4px, 6%, 24px);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.doc-count {
    flex: none;
    min-width: 2ch;
    text-align: right;
    font-variant-numeric: tabular-nums;
    font-size: 11px;
    color: var(--text-muted);
    margin-left: 4px;
    font-weight: normal;
}

.document-group {
    border-top: 1px solid var(--border-color);
}

.chunk-items-container {
    position: relative;
}

.chunk-items-container::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: -2px;
    height: 4px;
    pointer-events: auto;
    z-index: 1;
}

.chunk-items-container.is-drop-at-start::before {
    border-top: 2px solid var(--active-accent);
}

.chunk-item {
    font-size: 13px;
    display: flex;
    align-items: center;
    padding-top: 6px;
    padding-bottom: 6px;
    padding-left: 26px;
    padding-right: 12px;
    cursor: pointer;
    user-select: none;
}

.chunk-slot {
    position: relative;
}

.chunk-item:hover {
    background: var(--hover-bg);
}

.chunk-item.is-active.is-selected {
    background-color: var(--selection-bg);
    color: var(--active-accent);
}

.chunk-item.is-selected:not(.is-active) {
    background-color: var(--inactive-selection-bg);
}

.chunk-item.is-active-chunk {
    outline: 1px solid var(--active-accent);
    outline-offset: -1px;
}

.chunk-name {
    min-width: 0;
    margin-right: clamp(4px, 6%, 24px);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    padding-left: 4px;
}

.rename-input {
    padding: 4px;
    background: var(--bg-workspace);
    border: 1px solid var(--active-accent);
    border-radius: 4px;
    color: var(--text-primary);
    font-size: 13px;
    font-weight: 600;
    outline: none;
}

.chunk-slot.is-drop-target::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: -1px;
    border-top: 2px solid var(--active-accent);
    pointer-events: none;
    z-index: 1;
}

.chunk-actions,
.doc-actions {
    display: none;
    align-items: center;
    gap: 4px;
}

.chunk-actions {
    margin-left: auto;
    flex-shrink: 0;
}

.chunk-item:hover .chunk-actions,
.doc-header:hover .doc-actions,
.doc-header:focus-within .doc-actions {
    display: flex;
}

.action-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: none;
    border: none;
    padding: 0px 2px;
    cursor: pointer;
    color: var(--icon-color);
    opacity: 0.7;
}

.action-button:hover {
    background-color: none;
    opacity: 1;
}

.action-button :deep(.ui-icon) {
    width: 14px;
    height: 14px;
}

.action-button-warning:hover,
.action-button-warning:focus-visible {
    color: var(--color-warning);
}
@media (hover: none) {
    .doc-actions {
        display: flex;
    }
}
</style>
