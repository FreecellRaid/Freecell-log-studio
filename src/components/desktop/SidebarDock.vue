<template>
    <div
        class="sidebar-container"
        @dragover.capture="dragOver"
        @drop.capture="drop"
        @dragleave="leave"
        :class="{
            'is-collapsed': !open,
            'drop-target': editorLayout.dragging && hovered,
        }"
    >
        <div v-if="side === 'right' && !open" class="empty-drop-area">
            拖入面板
        </div>
        <nav v-if="side === 'left'" class="activity-bar">
            <div class="nav-top">
                <button
                    v-for="(item, index) in slots"
                    :key="item.name"
                    :data-panel-index="index"
                    :data-panel-handle="item.name"
                    draggable="true"
                    @dragstart="startDrag($event, item.name)"
                    @dragend="editorLayout.dragging = null"
                    :data-insert="indicator(index)"
                    type="button"
                    class="nav-item"
                    :class="{ active: open && panel === item.name }"
                    :aria-expanded="open && panel === item.name"
                    :title="item.title"
                    :aria-label="item.title"
                    @click="handleNavClick(item.name)"
                >
                    <component :is="item.icon" class="ui-icon" />
                </button>
            </div>
            <div class="nav-bottom">
                <ThemeToggleButton />
                <div
                    class="nav-item"
                    :class="{ active: showSettings }"
                    title="偏好设置"
                    @click.stop="showSettings = !showSettings"
                >
                    <Settings class="ui-icon" />
                </div>
                <div v-if="showSettings" class="settings-popover" @click.stop>
                    <SettingsPopover />
                </div>
            </div>
        </nav>

        <div v-show="open" class="side-panel" :style="{ width: width + 'px' }">
            <header
                v-show="panel"
                v-command-scope="{ area: 'panel', panel: panel ?? 'inspector' }"
                class="panel-header right-panel-header"
            >
                <EditableText
                    v-if="renaming && panel === 'chunkList'"
                    edit-on-mount
                    @finished="renaming = false"
                />
                <div v-else-if="side === 'left'" class="header-title">
                    <h3>
                        {{ slots.find((item) => item.name === panel)?.title }}
                    </h3>
                </div>
                <nav
                    v-else
                    class="header-title panel-titles"
                    aria-label="右侧面板"
                >
                    <button
                        v-for="(item, index) in slots"
                        :key="item.name"
                        :data-panel-index="index"
                        :data-panel-handle="item.name"
                        draggable="true"
                        @dragstart="startDrag($event, item.name)"
                        @dragend="editorLayout.dragging = null"
                        :data-insert="indicator(index)"
                        type="button"
                        class="panel-title"
                        :title="item.title"
                        :aria-pressed="panel === item.name"
                        @click="handleNavClick(item.name)"
                    >
                        {{ item.label }}
                    </button>
                    <span
                        v-if="panel === 'inspector' && messageCount"
                        class="count"
                    >
                        {{ messageCount }}
                    </span>
                </nav>
                <div class="dock-actions" :id="'dock-actions-' + side" />
                <button
                    v-if="panel === 'chunkList' && !renaming"
                    type="button"
                    class="panel-header-action-button icon-interactive"
                    title="编辑项目名"
                    aria-label="编辑项目名"
                    @click="renaming = true"
                >
                    <Pencil class="ui-icon" />
                </button>
                <button
                    class="panel-header-action-button icon-interactive"
                    type="button"
                    title="关闭"
                    v-if="side === 'right'"
                    aria-label="关闭右侧栏"
                    @click="editorLayout.closeSide(side)"
                >
                    <X class="ui-icon" />
                </button>
            </header>
            <div :id="'dock-content-' + side" class="panel-slot" />
        </div>

        <div
            v-if="open"
            class="resize-handle resize-handle-x resize-handle-overlay"
            :class="
                side === 'left'
                    ? 'resize-handle-right-edge'
                    : 'resize-handle-left-edge'
            "
            @mousedown="startResize"
        ></div>
    </div>
</template>

<script setup lang="ts">
import { useLayoutStore } from '@/stores/ui/layoutStore';

import EditableText from '@/components/common/input/EditableText.vue';
import { vCommandScope } from '@/directives/commandScope';
import { Settings, X, Pencil } from '@lucide/vue';
import { panelSlots } from '@/components/panels/panelSlots';
import type { DockPanel } from '@/types/editorLayout';
import {
    computed,
    nextTick,
    watch,
    defineAsyncComponent,
    ref,
    onMounted,
    onUnmounted,
} from 'vue';
import { usePanelResize } from '@/composables/ui/usePanelResize';
import { useSelectionStore } from '@/stores/editor/selectionStore';
import { useUiStore } from '@/stores/ui/uiStore';
import { useEditorNavigation } from '@/composables/application/useEditorNavigation';
import ThemeToggleButton from '@/components/common/button/ThemeToggleButton.vue';

const SettingsPopover = defineAsyncComponent(
    () => import('@/components/popovers/SettingsPopover.vue'),
);

const uiStore = useUiStore();
const navigation = useEditorNavigation();
const editorLayout = useLayoutStore();
const props = defineProps<{ side: 'left' | 'right' }>();
const slots = computed(() =>
    editorLayout.placement[props.side].map(
        (id) => panelSlots.find((slot) => slot.name === id)!,
    ),
);
const selection = useSelectionStore();
const messageCount = computed(
    () => selection.getSelectedIds(selection.inspectorScope, 'message').size,
);
const panel = computed(() =>
    props.side === 'left' ? editorLayout.activePanel : editorLayout.rightPanel,
);
const open = computed(() =>
    props.side === 'left'
        ? editorLayout.sidebarOpen
        : editorLayout.inspectorOpen,
);
const width = computed(() =>
    props.side === 'left' ? uiStore.leftPanelWidth : uiStore.rightPanelWidth,
);
const renaming = ref(false);
watch([panel, open], () => {
    renaming.value = false;
});
const showSettings = ref(false);
const closeSettings = () => {
    showSettings.value = false;
};
const { startResize } = usePanelResize({
    edge: props.side === 'left' ? 'right' : 'left',
    getWidth: () => width.value,
    setWidth: (width) => {
        if (props.side === 'left') uiStore.leftPanelWidth = width;
        else uiStore.rightPanelWidth = width;
    },
});

onMounted(() => {
    window.addEventListener('click', closeSettings);
});
onUnmounted(() => {
    window.removeEventListener('click', closeSettings);
});
function handleNavClick(name: DockPanel) {
    if (props.side === 'left' && open.value && panel.value === name)
        navigation.closePanel();
    else navigation.openPanel(name);
}

const hovered = ref(false);
const insertion = ref<number | null>(null);
watch(
    () => editorLayout.dragging,
    () => {
        hovered.value = false;
        insertion.value = null;
    },
);
function startDrag(event: DragEvent, name: DockPanel) {
    if (!event.dataTransfer) return;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('application/x-freecell-panel', name);
    editorLayout.dragging = name;
}
function insertionAt(event: DragEvent) {
    if (!(event.target instanceof Element)) return null;
    const strip = event.target.closest('.nav-top, .panel-titles');
    if (!strip) return null;
    const handles = Array.from(
        strip.querySelectorAll<HTMLElement>('[data-panel-index]'),
    );
    const index = handles.findIndex((handle) => {
        const rect = handle.getBoundingClientRect();
        if (props.side === 'left')
            return event.clientY < rect.top + rect.height / 2;
        return (
            event.clientY < rect.top ||
            (event.clientY <= rect.bottom &&
                event.clientX < rect.left + rect.width / 2)
        );
    });
    return index < 0 ? handles.length : index;
}
function dragOver(event: DragEvent) {
    if (!editorLayout.dragging) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    hovered.value = true;
    insertion.value = insertionAt(event);
}
function leave(event: DragEvent) {
    if (
        event.relatedTarget instanceof Node &&
        (event.currentTarget as HTMLElement).contains(event.relatedTarget)
    )
        return;
    hovered.value = false;
}
function indicator(index: number) {
    if (!editorLayout.dragging || !hovered.value || insertion.value === null)
        return;
    if (insertion.value === index) return 'before';
    if (index === slots.value.length - 1 && insertion.value === index + 1)
        return 'after';
    return undefined;
}
async function drop(event: DragEvent) {
    const name = editorLayout.dragging;
    if (!name) return;
    event.preventDefault();
    event.stopPropagation();
    editorLayout.movePanel(
        name,
        props.side,
        insertionAt(event) ?? slots.value.length,
    );
    editorLayout.dragging = null;
    await nextTick();
    document
        .querySelector<HTMLElement>(`[data-panel-handle="${name}"]`)
        ?.focus();
    navigation.activatePanel(name);
}
</script>

<style scoped>
.sidebar-container {
    display: flex;
    height: 100%;
    background-color: var(--bg-sidebar);
    position: relative;
}

.sidebar-container.is-collapsed {
    width: 48px;
}

.empty-drop-area {
    margin: auto;
    writing-mode: vertical-rl;
    color: var(--text-muted);
    font-size: 12px;
}
.drop-target {
    outline: 2px solid var(--active-accent);
    outline-offset: -2px;
}
.nav-item[data-insert='before'] {
    box-shadow: inset 0 2px var(--active-accent);
}
.nav-item[data-insert='after'] {
    box-shadow: inset 0 -2px var(--active-accent);
}
.panel-title[data-insert='before'] {
    box-shadow: -2px 0 var(--active-accent);
}
.panel-title[data-insert='after'] {
    box-shadow: 2px 0 var(--active-accent);
}
.dock-actions {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 4px;
}
.right-panel-header {
    gap: 4px;
    border-bottom: 1px solid var(--border-color);
}

.panel-titles {
    min-width: 0;
    overflow-x: auto;
    flex-wrap: nowrap;
}

.panel-title {
    white-space: nowrap;
    border: 0;
    padding: 0;
    background: transparent;
    color: var(--text-muted);
    font: inherit;
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
}

.panel-title[aria-pressed='true'] {
    color: var(--text-primary);
}

.count {
    font-size: 12px;
    font-weight: normal;
}

button.nav-item {
    border: 0;
    padding: 0;
    background: transparent;
}
.activity-bar {
    width: 48px;
    border-right: 1px solid var(--border-color);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
    flex-shrink: 0;
}

.is-collapsed .activity-bar {
    border-right: none;
}

.nav-item {
    width: 48px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: var(--icon-color);
    transition: all 0.2s;
    position: relative;
}

.nav-item:hover {
    color: var(--icon-color-strong);
}

.nav-item.active {
    color: var(--icon-color-strong);
}

/* 选中的左侧边框指示器 */
.nav-item.active::before {
    content: '';
    position: absolute;
    left: 0;
    top: 8px;
    bottom: 0px;
    width: 3px;
    background-color: var(--active-accent);
}

.nav-item :deep(.ui-icon) {
    width: 24px;
    height: 24px;
    margin-top: 8px;
}

/* 内容面板样式 */
.side-panel {
    background-color: var(--bg-sidebar);
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    flex-shrink: 0;
}

.panel-slot {
    flex: 1;
    min-height: 0;
}

/* 设置弹出框样式 */
.settings-popover {
    position: absolute;
    left: 48px;
    bottom: 0px;
    z-index: 100;
}
</style>
