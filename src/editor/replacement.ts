import { planQuoteRepair, type QuoteEdit } from './quoteRepair';
import type { Message } from '@/types/log';

export interface ReplacementOptions {
    field: 'content' | 'note';
    mode: 'text' | 'whole' | 'quotes';
    find: string;
    replacement: string;
}

export interface ReplacementChange {
    messageId: string;
    before: string;
    after: string;
    occurrences: number;
    quoteEdits?: QuoteEdit[];
}

export interface ReplacementPreviewSegment {
    text: string;
    changed: boolean;
}

export function buildReplacementPreview(
    before: string,
    options: ReplacementOptions,
    quoteEdits?: QuoteEdit[],
): { before: ReplacementPreviewSegment[]; after: ReplacementPreviewSegment[] } {
    if (options.mode === 'quotes') {
        const original: ReplacementPreviewSegment[] = [];
        const replaced: ReplacementPreviewSegment[] = [];
        let cursor = 0;
        function appendUnchanged(end: number) {
            if (end === cursor) return;
            const segment = { text: before.slice(cursor, end), changed: false };
            original.push(segment);
            replaced.push(segment);
        }
        for (const { index, replacement } of quoteEdits ??
            planQuoteRepair(before)) {
            appendUnchanged(index);
            original.push({ text: before[index]!, changed: true });
            replaced.push({ text: replacement, changed: true });
            cursor = index + 1;
        }
        appendUnchanged(before.length);
        return { before: original, after: replaced };
    }
    if (options.mode === 'whole' || !options.find) {
        return {
            before: [{ text: before, changed: false }],
            after: [
                {
                    text:
                        options.mode === 'whole' ? options.replacement : before,
                    changed: false,
                },
            ],
        };
    }
    const original: ReplacementPreviewSegment[] = [];
    const replaced: ReplacementPreviewSegment[] = [];
    before.split(options.find).forEach((text, index) => {
        if (index > 0) {
            original.push({ text: options.find, changed: true });
            replaced.push({ text: options.replacement, changed: true });
        }
        if (text) {
            original.push({ text, changed: false });
            replaced.push({ text, changed: false });
        }
    });
    return { before: original, after: replaced };
}

// 普通文字按字面量、区分大小写匹配；保留空格、换行和 $ 等字符。
export function planReplacement(
    messages: Message[],
    options: ReplacementOptions,
): ReplacementChange[] {
    if (options.mode === 'text' && !options.find) return [];
    return messages.flatMap((message) => {
        const before = message[options.field] ?? '';
        if (options.mode === 'quotes') {
            const quoteEdits = planQuoteRepair(before);
            if (!quoteEdits.length) return [];
            const characters = before.split('');
            for (const { index, replacement } of quoteEdits)
                characters[index] = replacement;
            return [
                {
                    messageId: message.messageId,
                    before,
                    after: characters.join(''),
                    occurrences: quoteEdits.length,
                    quoteEdits,
                },
            ];
        }
        const parts = options.mode === 'text' ? before.split(options.find) : [];
        const after =
            options.mode === 'whole'
                ? options.replacement
                : parts.join(options.replacement);
        return before === after
            ? []
            : [
                  {
                      messageId: message.messageId,
                      before,
                      after,
                      occurrences:
                          options.mode === 'whole' ? 1 : parts.length - 1,
                  },
              ];
    });
}
