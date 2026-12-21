import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useCommandContextStore } from '@/stores/ui/commandContextStore';
import { useEditorNavigation } from '@/composables/application/useEditorNavigation';
import { useWorkspaceStore } from '@/stores/ui/workspaceStore';
import { useDialogStore } from '@/stores/ui/dialogStore';
import { useMessageRevealStore } from '@/stores/editor/messageRevealStore';
import { useHistoryStore } from '@/stores/editor/historyStore';
import { useLogStore } from '@/stores/project/logStore';
import { useSelectionStore } from '@/stores/editor/selectionStore';
import { useSearchStore } from '@/stores/editor/searchStore';
import { buildReplacementPreview } from '@/editor/replacement';
import { useReplacementStore } from '@/stores/editor/replacementStore';
import { useCommandDispatcher } from '@/composables/application/useCommandDispatcher';
import { buildLogDocument } from '@/io/import/parser';

describe('explicit command context', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        vi.stubGlobal('localStorage', {
            getItem: () => null,
            setItem: vi.fn(),
        });
        vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    });
    afterEach(() => vi.unstubAllGlobals());

    function setupScenes() {
        const log = useLogStore();
        log.appendDocuments([
            buildLogDocument([{ content: '甲', playerName: '甲' }], '左侧', 0),
            buildLogDocument([{ content: '乙', playerName: '乙' }], '右侧', 1),
        ]);
        const [left, right] = log.allChunks;
        const navigation = useEditorNavigation();
        navigation.showScene(left.chunkId);
        const leftPane = useWorkspaceStore().activePaneId;
        navigation.splitPane({ kind: 'scene', chunkId: right.chunkId });
        const rightPane = useWorkspaceStore().activePaneId;
        return { log, left, right, navigation, leftPane, rightPane };
    }

    it('dispatches selection and deletion using the explicit scene, independently of the active layout pane', () => {
        const { log, left, right, leftPane } = setupScenes();
        const context = useCommandContextStore();
        const { dispatch } = useCommandDispatcher();
        // 布局仍停在右侧；命令明确作用于左侧。
        context.activate({
            area: 'scene',
            paneId: leftPane,
            chunkId: left.chunkId,
        });

        dispatch('selectAll');
        const selection = useSelectionStore();
        expect([
            ...selection.getSelectedIds(
                { kind: 'scene', chunkId: left.chunkId },
                'message',
            ),
        ]).toEqual([left.messages[0].messageId]);
        expect(
            selection.getSelectedIds(
                { kind: 'scene', chunkId: right.chunkId },
                'message',
            ).size,
        ).toBe(0);
        dispatch('delete');
        expect(log.findChunkById(left.chunkId)?.messages).toEqual([]);
        expect(log.findChunkById(right.chunkId)?.messages).toHaveLength(1);
    });

    it('keeps the active pane when search takes command ownership and jumps into that pane', () => {
        const { left, navigation, rightPane } = setupScenes();
        navigation.openPanel('search');
        const search = useSearchStore();
        search.quickSearch = '甲';
        const { dispatch } = useCommandDispatcher();
        dispatch('selectAll');
        expect(useCommandContextStore().current).toEqual({
            area: 'panel',
            panel: 'search',
        });
        expect(useWorkspaceStore().activePaneId).toBe(rightPane);
        expect([
            ...useSelectionStore().getSelectedIds(
                { kind: 'search' },
                'message',
            ),
        ]).toEqual([left.messages[0].messageId]);
        dispatch('jump');
        expect(
            useWorkspaceStore().panes.findIndex(
                (p) => p.paneId === useWorkspaceStore().activePaneId,
            ),
        ).toBe(1);
        expect(useWorkspaceStore().activePane.view).toEqual({
            kind: 'scene',
            chunkId: left.chunkId,
        });
        expect(useMessageRevealStore().pending?.messageId).toBe(
            left.messages[0].messageId,
        );
        expect(useCommandContextStore().current.area).toBe('scene');
    });

    it('opens replacement with the explicit scene selection rather than the historical selection', () => {
        const { left, leftPane } = setupScenes();
        useSelectionStore().select(
            { kind: 'scene', chunkId: left.chunkId },
            'message',
            [left.messages[0].messageId],
            false,
        );
        useCommandContextStore().activate({
            area: 'scene',
            paneId: leftPane,
            chunkId: left.chunkId,
        });

        useCommandDispatcher().dispatch('replace');
        expect(useReplacementStore().targetIds).toEqual([
            left.messages[0].messageId,
        ]);
        expect(useDialogStore().top).toBe('replace');
    });

    it('defaults to the whole project when the focused scene has no selection, ignoring historical selections', () => {
        const { log, left, right } = setupScenes();
        useSelectionStore().select(
            { kind: 'scene', chunkId: left.chunkId },
            'message',
            [left.messages[0].messageId],
        );
        right.messages[0].content = '甲右';
        useCommandDispatcher().dispatch('replace');
        const replacement = useReplacementStore();
        expect(replacement.scope).toBe('project');
        expect(replacement.targetIds).toEqual(
            log.allMessages.map((message) => message.messageId),
        );
        expect(
            useSelectionStore().getSelectedIds(
                { kind: 'scene', chunkId: right.chunkId },
                'message',
            ).size,
        ).toBe(0);
        replacement.options.find = '甲';
        replacement.options.replacement = '新';
        replacement.apply();
        expect(log.allMessages.map((message) => message.content)).toEqual([
            '新',
            '新右',
        ]);
        useHistoryStore().undo();
        expect(log.allMessages.map((message) => message.content)).toEqual([
            '甲',
            '甲右',
        ]);
    });

    it('carries regex searches into replacement and previews every capture before one undo', () => {
        const { log, left, right, navigation } = setupScenes();
        left.messages[0].content = '甲12 乙34';
        right.messages[0].content = '甲56';
        navigation.openPanel('search');
        const search = useSearchStore();
        search.contentRegex = true;
        search.quickSearch = '(?<name>[甲乙])(\\d+)';
        useCommandDispatcher().dispatch('replace');
        const store = useReplacementStore();
        expect(store.options.regex).toBe(true);
        expect(store.options.find).toBe(search.quickSearch);
        store.options.replacement = '$2-$<name>';
        expect(store.occurrences).toBe(3);
        const change = store.changes[0]!;
        const preview = buildReplacementPreview(change.before, store.options);
        expect(preview.before.map((s) => s.text).join('')).toBe(change.before);
        expect(preview.after.map((s) => s.text).join('')).toBe(change.after);
        expect(
            preview.after.filter((s) => s.changed).map((s) => s.text),
        ).toEqual(['12-甲', '34-乙']);
        store.apply();
        expect(log.allMessages.map((m) => m.content)).toEqual([
            '12-甲 34-乙',
            '56-甲',
        ]);
        useHistoryStore().undo();
        expect(log.allMessages.map((m) => m.content)).toEqual([
            '甲12 乙34',
            '甲56',
        ]);
    });

    it('blocks invalid patterns and preserves literal dollar signs when regex is off', () => {
        const { left } = setupScenes();
        left.messages[0].content = '[甲]';
        const store = useReplacementStore();
        store.open([], 'scene');
        Object.assign(store.options, {
            regex: true,
            find: '[',
            replacement: '$1',
        });
        expect(store.regexError).toBeTruthy();
        expect(store.changes).toHaveLength(0);
        store.apply();
        expect(left.messages[0].content).toBe('[甲]');
        store.options.regex = false;
        expect(store.regexError).toBe('');
        expect(store.changes[0]?.after).toBe('$1甲]');
    });

    it('handles zero-width matches, deletions and replacement tokens in notes', () => {
        const { left, navigation } = setupScenes();
        left.messages[0].note = ' 甲甲 ';
        navigation.openPanel('search');
        const search = useSearchStore();
        search.noteRegex = true;
        search.filter.note = ' 甲+ ';
        useCommandDispatcher().dispatch('replace');
        const store = useReplacementStore();
        expect(store.options.field).toBe('note');
        expect(store.options.find).toBe(' 甲+ ');
        expect(store.changes[0]?.after).toBe('');
        store.options.find = '(?=甲)';
        store.options.replacement = '-';
        expect(store.occurrences).toBe(2);
        expect(store.changes[0]?.after).toBe(' -甲-甲 ');
        store.options.find = '(甲)(乙)?';
        store.options.replacement = '$$:$&:$12:$2:$3';
        expect(store.changes[0]?.after).toBe(
            ' 甲甲 '.replace(/(甲)(乙)?/g, store.options.replacement),
        );
        store.setField('content');
        expect(store.options.regex).toBe(false);
    });

    describe('debounced matching', () => {
        beforeEach(() => {
            vi.useFakeTimers();
        });
        afterEach(() => {
            vi.useRealTimers();
        });

        it('waits for the last edit and blocks stale replacements', () => {
            const { log } = setupScenes();
            const store = useReplacementStore();
            store.open([], 'scene');
            store.options.regex = true;
            store.findInput = '(.*)';
            vi.advanceTimersByTime(300);
            expect(store.changes).toHaveLength(2);
            store.findInput = '(甲)';
            vi.advanceTimersByTime(250);
            store.replacementInput = '新$1';
            vi.advanceTimersByTime(299);
            expect(store.pending).toBe(true);
            expect(store.changes).toEqual([]);
            store.apply();
            expect(log.allMessages.map((m) => m.content)).toEqual(['甲', '乙']);
            vi.advanceTimersByTime(1);
            expect(store.pending).toBe(false);
            expect(store.changes.map((c) => c.after)).toEqual(['新甲']);
            store.apply();
            expect(log.allMessages.map((m) => m.content)).toEqual([
                '新甲',
                '乙',
            ]);
        });
        it('flushes scope and mode switches and cancels timers on clear or close', () => {
            const { left } = setupScenes();
            const store = useReplacementStore();
            store.open([left.messages[0].messageId], 'scene');
            store.findInput = '乙';
            store.scope = 'project';
            expect(store.changes).toHaveLength(1);
            store.findInput = '.';
            store.options.regex = true;
            expect(store.changes).toHaveLength(2);
            store.replacementInput = '新';
            store.options.mode = 'whole';
            expect(store.changes).toHaveLength(2);
            store.replacementInput = '修改';
            store.clearInputs();
            expect(store.pending).toBe(false);
            store.replacementInput = '另一个';
            store.reset();
            expect(store.pending).toBe(false);
        });
        it('debounces search content and notes together and blocks replacement until ready', () => {
            const { left, navigation } = setupScenes();
            left.messages[0].note = '匹配';
            navigation.openPanel('search');
            const search = useSearchStore();
            search.contentInput = '甲';
            vi.advanceTimersByTime(250);
            search.noteInput = '匹配';
            vi.advanceTimersByTime(299);
            expect(search.searchResults).toHaveLength(0);
            useCommandDispatcher().dispatch('replace');
            expect(useDialogStore().top).toBeNull();
            vi.advanceTimersByTime(1);
            expect(search.searchResults).toHaveLength(1);
            search.contentInput = '.';
            search.contentRegex = true;
            expect(search.searchResults).toHaveLength(1);
            search.noteInput = '别的';
            search.clearAllFilters();
            vi.advanceTimersByTime(300);
            expect(search.pending).toBe(false);
            expect(search.hasActiveFilter).toBe(false);
        });
    });

    it('previews quote repairs per note and undoes the entire batch', () => {
        const { log, left, right } = setupScenes();
        left.messages[0].note = '🙂“甲';
        right.messages[0].note = '乙”';
        useCommandDispatcher().dispatch('replace');
        const replacement = useReplacementStore();
        replacement.options.field = 'note';
        replacement.options.mode = 'quotes';
        expect(replacement.occurrences).toBe(2);
        for (const change of replacement.changes) {
            const preview = buildReplacementPreview(
                change.before,
                replacement.options,
                change.quoteEdits,
            );
            expect(preview.before.map((segment) => segment.text).join('')).toBe(
                change.before,
            );
            expect(preview.after.map((segment) => segment.text).join('')).toBe(
                change.after,
            );
            expect(preview.after.filter((segment) => segment.changed)).toEqual([
                { text: '', changed: true },
            ]);
        }
        replacement.apply();
        expect(log.allMessages.map((message) => message.note)).toEqual([
            '🙂甲',
            '乙',
        ]);
        expect(log.allMessages.map((message) => message.content)).toEqual([
            '甲',
            '乙',
        ]);
        useHistoryStore().undo();
        expect(log.allMessages.map((message) => message.note)).toEqual([
            '🙂“甲',
            '乙”',
        ]);
    });

    it('uses the whole project without a search selection, even when the search results are filtered', () => {
        const { log, navigation } = setupScenes();
        navigation.openPanel('search');
        useSearchStore().quickSearch = '甲';
        useCommandDispatcher().dispatch('replace');
        expect(useReplacementStore().targetIds).toEqual(
            log.allMessages.map((message) => message.messageId),
        );
        expect(useReplacementStore().scope).toBe('project');
        const replacement = useReplacementStore();
        expect(replacement.options.find).toBe('甲');
        replacement.scope = 'selection';
        expect(replacement.messages).toHaveLength(0);
        replacement.apply();
        expect(log.allMessages[0].content).toBe('甲');
        replacement.scope = 'project';
        expect(replacement.changes).toHaveLength(1);
    });

    it('keeps a focused search selection as the replacement scope', () => {
        const { log, left, navigation } = setupScenes();
        navigation.openPanel('search');
        useSearchStore().quickSearch = '甲';
        useSelectionStore().select({ kind: 'search' }, 'message', [
            left.messages[0].messageId,
        ]);
        useCommandDispatcher().dispatch('replace');
        expect(useReplacementStore().scope).toBe('selection');
        expect(useReplacementStore().targetIds).toEqual([
            left.messages[0].messageId,
        ]);
        const replacement = useReplacementStore();
        replacement.options.mode = 'whole';
        replacement.options.replacement = '新';
        replacement.scope = 'project';
        expect(replacement.changes).toHaveLength(2);
        replacement.scope = 'selection';
        expect(replacement.occurrences).toBe(1);
        replacement.apply();
        expect(log.allMessages.map((message) => message.content)).toEqual([
            '新',
            '乙',
        ]);
        replacement.scope = 'project';
        expect(replacement.feedback).toBe('');
        replacement.apply();
        expect(log.allMessages.map((message) => message.content)).toEqual([
            '新',
            '新',
        ]);
    });

    it('opens project replacement from an area without a message selection scope', () => {
        const { log } = setupScenes();
        useCommandContextStore().activate({
            area: 'panel',
            panel: 'inspector',
        });
        useCommandDispatcher().dispatch('replace');
        expect(useReplacementStore().scope).toBe('project');
        expect(useReplacementStore().targetIds).toEqual(
            log.allMessages.map((message) => message.messageId),
        );
        expect(useDialogStore().top).toBe('replace');
    });

    it('blocks commands through nested dialogs and restores the background command target', () => {
        const { navigation, rightPane } = setupScenes();
        const context = useCommandContextStore();
        const original = { ...context.current };
        const { dispatch } = useCommandDispatcher();
        useDialogStore().open('imageInsert');
        useDialogStore().open('remoteImport');
        // 模态期间不激活背景区域。
        navigation.activatePanel('search');
        expect(context.current).toEqual(original);
        dispatch('selectAll');
        expect(
            useSelectionStore().getSelectedIds({ kind: 'search' }, 'message')
                .size,
        ).toBe(0);
        dispatch('cancel');
        expect(useDialogStore().top).toBe('imageInsert');
        expect(context.current).toEqual(original);
        dispatch('cancel');
        expect(useDialogStore().top).toBeNull();
        expect(context.current).toEqual(original);
        expect(useWorkspaceStore().activePaneId).toBe(rightPane);
    });

    it('falls back to a remaining pane or empty workspace when the command owner closes', () => {
        const { navigation, leftPane, rightPane, left } = setupScenes();
        navigation.closePane(rightPane);
        expect(useCommandContextStore().current).toEqual({
            area: 'scene',
            paneId: leftPane,
            chunkId: left.chunkId,
        });
        navigation.closePane(leftPane);
        expect(useCommandContextStore().current).toEqual({
            area: 'empty',
            paneId: useWorkspaceStore().activePaneId,
        });
        navigation.openPanel('search');
        navigation.closePanel();
        expect(useCommandContextStore().current.area).toBe('empty');
    });

    it('updates programmatic pane replacement and preserves shared scene selection', () => {
        const { navigation, left, leftPane } = setupScenes();
        useSelectionStore().select(
            { kind: 'scene', chunkId: left.chunkId },
            'message',
            [left.messages[0].messageId],
            false,
        );
        navigation.showScene(left.chunkId, useWorkspaceStore().panes[1].paneId);
        expect(useCommandContextStore().current).toMatchObject({
            area: 'scene',
            chunkId: left.chunkId,
        });
        navigation.closeSplit(leftPane);
        expect(useCommandContextStore().current).toEqual({
            area: 'scene',
            paneId: leftPane,
            chunkId: left.chunkId,
        });
        expect(
            useSelectionStore().getSelectedIds(
                { kind: 'scene', chunkId: left.chunkId },
                'message',
            ).size,
        ).toBe(1);
    });

    it('makes preview a command target without letting scene-local commands leak through', () => {
        const { navigation, right } = setupScenes();
        const selection = useSelectionStore();
        selection.select(
            { kind: 'scene', chunkId: right.chunkId },
            'message',
            [right.messages[0].messageId],
            false,
        );
        navigation.showPreview('template');
        expect(useCommandContextStore().current.area).toBe('preview');
        useCommandDispatcher().dispatch('delete');
        expect(
            useLogStore().findChunkById(right.chunkId)?.messages,
        ).toHaveLength(1);
    });
});
