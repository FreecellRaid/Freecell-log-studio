<template>
    <div class="popover">
        <div class="popover-header">偏好设置</div>

        <div class="settings-section">
            <ToggleButton
                v-model="styleStore.viewSettings.hideOoc"
                class="setting-item"
            >
                隐藏场外消息
            </ToggleButton>
            <ToggleButton
                v-model="styleStore.viewSettings.hideCommand"
                class="setting-item"
            >
                隐藏指令消息
            </ToggleButton>
            <ToggleButton v-model="uiStore.showHidden" class="setting-item">
                显示已隐藏消息
            </ToggleButton>
            <ToggleButton v-model="uiStore.showTime" class="setting-item">
                显示消息时间
            </ToggleButton>
            <ToggleButton v-model="uiStore.showAccount" class="setting-item">
                显示帐号
            </ToggleButton>
            <ToggleButton
                v-model="uiStore.compactMessages"
                class="setting-item"
            >
                精简消息显示
            </ToggleButton>
            <ToggleButton
                v-model="styleStore.viewSettings.enableMarkdown"
                class="setting-item"
            >
                启用 Markdown
            </ToggleButton>
            <RadioGroupRoot
                :model-value="styleStore.viewSettings.colorMode"
                orientation="vertical"
                aria-label="染色方式"
                class="setting-radio"
            >
                <ToggleButton
                    v-model="styleStore.viewSettings.colorMode"
                    class="setting-item"
                    value="playerName"
                >
                    按角色名染色
                </ToggleButton>
                <ToggleButton
                    v-model="styleStore.viewSettings.colorMode"
                    class="setting-item"
                    value="account"
                >
                    按账号染色
                </ToggleButton>
            </RadioGroupRoot>
            <ToggleButton
                class="setting-item"
                :model-value="uiStore.followSystem"
                @update:model-value="uiStore.setFollowSystem(Boolean($event))"
            >
                深色模式跟随系统
            </ToggleButton>
            <ToggleButton
                v-model="uiStore.exportPreviewAlwaysWhite"
                class="setting-item"
            >
                预览始终白色背景
            </ToggleButton>
            <ToggleButton
                v-model="importSettingsStore.stripOocParentheses"
                class="setting-item"
                title="导入时删除场外发言首尾的（）和()"
            >
                导入删除场外括号
            </ToggleButton>
            <ToggleButton
                v-model="importSettingsStore.autoCloseRemoteImport"
                class="setting-item"
                title="关闭此选项可保留弹窗下载原始文件"
            >
                导入后关闭弹窗
            </ToggleButton>
        </div>
    </div>
</template>

<script setup lang="ts">
import { RadioGroupRoot } from 'reka-ui';
import ToggleButton from '@/components/common/ToggleButton.vue';
import { useStyleStore } from '@/stores/project/styleStore';
import { useUiStore } from '@/stores/ui/uiStore';
import { useImportSettingsStore } from '@/stores/io/importSettingsStore';

const uiStore = useUiStore();
const styleStore = useStyleStore();
const importSettingsStore = useImportSettingsStore();
</script>

<style scoped>
.popover {
    padding: 16px;
    box-shadow: 5px -3px 12px var(--box-shadow);
    min-width: 200px;
}

.popover-header {
    font-weight: bold;
    font-size: 14px;
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--border-color);
}

.settings-section {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.setting-radio {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.settings-section :deep(.setting-item) {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
}

.settings-section :deep(.setting-item:hover) {
    color: var(--active-accent);
}
</style>
