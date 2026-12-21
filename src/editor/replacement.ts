import { planQuoteRepair, type QuoteEdit } from './quoteRepair';
import type { Message } from '@/types/log';

export interface ReplacementOptions {
    field: 'content' | 'note';
    mode: 'text' | 'whole' | 'quotes';
    regex: boolean;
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

export function compileReplacement(options: ReplacementOptions) {
    if (options.mode !== 'text' || !options.regex || !options.find)
        return { pattern: undefined, error: '' };
    try {
        return { pattern: new RegExp(options.find, 'g'), error: '' };
    } catch {
        return {
            pattern: undefined,
            error: '正则表达式无效，请检查括号、量词和转义字符。',
        };
    }
}

// 按匹配逐段生成结果，保留捕获组展开后的实际文本用于预览。
function expandReplacement(template: string, match: RegExpExecArray) {
    return template.replace(
        /\$(\$|&|`|'|\d{1,2}|<[^>]*>)/g,
        (token: string, key: string) => {
            if (key === '$') return '$';
            if (key === '&') return match[0];
            if (key === '`') return match.input.slice(0, match.index);
            if (key === "'")
                return match.input.slice(match.index + match[0].length);
            if (key.startsWith('<'))
                return match.groups
                    ? (match.groups[key.slice(1, -1)] ?? '')
                    : token;
            const index = Number(key);
            if (index > 0 && index < match.length) return match[index] ?? '';
            // $12 在只有第一组时表示第一组后跟字符 2。
            const first = Number(key[0]);
            if (key.length === 2 && first > 0 && first < match.length)
                return (match[first] ?? '') + key[1];
            return token;
        },
    );
}

function replaceRegex(
    before: string,
    pattern: RegExp,
    replacement: string,
    preview?: {
        before: ReplacementPreviewSegment[];
        after: ReplacementPreviewSegment[];
    },
) {
    let cursor = 0;
    let occurrences = 0;
    let after = '';
    function unchanged(end: number) {
        const text = before.slice(cursor, end);
        after += text;
        if (preview && text) {
            const segment = { text, changed: false };
            preview.before.push(segment);
            preview.after.push(segment);
        }
    }
    for (const match of before.matchAll(pattern)) {
        unchanged(match.index);
        const text = expandReplacement(replacement, match);
        after += text;
        preview?.before.push({ text: match[0], changed: true });
        preview?.after.push({ text, changed: true });
        cursor = match.index + match[0].length;
        occurrences++;
    }
    unchanged(before.length);
    return { after, occurrences };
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
    const { pattern, error } = compileReplacement(options);
    if (pattern) {
        const preview = { before: [], after: [] };
        replaceRegex(before, pattern, options.replacement, preview);
        return preview;
    }
    if (options.mode === 'whole' || !options.find || error) {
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
    const { pattern, error } = compileReplacement(options);
    if (error) return [];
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
        if (pattern) {
            const result = replaceRegex(before, pattern, options.replacement);
            return before === result.after
                ? []
                : [{ messageId: message.messageId, before, ...result }];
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
