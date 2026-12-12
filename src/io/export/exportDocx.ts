import DocxWorker from './docx.worker?worker&inline';
import type {
    ExportAdapterOptions,
    ExportFormat,
    ExportResource,
    ExportRow,
} from '@/types/export';

export interface DocxJob {
    rows: ExportRow[];
    format: ExportFormat;
    enableMarkdown?: boolean;
    resources: ExportResource[];
}

export async function exportDocx(
    rows: ExportRow[],
    format: ExportFormat,
    options: ExportAdapterOptions = {},
    signal?: AbortSignal,
): Promise<Blob> {
    signal?.throwIfAborted();
    const resources = Array.from(options.resources?.resources.values() ?? []);
    if (
        typeof Worker === 'undefined' ||
        (resources.some((resource) => resource.blob) &&
            (typeof OffscreenCanvas === 'undefined' ||
                typeof createImageBitmap === 'undefined'))
    ) {
        const { docxAdapter } = await import('./adapters/docxAdapter');
        return docxAdapter(rows, format, options);
    }
    const worker = new DocxWorker();
    let onAbort: (() => void) | undefined;
    try {
        return await new Promise<Blob>((resolve, reject) => {
            onAbort = () => reject(signal?.reason);
            signal?.addEventListener('abort', onAbort, { once: true });
            worker.onmessage = ({ data }: MessageEvent<Blob | string>) =>
                typeof data === 'string'
                    ? reject(new Error(data))
                    : resolve(data);
            worker.onerror = (event) =>
                reject(new Error(event.message || 'DOCX 导出失败'));
            worker.onmessageerror = () =>
                reject(new Error('无法读取 DOCX 导出结果'));
            worker.postMessage({
                rows,
                format,
                enableMarkdown: options.enableMarkdown,
                resources,
            } satisfies DocxJob);
        });
    } finally {
        if (onAbort) signal?.removeEventListener('abort', onAbort);
        worker.terminate();
    }
}
