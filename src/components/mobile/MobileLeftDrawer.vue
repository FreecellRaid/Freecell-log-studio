<template>
    <Transition name="mobile-left-drawer">
        <div
            v-if="mobileUiStore.leftDrawerOpen"
            class="mobile-left-backdrop"
            @click.self="mobileUiStore.closeOverlay"
            @touchstart="closeGesture.onTouchStart"
            @touchend="closeGesture.onTouchEnd"
            @touchcancel="closeGesture.onTouchCancel"
        >
            <aside class="mobile-left-drawer">
                <header class="mobile-drawer-header">
                    <h2><EditableName /></h2>
                    <p>{{ logStore.totalMessages }} 条消息</p>
                </header>

                <div class="mobile-left-actions">
                    <button class="drawer-row" type="button" @click="openHelp">
                        <span class="drawer-row-icon">
                            <BookOpen class="ui-icon" />
                        </span>
                        <span>帮助文档</span>
                    </button>
                    <button
                        class="drawer-row"
                        type="button"
                        @click="
                            workspaceActions.saveCurrentProjectWithFeedback()
                        "
                        :disabled="workspaceActions.storageState.isSaving"
                    >
                        <span class="drawer-row-icon">
                            <Save class="ui-icon" />
                        </span>
                        <span>保存到本地</span>
                    </button>
                    <button
                        class="drawer-row"
                        type="button"
                        @click="openStoredProjects"
                        :disabled="
                            openingProject ||
                            workspaceActions.storageState.isSaving
                        "
                    >
                        <span class="drawer-row-icon">
                            <FolderOpen class="ui-icon" />
                        </span>
                        <span>恢复本地快照</span>
                    </button>
                    <ThemeToggleButton show-label />
                    <button
                        class="drawer-row is-warning"
                        type="button"
                        :disabled="!workspaceActions.hasWorkspaceState.value"
                        @click="clearAll"
                    >
                        <span class="drawer-row-icon">
                            <Trash2 class="ui-icon" />
                        </span>
                        <span>清空数据</span>
                    </button>
                </div>

                <div class="mobile-settings-list">
                    <div class="drawer-row">
                        <span class="drawer-row-icon">
                            <MessageSquareOff class="ui-icon" />
                        </span>
                        <span>隐藏场外消息</span>
                        <ToggleButton
                            v-model="styleStore.viewSettings.hideOoc"
                            aria-label="隐藏场外消息"
                        />
                    </div>
                    <div class="drawer-row">
                        <span class="drawer-row-icon">
                            <Terminal class="ui-icon" />
                        </span>
                        <span>隐藏指令消息</span>
                        <ToggleButton
                            v-model="styleStore.viewSettings.hideCommand"
                            aria-label="隐藏指令消息"
                        />
                    </div>
                    <div class="drawer-row">
                        <span class="drawer-row-icon">
                            <Eye class="ui-icon" />
                        </span>
                        <span>显示隐藏消息</span>
                        <ToggleButton
                            v-model="uiStore.showHidden"
                            aria-label="显示隐藏消息"
                        />
                    </div>
                    <div class="drawer-row">
                        <span class="drawer-row-icon">
                            <ListMinus class="ui-icon" />
                        </span>
                        <span>精简消息显示</span>
                        <ToggleButton
                            v-model="uiStore.compactMessages"
                            aria-label="精简消息显示"
                        />
                    </div>

                    <div class="drawer-row">
                        <span class="drawer-row-icon">
                            <Code class="ui-icon" />
                        </span>
                        <span>启用 Markdown</span>
                        <ToggleButton
                            v-model="styleStore.viewSettings.enableMarkdown"
                            aria-label="启用 Markdown"
                        />
                    </div>
                    <div class="drawer-row">
                        <span class="drawer-row-icon">
                            <Clock3 class="ui-icon" />
                        </span>
                        <span>显示时间</span>
                        <ToggleButton
                            v-model="uiStore.showTime"
                            aria-label="显示时间"
                        />
                    </div>
                    <div class="drawer-row">
                        <span class="drawer-row-icon">
                            <AtSign class="ui-icon" />
                        </span>
                        <span>显示账号</span>
                        <ToggleButton
                            v-model="uiStore.showAccount"
                            aria-label="显示账号"
                        />
                    </div>
                    <RadioGroupRoot
                        :model-value="styleStore.viewSettings.colorMode"
                        orientation="vertical"
                        aria-label="染色方式"
                    >
                        <div class="drawer-row">
                            <span class="drawer-row-icon">
                                <Palette class="ui-icon" />
                            </span>
                            <span>按角色名染色</span>
                            <ToggleButton
                                v-model="styleStore.viewSettings.colorMode"
                                value="playerName"
                                aria-label="按角色名染色"
                            />
                        </div>
                        <div class="drawer-row">
                            <span class="drawer-row-icon">
                                <AtSign class="ui-icon" />
                            </span>
                            <span>按账号染色</span>
                            <ToggleButton
                                v-model="styleStore.viewSettings.colorMode"
                                value="account"
                                aria-label="按账号染色"
                            />
                        </div>
                    </RadioGroupRoot>
                    <div class="drawer-row">
                        <span class="drawer-row-icon">
                            <FileImage class="ui-icon" />
                        </span>
                        <span>预览始终白色背景</span>
                        <ToggleButton
                            v-model="uiStore.exportPreviewAlwaysWhite"
                            aria-label="预览始终白色背景"
                        />
                    </div>
                    <div class="drawer-row">
                        <span class="drawer-row-icon">
                            <MessageSquare class="ui-icon" />
                        </span>
                        <span>导入时删除场外括号</span>
                        <ToggleButton
                            v-model="importSettingsStore.stripOocParentheses"
                            aria-label="导入时删除场外括号"
                            title="删除首尾的（）和()，不删除场外消息"
                        />
                    </div>
                    <div class="drawer-row">
                        <span class="drawer-row-icon">
                            <FolderOpen class="ui-icon" />
                        </span>
                        <span>远程导入后自动关闭</span>
                        <ToggleButton
                            v-model="importSettingsStore.autoCloseRemoteImport"
                            aria-label="导入后自动关闭弹窗"
                            title="关闭此选项可保留弹窗下载原始文件"
                        />
                    </div>
                </div>
            </aside>
        </div>
    </Transition>
    <DialogRoot v-model:open="projectPickerOpen">
        <DialogPortal to="#editor">
            <DialogOverlay class="project-overlay" />
            <DialogContent class="project-dialog" :aria-describedby="undefined">
                <DialogTitle class="sr-only">选择本地工程</DialogTitle>
                <StoredProjectsPopover
                    :projects="storedProjects"
                    :loading="false"
                    :error="listError"
                    :warnings="workspaceActions.storageState.migrationWarnings"
                    @refresh="refreshProjects"
                    @close="finishSelection"
                />
                <DialogClose class="text-button dismiss-picker">
                    取消
                </DialogClose>
            </DialogContent>
        </DialogPortal>
    </DialogRoot>
</template>

<script setup lang="ts">
import StoredProjectsPopover from '@/components/popovers/StoredProjectsPopover.vue';
import type { StoredProjectSummary } from '@/io/storage/projectStorage';
import EditableName from '@/components/common/input/EditableText.vue';
import {
    DialogRoot,
    DialogPortal,
    DialogOverlay,
    DialogContent,
    DialogTitle,
    DialogClose,
    RadioGroupRoot,
} from 'reka-ui';
import { useEditorNavigation } from '@/composables/application/useEditorNavigation';

import { ref } from 'vue';
import ToggleButton from '@/components/common/button/ToggleButton.vue';
import ThemeToggleButton from '@/components/common/button/ThemeToggleButton.vue';
import {
    AtSign,
    BookOpen,
    Clock3,
    Code,
    Eye,
    FileImage,
    FolderOpen,
    ListMinus,
    MessageSquare,
    MessageSquareOff,
    Palette,
    Save,
    Terminal,
    Trash2,
} from '@lucide/vue';
import { useLogStore } from '@/stores/project/logStore';
import { useStyleStore } from '@/stores/project/styleStore';
import { useMobileUiStore } from '@/stores/ui/mobileUiStore';
import { useUiStore } from '@/stores/ui/uiStore';
import { useImportSettingsStore } from '@/stores/io/importSettingsStore';
import { useWorkspaceActions } from '@/composables/application/useWorkspaceActions';
import { useSwipeGesture } from '@/composables/interaction/useSwipeGesture';

const logStore = useLogStore();
const styleStore = useStyleStore();
const uiStore = useUiStore();
const importSettingsStore = useImportSettingsStore();
const navigation = useEditorNavigation();
const mobileUiStore = useMobileUiStore();
const workspaceActions = useWorkspaceActions();
const projectPickerOpen = ref(false);
const storedProjects = ref<StoredProjectSummary[]>([]);
const listError = ref('');
async function refreshProjects() {
    try {
        storedProjects.value = await workspaceActions.getStoredProjects();
        listError.value = '';
    } catch (error) {
        listError.value =
            error instanceof Error ? error.message : '读取本地工程失败';
    }
}
function finishSelection() {
    projectPickerOpen.value = false;
    mobileUiStore.reset();
}
const openingProject = ref(false);
const closeGesture = useSwipeGesture({
    direction: 'left',
    onSwipe: mobileUiStore.closeOverlay,
});

function openHelp() {
    mobileUiStore.closeOverlay();
    navigation.showHelp();
}

async function openStoredProjects() {
    if (openingProject.value) return;
    openingProject.value = true;
    try {
        const projects = await workspaceActions.getStoredProjects();
        if (projects.length > 1) {
            listError.value = '';
            storedProjects.value = projects;
            projectPickerOpen.value = true;
            return;
        }
        const warnings = workspaceActions.storageState.migrationWarnings;
        if (warnings.length) alert(warnings.join('\n'));
        const latestProject = projects[0];
        if (!latestProject) {
            alert('当前没有已保存的本地工程。');
            return;
        }
        if (await workspaceActions.openStoredProject(latestProject.projectId))
            mobileUiStore.reset();
    } catch (error) {
        alert(error instanceof Error ? error.message : '恢复本地工程失败');
    } finally {
        openingProject.value = false;
    }
}

function clearAll() {
    workspaceActions.clearWorkspaceWithConfirmation({
        afterClear: mobileUiStore.reset,
    });
}
</script>

<style scoped>
.sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
}
.project-dialog {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    z-index: 201;
    padding: 0;
    border: 1px solid var(--border-color);
    border-radius: 6px;
    color: var(--text-primary);
    background: var(--bg-topbar);
}
.dismiss-picker {
    display: block;
    margin: 8px 10px 10px auto;
    padding: 4px 12px;
}
.project-overlay {
    position: fixed;
    inset: 0;
    z-index: 200;
    background: var(--box-shadow);
}

.mobile-left-backdrop {
    align-items: stretch;
    justify-content: flex-start;
}

.mobile-left-drawer {
    width: min(82vw, 340px);
    height: 100%;
    overflow-y: auto;
    background: var(--bg-workspace);
    box-shadow: 8px 0 28px var(--box-shadow);
    padding-top: env(safe-area-inset-top);
}

.mobile-drawer-header {
    margin-bottom: 10px;
}

.mobile-drawer-header p {
    margin: 3px 0 0;
}

.mobile-left-actions,
.mobile-settings-list {
    padding: 0px 12px;
}

.drawer-row :deep(.toggle-button) {
    margin-left: auto;
}
</style>
