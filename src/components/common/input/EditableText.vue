<template>
    <input
        v-if="editing"
        ref="input"
        v-model="draft"
        class="name-input"
        type="text"
        :aria-label="label"
        v-click-outside="save"
        @click.stop
        @blur="save"
        @keydown.enter.exact.prevent="!$event.isComposing && save()"
        @keydown.esc.stop.prevent="finish"
    />
    <button
        v-else
        class="name-button"
        type="button"
        :title="identity?.id || label"
        @click="handleClick"
    >
        {{ name || (chunk ? '未命名场景' : '未命名工程') }}
    </button>
</template>

<script setup lang="ts">
import {
    computed,
    nextTick,
    onBeforeUnmount,
    onMounted,
    ref,
    shallowRef,
} from 'vue';
import { vClickOutside } from '@/directives/clickOutside';
import {
    useEditorSessionStore,
    type EditorTarget,
} from '@/stores/editor/editorSessionStore';
import { useLogCommands } from '@/stores/project/logCommands';
import { useLogStore } from '@/stores/project/logStore';
import type { Chunk } from '@/types/log';

const props = defineProps<{
    identity?: Extract<EditorTarget, { kind: 'identityName' }>;
    chunk?: Chunk;
    paneId?: string;
    editOnMount?: boolean;
}>();
const emit = defineEmits<{ started: []; finished: [] }>();
const log = useLogStore();
const commands = useLogCommands();
const session = useEditorSessionStore();
const input = ref<HTMLInputElement>();
const draft = ref('');
const target = shallowRef<EditorTarget | null>(null);
const editing = computed(
    () => !!target.value && target.value === session.activeTarget,
);
const name = computed(
    () => props.identity?.id ?? props.chunk?.chunkName ?? log.projectName,
);
const label = computed(() =>
    props.identity
        ? props.identity.mode === 'playerName'
            ? '点击重命名角色'
            : '点击重命名账号'
        : props.chunk
          ? '点击重命名场景'
          : '点击重命名工程',
);

function handleClick(event: MouseEvent) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return;
    event.stopPropagation();
    start();
}

function start() {
    draft.value = name.value;
    session.startEditing(
        props.identity ??
            (props.chunk
                ? { kind: 'chunkName', chunkId: props.chunk.chunkId }
                : { kind: 'projectName' }),
        props.paneId,
    );
    target.value = session.activeTarget;
    emit('started');
    nextTick(() => {
        input.value?.focus();
        input.value?.select();
    });
}

function finish() {
    if (editing.value) session.stopEditing();
    target.value = null;
    emit('finished');
}

function save() {
    if (!editing.value) return;
    const value = draft.value.trim();
    if (props.identity) {
        if (value && value !== name.value)
            commands.renameIdentity(
                props.identity.mode,
                props.identity.id,
                value,
            );
    } else if (props.chunk) {
        if (value && value !== name.value)
            commands.updateChunk(props.chunk.chunkId, { chunkName: value });
    } else if (value !== name.value) {
        log.setProjectName(value);
    }
    finish();
}

onMounted(() => {
    if (props.editOnMount) start();
});
onBeforeUnmount(finish);
</script>

<style scoped>
.name-button,
.name-input {
    max-width: 100%;
    min-width: 0;
    box-sizing: border-box;
    color: inherit;
    font: inherit;
}
.name-button {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: left;
    border: 0;
    padding: 0;
    background: transparent;
    cursor: text;
}
.name-input {
    width: 100%;
    border: 1px solid var(--active-accent);
    border-radius: 4px;
    background: var(--bg-workspace);
    padding: 4px;
    color: var(--text-primary);
    font-weight: 600;
    outline: none;
}
</style>
