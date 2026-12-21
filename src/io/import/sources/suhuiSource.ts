import type { LogSourceAdapter } from './types';

export class SuhuiDownloadError extends Error {
    readonly downloadUrl: string;

    constructor(downloadUrl: string) {
        super(
            '无法直接读取溯洄日志，可能受跨域限制。请下载原文，再选择下载的文件。',
        );
        this.downloadUrl = downloadUrl;
    }
}

export const suhuiSource: LogSourceAdapter = {
    id: 'suhui',
    async load({ id }, context) {
        if (!id || !/^[A-Za-z0-9+_/-]+={0,2}$/.test(id))
            throw new Error('溯洄日志标识无效');
        const url = 'https://dicelogger.s3-accelerate.amazonaws.com/' + id;
        let text: string;
        try {
            text = await context.readText(url);
        } catch (error) {
            if (error instanceof TypeError && !context.signal.aborted)
                throw new SuhuiDownloadError(url);
            throw error;
        }
        return {
            name: '溯洄日志',
            text,
            format: 'standard-adapter',
            source: { provider: 'suhui', id },
        };
    },
};
