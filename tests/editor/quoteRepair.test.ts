import { describe, expect, it } from 'vitest';
import { planQuoteRepair } from '@/editor/quoteRepair';

describe('quote repair', () => {
    it.each([
        ['他说：“明天见。', '他说：明天见。'],
        ['她来了。”', '她来了。'],
        ['““你好”””', '“‘你好’”'],
        ['他说：”走吧“。她答：“好。”', '他说：“走吧”。她答：“好。”'],
        ['”甲“，”乙“。', '“甲”，“乙”。'],
        ['“反向结尾“', '“反向结尾”'],
        ['”反向开头”', '“反向开头”'],
        ['”“', ''],
        ['他说：“好。””', '他说：“好。”'],
        ['“他只说了“等我”两个字。”', '“他只说了‘等我’两个字。”'],
        ['“外“中“内”中”外”', '“外‘中“内”中’外”'],
        ['“外‘中“内”中’外”', '“外‘中“内”中’外”'],
        ['“甲”“乙”', '“甲”“乙”'],
        ['"ok" 和 don’t', '"ok" 和 don’t'],
        ['🙂"走吧”\n“明天见"。', '🙂“走吧”\n“明天见”。'],
        ['“外“内’文”外””', '“外“内’文”外”'],
        ['“她说"你好"。”', '“她说‘你好’。”'],
        ['“跨\n行”', '“跨\n行”'],
    ])('%s → %s', (before, expected) => {
        const chars = before.split('');
        for (const { index, replacement } of planQuoteRepair(before)) {
            chars[index] = replacement;
        }
        expect(chars.join('')).toBe(expected);
        expect(planQuoteRepair(expected)).toEqual([]);
    });
});
