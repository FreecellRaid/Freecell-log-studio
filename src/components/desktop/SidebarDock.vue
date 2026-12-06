<template>
    <div
        class="sidebar-container"
        :class="{
            'is-collapsed': !open,
        }"
    >
        <nav v-if="side === 'left'" class="activity-bar">
            <div class="nav-top">
                <button
                    v-for="item in leftSlots"
                    :key="item.name"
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

        <div v-if="open" class="side-panel" :style="{ width: width + 'px' }">
            <header
                v-if="side === 'right'"
                class="panel-header right-panel-header"
            >
                <nav class="header-title panel-titles" aria-label="右侧面板">
                    <button
                        v-for="item in rightSlots"
                        :key="item.name"
                        type="button"
                        class="panel-title"
                        :aria-pressed="panel === item.name"
                        @click="selectRightPanel(item.name)"
                    >
                        {{ item.title }}
                    </button>
                    <span
                        v-if="panel === 'inspector' && messageCount"
                        class="count"
                    >
                        {{ messageCount }}
                    </span>
                </nav>
                <button
                    class="panel-header-action-button icon-interactive"
                    type="button"
                    title="关闭"
                    aria-label="关闭右侧栏"
                    @click="editorLayout.closeInspector"
                >
                    <X class="ui-icon" />
                </button>
            </header>
            <PanelHost
                class="panel-slot"
                :panel="panel"
                :show-header="side !== 'right'"
            />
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

import { Settings, X } from '@lucide/vue';
import PanelHost from '@/components/panels/PanelHost.vue';
import {
    leftSlots,
    rightSlots,
    type RightPanel,
} from '@/components/panels/panelSlots';
import {
    computed,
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
function selectRightPanel(panelName: RightPanel) {
    editorLayout.openInspector(panelName);
    navigation.activatePanel(panelName);
}

function handleNavClick(panelName: typeof editorLayout.activePanel) {
    if (editorLayout.sidebarOpen && editorLayout.activePanel === panelName) {
        navigation.togglePanel();
    } else {
        navigation.openPanel(panelName);
    }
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

.right-panel-header {
    border-bottom: 1px solid var(--border-color);
}

.panel-titles {
    min-width: 0;
    flex-wrap: wrap;
}

.panel-title {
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
    height: 100%;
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
