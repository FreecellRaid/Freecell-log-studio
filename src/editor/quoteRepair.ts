// 所有位置都是原文中的 UTF-16 偏移，预览与写回使用同一份修改
export interface QuoteEdit {
    index: number;
    replacement: string;
}

// 已配对的中文单引号划分独立的引用范围，避免将三级引用当成二级引用
function singleQuotePairs(text: string) {
    const pairs = new Map<number, number>();
    const opens: number[] = [];
    for (const match of text.matchAll(/[‘’]/g)) {
        const index = match.index;
        if (match[0] === '‘') opens.push(index);
        else {
            const open = opens.pop();
            if (open !== undefined) pairs.set(open, index);
        }
    }
    return pairs;
}

interface QuoteScope {
    positions: number[];
    looseSingle: boolean;
}

function repairDoubleQuotes(
    text: string,
    { positions, looseSingle }: QuoteScope,
    edits: QuoteEdit[],
) {
    const pairs = new Map<number, number>();
    const opens: number[] = [];
    const unmatched: number[] = [];
    for (let offset = 0; offset < positions.length; offset++) {
        const index = positions[offset];
        const top = opens.at(-1);
        const next = positions[offset + 1];
        const quote = text[index];
        // 连续几段方向颠倒的对话中，先关闭本段，避免跨过句间标点配对。
        if (
            top === undefined &&
            quote === '”' &&
            next !== undefined &&
            text[next] === '“' &&
            /[\s，。！？、；：,.!?;:）)]/u.test(text[next + 1] ?? ' ') &&
            /[^\s\p{P}]/u.test(text.slice(index + 1, next))
        ) {
            pairs.set(index, next);
            offset++;
            continue;
        }
        // 直引号优先与直引号配对，也允许与中文引号混用
        const opensStraight =
            quote === '"' &&
            (top === undefined ||
                (text[top] !== '"' &&
                    next !== undefined &&
                    text[next] === '"'));
        if (quote === '“' || opensStraight) {
            opens.push(index);
        } else if (top !== undefined) {
            pairs.set(opens.pop()!, index);
        } else {
            unmatched.push(index);
        }
    }

    // 原方向能配上的优先。剩余符号按原文顺序尝试修正方向，
    // 避免把相邻的多余引号或只隔了空白、标点的残余误判成一段引文
    let pending: number | undefined;
    for (const index of [...unmatched, ...opens]) {
        if (
            pending !== undefined &&
            /[^\s\p{P}]/u.test(text.slice(pending + 1, index))
        ) {
            pairs.set(pending, index);
            pending = undefined;
        } else {
            pending = index;
        }
    }
    const active: { end: number; close: string }[] = [];
    for (const index of positions) {
        const end = pairs.get(index);
        const parent = active.at(-1);
        let replacement = '';
        if (end !== undefined) {
            // 单引号范围中的首对双引号独立从双引号开始。
            const inner =
                !looseSingle && parent !== undefined && parent.close !== '’';
            const straight =
                !parent && text[index] === '"' && text[end] === '"';
            replacement = inner ? '‘' : straight ? '"' : '“';
            active.push({ end, close: inner ? '’' : straight ? '"' : '”' });
        } else if (parent?.end === index) {
            replacement = active.pop()!.close;
        }
        if (replacement !== text[index]) edits.push({ index, replacement });
    }
}

export function planQuoteRepair(text: string): QuoteEdit[] {
    const singles = singleQuotePairs(text);
    const ends = new Set(singles.values());
    const groups: QuoteScope[] = [{ positions: [], looseSingle: false }];
    const edits: QuoteEdit[] = [];
    for (const match of text.matchAll(/[“”"‘’]/g)) {
        const index = match.index;
        if (singles.has(index))
            groups.push({ positions: [], looseSingle: false });
        else if (ends.has(index))
            repairDoubleQuotes(text, groups.pop()!, edits);
        else if (match[0] !== '‘' && match[0] !== '’') {
            groups.at(-1)!.positions.push(index);
        } else {
            // 避免新生成的嵌套单引号和原文中落单的单引号重新配对
            groups.at(-1)!.looseSingle = true;
        }
    }
    repairDoubleQuotes(text, groups[0]!, edits);

    return edits.sort((a, b) => a.index - b.index);
}
