<template>
    <div class="picker" :class="{ compact, expanded: ui.quickOpen }">
        <ComboboxRoot
            ref="combo"
            v-model:open="ui.quickOpen"
            ignore-filter
            loop
            :reset-search-term-on-select="false"
            :reset-search-term-on-blur="false"
        >
            <ComboboxAnchor>
                <button
                    v-if="!ui.quickOpen"
                    type="button"
                    class="quick-open-button"
                    :class="compact ? 'mobile-topbar-button' : 'text-button'"
                    aria-label="快速打开"
                    aria-haspopup="listbox"
                    :aria-expanded="ui.quickOpen"
                    ref="trigger"
                    @click="ui.quickOpen = true"
                >
                    <ScanSearch class="ui-icon" />
                    <template v-if="!compact">
                        <span>搜索场景、模板或面板</span>
                        <kbd>{{ shortcut }}</kbd>
                    </template>
                </button>

                <ComboboxInput
                    v-else
                    ref="input"
                    class="form-control quick-open-input"
                    v-model="query"
                    placeholder="搜索场景、导出模板或面板"
                    aria-label="搜索场景、导出模板或面板"
                    @keydown.capture="handleInputKey"
                />
            </ComboboxAnchor>
            <ComboboxContent
                class="quick-open-results"
                position="popper"
                align="start"
                :side-offset="3"
                :collision-padding="8"
                @escape-key-down="restoreFocus"
            >
                <ComboboxViewport>
                    <ComboboxItem
                        v-for="row in results"
                        :key="row.key"
                        :value="row.key"
                        @select="choose(row)"
                        @vue:mounted="
                            row === results[0] && combo?.highlightFirstItem()
                        "
                        class="select-menu-item result"
                    >
                        <span class="select-option-label">{{ row.title }}</span>
                        <small>{{ row.detail }}</small>
                    </ComboboxItem>
                    <ComboboxEmpty class="empty-result">
                        没有匹配的结果
                    </ComboboxEmpty>
                </ComboboxViewport>
            </ComboboxContent>
        </ComboboxRoot>
    </div>
</template>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useEditorNavigation } from '@/composables/application/useEditorNavigation';
import { useResponsiveMode } from '@/composables/ui/useResponsiveMode';
import { ScanSearch } from '@lucide/vue';
import {
    ComboboxRoot,
    ComboboxAnchor,
    ComboboxInput,
    ComboboxContent,
    ComboboxViewport,
    ComboboxItem,
    ComboboxEmpty,
} from 'reka-ui';
import { useUiStore } from '@/stores/ui/uiStore';
import { useDialogStore } from '@/stores/ui/dialogStore';
import { useLayoutStore } from '@/stores/ui/layoutStore';
import { useMobileUiStore } from '@/stores/ui/mobileUiStore';
import { sameView, useWorkspaceStore } from '@/stores/ui/workspaceStore';
import { useSelectionStore } from '@/stores/editor/selectionStore';
import { useEditorSessionStore } from '@/stores/editor/editorSessionStore';
import { useExportStore } from '@/stores/io/exportStore';
import { useLogStore } from '@/stores/project/logStore';
import { panelSlots } from '@/components/panels/panelSlots';
import type { WorkspaceView } from '@/types/editorLayout';

const query = ref('');
const workspace = useWorkspaceStore(),
    layout = useLayoutStore(),
    dialogs = useDialogStore(),
    mobile = useMobileUiStore();
const navigation = useEditorNavigation(),
    log = useLogStore(),
    formats = useExportStore();
const selection = useSelectionStore(),
    session = useEditorSessionStore();
const { isMobile } = useResponsiveMode();
defineProps<{ compact?: boolean }>();
const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';
const ui = useUiStore();
const input = ref<InstanceType<typeof ComboboxInput>>();
const combo = ref<{ highlightFirstItem: () => void }>();
const trigger = ref<HTMLButtonElement>();
let previousFocus: HTMLElement | null = null;
watch(
    () => ui.quickOpen,
    async (open) => {
        if (!open) return;
        previousFocus =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
        query.value = '';

        await nextTick();
        input.value?.$el.focus();
        combo.value?.highlightFirstItem();
    },
);
function close() {
    ui.quickOpen = false;
}
function restoreFocus(event: KeyboardEvent) {
    if (event.isComposing) {
        event.preventDefault();
        return;
    }
    nextTick(() =>
        (previousFocus?.isConnected && previousFocus !== document.body
            ? previousFocus
            : trigger.value
        )?.focus(),
    );
}
function handleInputKey(event: KeyboardEvent) {
    if (event.isComposing) {
        event.stopImmediatePropagation();
        return;
    }
    if (event.key !== 'Enter' || event.ctrlKey || event.altKey || event.metaKey)
        return;
    // 结果刚更新、组件库尚未设置高亮时，回车仍打开首项。
    const activeId = (event.target as HTMLInputElement).getAttribute(
        'aria-activedescendant',
    );
    if ((!activeId || !document.getElementById(activeId)) && results.value[0]) {
        event.preventDefault();
        event.stopImmediatePropagation();
        void choose(results.value[0]);
    }
}
watch(
    () => dialogs.isBlocking,
    (blocked) => {
        if (blocked) close();
    },
);
onBeforeUnmount(close);
interface Result {
    key: string;
    title: string;
    detail: string;
    opened: boolean;
    aliases?: string;
    open: () => void;
}
const selectedMessage = computed(() => {
    const view = workspace.activePane.view;
    if (view.kind !== 'scene') return;
    const state = selection.getState(view, 'message');
    const id = state.lastSelectedId;
    return id && state.ids.has(id) ? log.messagesById.get(id) : undefined;
});
const rows = computed(() => {
    const list: Result[] = [];
    function viewRow(
        view: WorkspaceView,
        key: string,
        title: string,
        detail: string,
        open: () => void,
    ) {
        const pane = sameView(workspace.activePane.view, view)
            ? workspace.activePane
            : workspace.panes.find((p) => sameView(p.view, view));
        const position =
            pane && workspace.isSplit && !isMobile.value
                ? workspace.panes[0].paneId === pane.paneId
                    ? workspace.direction === 'horizontal'
                        ? '左栏'
                        : '上栏'
                    : workspace.direction === 'horizontal'
                      ? '右栏'
                      : '下栏'
                : '';
        list.push({
            key,
            title,
            detail: [detail, pane && '已打开', position]
                .filter(Boolean)
                .join(' · '),
            opened: !!pane,
            open: pane ? () => navigation.activatePane(pane.paneId) : open,
        });
    }
    viewRow({ kind: 'help' }, 'help', '帮助文档', '视图', navigation.showHelp);
    const emptyPane = workspace.panes.find(
        (pane) => pane.view.kind === 'empty',
    );
    if (emptyPane)
        viewRow({ kind: 'empty' }, 'empty', '工作台', '视图', () =>
            navigation.activatePane(emptyPane.paneId),
        );
    for (const slot of panelSlots) {
        if (
            isMobile.value &&
            slot.name === 'inspector' &&
            !selectedMessage.value
        )
            continue;
        const side = layout.sideOf(slot.name);
        const opened =
            layout.visible(side) && layout.active(side) === slot.name;
        list.push({
            key: slot.name,
            title: slot.title,
            aliases: slot.label,
            detail: opened ? '面板 · 已打开' : '面板',
            opened,
            open: () => {
                if (isMobile.value && slot.name === 'inspector') {
                    const message = selectedMessage.value;
                    if (message) {
                        session.startEditing(
                            {
                                kind: 'message',
                                chunkId: message.chunkId,
                                messageId: message.messageId,
                            },
                            workspace.activePaneId,
                        );
                        mobile.openSheet('message');
                    }
                } else navigation.openPanel(slot.name);
            },
        });
    }
    for (const doc of log.documents)
        for (const chunk of doc.chunks)
            viewRow(
                { kind: 'scene', chunkId: chunk.chunkId },
                'scene-' + chunk.chunkId,
                chunk.chunkName || '未命名场景',
                '场景 · ' + doc.docName,
                () => navigation.showScene(chunk.chunkId),
            );
    for (const fmt of formats.formats)
        viewRow(
            { kind: 'preview', formatId: fmt.formatId },
            'preview-' + fmt.formatId,
            fmt.formatName || '未命名模板',
            '模板预览',
            () => navigation.showPreview(fmt.formatId),
        );
    return list.sort((a, b) => Number(b.opened) - Number(a.opened));
});
const results = computed(() => {
    const term = query.value.trim().toLowerCase();
    return rows.value.filter((r) =>
        [r.title, r.detail, r.aliases].join(' ').toLowerCase().includes(term),
    );
});
watch(results, async () => {
    await nextTick();
    if (ui.quickOpen) combo.value?.highlightFirstItem();
});
async function choose(row: Result) {
    close();
    if (isMobile.value && (mobile.activeOverlay || mobile.bottomPanelOpen))
        mobile.closeOverlay();
    row.open();
    await nextTick();
    if (!isMobile.value) {
        const selector = panelSlots.some((slot) => slot.name === row.key)
            ? `[data-panel-handle="${row.key}"]`
            : `[data-workspace-pane="${workspace.activePaneId}"]`;
        document
            .querySelector<HTMLElement>(selector)
            ?.focus({ preventScroll: true });
    }
}
</script>
<style scoped>
.picker {
    position: relative;
    width: 100%;
    min-width: 0;
    color: var(--text-primary);
    font-family: inherit;
    font-size: 14px;
}
.quick-open-button,
.quick-open-input {
    background-color: var(--bg-workspace);
    box-sizing: border-box;
    width: 100%;
    height: 28px;
    padding: 0 8px;
    font: inherit;
}
.quick-open-button {
    justify-content: flex-start;
    gap: 6px;
    color: var(--text-muted);
}
.quick-open-button span,
.result small {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}
.quick-open-button kbd {
    margin-left: auto;
    font: inherit;
    font-size: 12px;
    white-space: nowrap;
}
.quick-open-input:focus {
    border-color: var(--active-accent);
}
.picker.compact {
    width: 42px;
    flex-shrink: 0;
}
.compact .quick-open-button {
    background-color: transparent;
    height: 42px;
    justify-content: center;
    padding: 0;
    color: var(--icon-color);
}
.picker.compact.expanded {
    width: 100%;
}
.compact .quick-open-input {
    height: 40px;
    font-size: 14px;
}
:global(.quick-open-results) {
    box-sizing: border-box;
    width: var(--reka-combobox-trigger-width);
    max-height: min(
        50dvh,
        420px,
        var(--reka-combobox-content-available-height)
    );
    overflow: auto;
    padding: 4px;
    background: var(--bg-workspace);
    border: 1px solid var(--border-color);
    border-radius: 4px;
    box-shadow: 0 6px 20px var(--box-shadow);
}
.result {
    box-sizing: border-box;
    min-height: 24px;
}
:global(.quick-open-results .select-menu-item[data-highlighted]),
:global(
    .quick-open-results:not(:has([data-highlighted]))
        .select-menu-item:first-of-type
) {
    background-color: var(--selection-bg);
    color: var(--text-primary);
}
.compact .result {
    min-height: 40px;
}
.result small {
    max-width: 50%;
    font-size: 11px;
    color: var(--text-muted);
}
.empty-result {
    padding: 5px 8px;
    font-size: 12px;
    color: var(--text-muted);
}
</style>
