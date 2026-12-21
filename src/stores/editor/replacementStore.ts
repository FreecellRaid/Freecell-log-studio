import { useMatchDebounce } from '@/composables/interaction/useMatchDebounce';
import { useDialogStore } from '@/stores/ui/dialogStore';
import { computed, reactive, ref, shallowRef, toRef, watch } from 'vue';
import { defineStore } from 'pinia';
import type { LogDocument } from '@/types/log';
import { useSearchStore } from './searchStore';
import {
    compileReplacement,
    planReplacement,
    type ReplacementOptions,
} from '@/editor/replacement';
import { useLogStore } from '@/stores/project/logStore';
import { useLogCommands } from '@/stores/project/logCommands';

export const useReplacementStore = defineStore('replacement', () => {
    const log = useLogStore();
    const editorDialogs = useDialogStore();
    const commands = useLogCommands();
    const selectionIds = shallowRef<string[]>([]);
    const projectIds = shallowRef<string[]>([]);
    const scope = ref<'selection' | 'project'>('selection');
    const targetIds = computed(() =>
        scope.value === 'selection' ? selectionIds.value : projectIds.value,
    );
    const source = ref<'search' | 'scene'>('scene');
    const options = reactive<ReplacementOptions>({
        field: 'content',
        mode: 'text',
        regex: false,
        find: '',
        replacement: '',
    });
    const { input, pending, flush } = useMatchDebounce();
    const findInput = input(toRef(options, 'find'));
    const replacementInput = input(toRef(options, 'replacement'));
    watch(
        [scope, () => options.field, () => options.mode, () => options.regex],
        flush,
        { flush: 'sync' },
    );
    const originalProject = ref('');
    const originalDocuments = shallowRef<LogDocument[] | null>(null);
    const feedback = ref('');
    watch(
        [scope, options],
        () => {
            feedback.value = '';
        },
        { flush: 'sync' },
    );
    const stale = computed(
        () =>
            originalProject.value !== log.projectId ||
            originalDocuments.value !== log.documents,
    );
    const messages = computed(() =>
        stale.value
            ? []
            : targetIds.value.flatMap((id) => {
                  const message = log.messagesById.get(id);
                  return message ? [message] : [];
              }),
    );
    const regexError = computed(() =>
        pending.value ? '' : compileReplacement(options).error,
    );
    const changes = computed(() =>
        pending.value ? [] : planReplacement(messages.value, options),
    );
    const occurrences = computed(() =>
        changes.value.reduce((sum, change) => sum + change.occurrences, 0),
    );

    function searchDefault(field: ReplacementOptions['field']) {
        if (source.value !== 'search') return { find: '', regex: false };
        const search = useSearchStore();
        const regex =
            field === 'content' ? search.contentRegex : search.noteRegex;
        const value =
            field === 'content' ? search.quickSearch : search.filter.note;
        return { find: regex ? value : value.trim(), regex };
    }

    function setField(field: ReplacementOptions['field']) {
        options.field = field;
        Object.assign(options, searchDefault(field));
    }

    function open(ids: string[], from: 'search' | 'scene') {
        flush();
        selectionIds.value = [...new Set(ids)];
        projectIds.value = log.allMessages.map((message) => message.messageId);
        source.value = from;
        scope.value = ids.length ? 'selection' : 'project';
        originalProject.value = log.projectId;
        originalDocuments.value = log.documents;
        setField(
            !searchDefault('content').find && searchDefault('note').find
                ? 'note'
                : 'content',
        );
        options.mode = 'text';
        options.replacement = '';
        feedback.value = '';
        editorDialogs.open('replace');
    }

    function reset() {
        flush();
        selectionIds.value = [];
        projectIds.value = [];
        originalDocuments.value = null;
    }

    function clearInputs() {
        flush();
        options.find = '';
        options.replacement = '';
        feedback.value = '';
    }

    function apply() {
        if (stale.value || !changes.value.length) return;
        const result = commands.replaceMessageText(new Set(targetIds.value), {
            ...options,
        });
        feedback.value = `已修改 ${result.messages} 条消息、${result.occurrences} 处。`;
    }

    return {
        targetIds,
        pending,
        findInput,
        replacementInput,
        setField,
        regexError,
        scope,
        options,
        stale,
        messages,
        changes,
        occurrences,
        feedback,
        clearInputs,
        open,
        apply,
        reset,
    };
});
