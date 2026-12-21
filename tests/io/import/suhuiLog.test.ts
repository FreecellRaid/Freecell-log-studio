import { describe, expect, it, vi } from 'vitest';
import { resolveRemoteInput } from '@/io/import/remoteLink';
import { readRemoteLog } from '@/io/import/remoteReader';
import { importFiles } from '@/io/import/importService';

const painter = 'https://logpainter.kokona.tech/?s3=';
const request = resolveRemoteInput(painter + 'ab+c%2Fd==');
const downloadUrl = 'https://dicelogger.s3-accelerate.amazonaws.com/ab+c/d==';

describe('溯洄日志', () => {
    it('保留加号并从固定存储桶读取单条标准消息', async () => {
        expect(request).toEqual({ source: 'suhui', id: 'ab+c/d==' });
        const fetch = vi.fn(
            async () =>
                new Response(
                    '玩家(12345) 2025-01-02 03:04:05\r\n第一行\r\n第二行\r\n',
                ),
        );
        const entry = await readRemoteLog(request, { fetch });
        expect(fetch).toHaveBeenCalledWith(downloadUrl, expect.anything());
        const [doc] = await importFiles([entry]);
        expect(doc.source).toEqual({ provider: 'suhui', id: request.id });
        expect(doc.chunks[0].messages[0]).toMatchObject({
            playerName: '玩家',
            account: '12345',
            content: '第一行\n第二行',
        });
    });
    it('跨域失败时提供原文地址，HTTP 错误保留状态码', async () => {
        await expect(
            readRemoteLog(request, {
                fetch: vi.fn().mockRejectedValue(new TypeError()),
            }),
        ).rejects.toMatchObject({ downloadUrl });
        await expect(
            readRemoteLog(request, {
                fetch: async () => new Response(null, { status: 403 }),
            }),
        ).rejects.toThrow('403');
    });
    it('拒绝空值、重复参数和路径穿越', async () => {
        expect(() => resolveRemoteInput(painter)).toThrow('s3');
        expect(() => resolveRemoteInput(painter + 'a&s3=b')).toThrow('s3');
        const fetch = vi.fn();
        await expect(
            readRemoteLog({ source: 'suhui', id: '../test' }, { fetch }),
        ).rejects.toThrow('标识');
        expect(fetch).not.toHaveBeenCalled();
    });
});
