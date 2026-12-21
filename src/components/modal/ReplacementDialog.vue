<template>
    <ModalDialog
        class="replacement-dialog"
        title="替换文本"
        title-id="replace-title"
        @close="close"
    >
        <template #icon><Replace class="ui-icon" /></template>
        <div class="replacement-form">
            <fieldset :disabled="store.stale">
                <div class="options-row">
                    <label>
                        替换区域（{{ store.messages.length }} 条）
                        <PopoverSelect
                            v-model="store.scope"
                            :disabled="store.stale"
                            aria-label="替换区域"
                            :options="
                                [
                                    { value: 'project', label: '全文' },
                                    { value: 'selection', label: '选区' },
                                ] as const
                            "
                        />
                    </label>
                    <label>
                        替换位置
                        <PopoverSelect
                            :model-value="store.options.field"
                            :disabled="store.stale || !store.messages.length"
                            aria-label="替换位置"
                            @update:model-value="store.setField"
                            :options="
                                [
                                    { value: 'content', label: '内容' },
                                    { value: 'note', label: '备注' },
                                ] as const
                            "
                        />
                    </label>
                    <label>
                        替换方式
                        <PopoverSelect
                            v-model="store.options.mode"
                            :disabled="store.stale || !store.messages.length"
                            aria-label="替换方式"
                            :options="
                                [
                                    { value: 'text', label: '替换匹配文本' },
                                    { value: 'whole', label: '覆盖全部内容' },
                                    { value: 'quotes', label: '修复引号' },
                                ] as const
                            "
                        />
                    </label>
                </div>

                <div v-if="store.options.mode === 'text'" class="find-field">
                    <label for="replace-find">查找文本</label>
                    <div class="find-input">
                        <textarea
                            id="replace-find"
                            v-model="store.findInput"
                            data-autofocus
                            rows="1"
                            :spellcheck="false"
                            :aria-invalid="!!store.regexError"
                            :aria-describedby="
                                store.regexError ? 'replace-error' : undefined
                            "
                            :placeholder="
                                store.options.regex
                                    ? '输入正则表达式，无需两侧的 /'
                                    : '请输入要替换的文本，区分大小写'
                            "
                        />
                        <RegexToggle
                            v-model="store.options.regex"
                            :disabled="store.stale"
                        />
                    </div>
                    <span
                        v-if="store.regexError"
                        id="replace-error"
                        role="alert"
                    >
                        {{ store.regexError }}
                    </span>
                </div>
                <label v-if="store.options.mode !== 'quotes'">
                    {{
                        store.options.mode === 'whole' ? '统一设置为' : '替换为'
                    }}
                    <textarea
                        v-model="store.replacementInput"
                        :data-autofocus="
                            store.options.mode === 'whole' ? '' : undefined
                        "
                        rows="1"
                        placeholder="请输入替换后的文本，留空表示删除"
                    />
                </label>
                <span
                    class="regex-hint"
                    v-if="store.options.mode === 'text' && store.options.regex"
                >
                    用 $1、$2 引用捕获组，$&amp; 引用整个匹配，$$ 输入一个 $。
                </span>
            </fieldset>
            <div v-if="store.stale" role="alert">
                工作区已变化，请关闭弹窗后重新选择消息
            </div>
            <div v-else-if="!store.messages.length">
                {{
                    store.scope === 'selection'
                        ? '选区内没有消息，可切换至全文。'
                        : '全文没有可替换的消息。'
                }}
            </div>
            <div v-if="store.feedback" role="status">{{ store.feedback }}</div>
            <div
                v-if="store.pending && !store.stale && store.messages.length"
                class="result-summary"
                role="status"
            >
                正在更新预览…
            </div>
            <template
                v-else-if="
                    store.messages.length && !store.stale && !store.regexError
                "
            >
                <div aria-live="polite" class="result-summary">
                    将修改 {{ store.changes.length }} 条消息，共
                    {{ store.occurrences }} 处
                </div>
                <details
                    v-if="store.changes.length"
                    class="preview-section"
                    open
                >
                    <summary class="preview-header">
                        <span class="expand-icon" aria-hidden="true">
                            <ChevronRight class="ui-icon" />
                        </span>
                        <span>修改预览</span>
                        <span class="preview-count">
                            {{ Math.min(store.changes.length, 20) }} /
                            {{ store.changes.length }} 条
                        </span>
                    </summary>
                    <article
                        v-for="change in previewChanges"
                        :key="change.messageId"
                        class="change-preview"
                    >
                        <strong>
                            {{
                                log.messagesById.get(change.messageId)
                                    ?.playerName || '未知角色'
                            }}
                        </strong>
                        <template v-for="side in previewSides" :key="side.key">
                            <div class="preview-label">{{ side.label }}</div>
                            <div class="preview-text">
                                <template
                                    v-for="(segment, index) in change.preview[
                                        side.key
                                    ]"
                                    :key="index"
                                >
                                    <mark
                                        v-if="segment.changed"
                                        class="replacement-highlight"
                                        :class="{
                                            'is-deleted':
                                                !segment.text &&
                                                side.key === 'after',
                                        }"
                                        :aria-label="
                                            !segment.text &&
                                            side.key === 'after'
                                                ? '已删除匹配文本'
                                                : undefined
                                        "
                                        :title="
                                            !segment.text &&
                                            side.key === 'after'
                                                ? '已删除匹配文本'
                                                : undefined
                                        "
                                    >
                                        {{ segment.text }}
                                    </mark>
                                    <template v-else>
                                        {{ segment.text }}
                                    </template>
                                </template>
                                <template
                                    v-if="
                                        !change[side.key] &&
                                        (side.key === 'before' ||
                                            store.options.mode === 'whole')
                                    "
                                >
                                    （空）
                                </template>
                            </div>
                        </template>
                    </article>
                </details>
            </template>
        </div>
        <template #footer>
            <div class="replacement-buttons">
                <button
                    type="button"
                    class="text-button"
                    v-if="store.options.mode !== 'quotes'"
                    @click="store.clearInputs()"
                >
                    清空
                </button>
                <button
                    type="button"
                    class="text-button is-primary"
                    :disabled="store.stale || !store.changes.length"
                    @click="store.apply()"
                >
                    {{ store.options.mode === 'quotes' ? '应用修复' : '替换' }}
                </button>
            </div>
        </template>
    </ModalDialog>
</template>

<script setup lang="ts">
import PopoverSelect from '@/components/common/input/PopoverSelect.vue';
import { useDialogStore } from '@/stores/ui/dialogStore';

import { computed, onUnmounted } from 'vue';
import { buildReplacementPreview } from '@/editor/replacement';
import ModalDialog from './ModalDialog.vue';
import { useReplacementStore } from '@/stores/editor/replacementStore';
import { useLogStore } from '@/stores/project/logStore';
import RegexToggle from '@/components/common/button/RegexToggle.vue';
import { ChevronRight, Replace } from '@lucide/vue';

const store = useReplacementStore();
const log = useLogStore();
const editorDialogs = useDialogStore();

const previewSides = [
    { key: 'before', label: '修改前' },
    { key: 'after', label: '修改后' },
] as const;
const previewChanges = computed(() =>
    store.changes.slice(0, 20).map((change) => ({
        ...change,
        preview: buildReplacementPreview(
            change.before,
            store.options,
            change.quoteEdits,
        ),
    })),
);

onUnmounted(store.reset);
function close() {
    editorDialogs.close('replace');
}
</script>

<style scoped>
.replacement-dialog {
    width: min(600px, calc(100vw - 32px));
    max-height: 90dvh;
}
.replacement-form,
fieldset,
label {
    display: flex;
    flex-direction: column;
    gap: 12px;
}
fieldset {
    border: 0;
    padding: 0;
    margin: 0;
    min-width: 0;
}
label {
    gap: 4px;
    flex: 1;
    min-width: 0;
}

.options-row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
}
.options-row > * {
    flex: 1 1 150px;
}
textarea {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    padding: 8px;
    font: inherit;
    color: var(--text-primary);
    border: 1px solid var(--border-color);
    border-radius: 4px;
}
.replacement-form :deep(.select-trigger) {
    padding: 8px;
    font: inherit;
}
textarea {
    field-sizing: content;
    min-height: calc(1lh + 18px);
    max-height: min(22dvh, 200px);
    overflow-y: auto;
    resize: none;
}
.find-field {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
}
.find-input {
    position: relative;
    display: flex;
}
.find-input textarea {
    padding-right: 32px;
}
#replace-error {
    color: var(--color-warning);
    font-size: 12px;
}
.regex-hint {
    color: var(--text-muted);
    font-size: 12px;
    margin-top: -8px;
}
.preview-label {
    color: var(--text-muted);
    font-size: 12px;
}
.preview-header {
    display: flex;
    align-items: center;
    padding: 8px 0px;
    background: var(--bg-secondary);
    cursor: pointer;
    user-select: none;
    list-style: none;
}
.preview-header::-webkit-details-marker {
    display: none;
}
.preview-header .ui-icon {
    width: 14px;
    height: 14px;
}
.preview-section[open] .expand-icon {
    transform: rotate(90deg);
}
.preview-count {
    margin-left: auto;
    padding-left: 12px;
    color: var(--text-muted);
    font-size: 12px;
}
.change-preview {
    padding: 12px;
    border-bottom: 1px solid var(--border-color);
}
.change-preview:last-child {
    border-bottom: 0;
}
.preview-text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font: inherit;
    margin: 4px 0 8px;
}
.replacement-highlight {
    color: inherit;
    background: color-mix(in srgb, var(--active-accent) 25%, transparent);
    border-radius: 2px;
    box-decoration-break: clone;
    white-space: break-spaces;
}
.replacement-highlight.is-deleted::after {
    content: '';
    padding: 0 2px;
}
.replacement-buttons {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    width: 100%;
}
.replacement-buttons button {
    padding: 6px 12px;
    font: inherit;
}
button:disabled,
fieldset:disabled {
    opacity: 0.5;
}
button:disabled {
    cursor: default;
}
textarea:focus-visible,
summary:focus-visible,
button:focus-visible {
    outline: 1px solid var(--active-accent);
    outline-offset: -1px;
}
.result-summary {
    margin-top: 4px;
    color: var(--text-muted);
}
</style>
