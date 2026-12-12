import { shallowRef, toRaw } from 'vue';
import { useLogStore } from '@/stores/project/logStore';
import { useStyleStore } from '@/stores/project/styleStore';
import { useExportStore } from '@/stores/io/exportStore';
import { prepareExportResources } from '@/io/export/exportResources';
import { flattenLogToRows } from '@/io/export/flattener';
import { sanitizeProjectFilename } from '@/io/storage/project';
import {
    textAdapter,
    htmlAdapter,
    docAdapter,
} from '@/io/export/adapters/exportAdapters';
import type {
    ExportAdapterOptions,
    ExportFormat,
    ExportRow,
} from '@/types/export';

const docxController = shallowRef<AbortController>();

export function useExport() {
    const logStore = useLogStore();
    const styleStore = useStyleStore();
    const exportStore = useExportStore();

    function buildRows(): ExportRow[] {
        const { documents } = logStore;
        const { viewSettings, activeRules } = styleStore;

        return flattenLogToRows(
            toRaw(documents),
            toRaw(viewSettings),
            activeRules.map(toRaw),
        );
    }

    async function exportWithAdapter(
        adapter: (
            rows: ExportRow[],
            format: ExportFormat,
            options?: ExportAdapterOptions,
        ) => string | Blob | Promise<string | Blob>,
        format: ExportFormat,
        fileExtension: string,
        mimeType: string,
        signal?: AbortSignal,
    ) {
        signal?.throwIfAborted();
        const rows = buildRows();
        const snapshotFormat = { ...format };
        const enableMarkdown = styleStore.viewSettings.enableMarkdown;
        const rawFileName = logStore.projectName || 'export_log';
        const resources = await prepareExportResources(rows, { signal });
        const content = await adapter(rows, snapshotFormat, {
            enableMarkdown,
            resources,
        });
        signal?.throwIfAborted();
        const finalFileName = `${sanitizeProjectFilename(rawFileName)}${fileExtension}`;

        downloadFile(content, finalFileName, mimeType);
    }

    // ===== 对外接口 =====

    async function buildClipboardContent(
        format: ExportFormat = exportStore.activeFormat,
    ): Promise<{ text: string; html: string }> {
        const rows = buildRows();
        const snapshotFormat = { ...format };
        const enableMarkdown = styleStore.viewSettings.enableMarkdown;
        const resources = await prepareExportResources(rows);
        const options = { enableMarkdown, resources };
        const [text, html] = await Promise.all([
            textAdapter(rows, snapshotFormat, options),
            htmlAdapter(rows, snapshotFormat, options),
        ]);
        return { text, html };
    }

    const exportAsText = async (
        format: ExportFormat = exportStore.activeFormat,
    ) => {
        await exportWithAdapter(
            textAdapter,
            format,
            format.fileExtension || '.txt',
            'text/plain;charset=utf-8',
        );
    };

    const copyExportToClipboard = async (
        format: ExportFormat = exportStore.activeFormat,
    ) => {
        const content = await buildClipboardContent(format);
        await writeExportToClipboard(content);
    };

    const exportAsHtml = async (
        format: ExportFormat = exportStore.activeFormat,
    ) => {
        await exportWithAdapter(
            htmlAdapter,
            format,
            '.html',
            'text/html;charset=utf-8',
        );
    };

    const exportAsDoc = async (
        format: ExportFormat = exportStore.activeFormat,
    ) => {
        await exportWithAdapter(
            docAdapter,
            format,
            '.doc',
            'application/msword',
        );
    };

    const exportAsDocx = async (
        format: ExportFormat = exportStore.activeFormat,
    ) => {
        if (docxController.value) return;
        const controller = new AbortController();
        docxController.value = controller;
        try {
            const { exportDocx } = await import('@/io/export/exportDocx');
            await exportWithAdapter(
                (rows, snapshot, options) =>
                    exportDocx(rows, snapshot, options, controller.signal),
                format,
                '.docx',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                controller.signal,
            );
        } catch (error) {
            if (!controller.signal.aborted) throw error;
        } finally {
            docxController.value = undefined;
        }
    };

    return {
        exportAsText,
        exportAsHtml,
        exportAsDoc,
        exportAsDocx,
        docxController,
        copyExportToClipboard,
    };
}

async function writeExportToClipboard(content: { text: string; html: string }) {
    if (navigator.clipboard?.write && window.ClipboardItem) {
        await navigator.clipboard.write([
            new ClipboardItem({
                'text/plain': new Blob([content.text], {
                    type: 'text/plain',
                }),
                'text/html': new Blob([content.html], {
                    type: 'text/html',
                }),
            }),
        ]);
        return;
    }

    await writeTextToClipboard(content.text);
}

async function writeTextToClipboard(content: string) {
    if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(content);
        return;
    }

    const textarea = document.createElement('textarea');
    textarea.value = content;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';

    document.body.appendChild(textarea);
    textarea.select();

    try {
        const copied = document.execCommand('copy');
        if (!copied) {
            throw new Error('复制失败');
        }
    } finally {
        document.body.removeChild(textarea);
    }
}

function downloadFile(
    content: string | Blob,
    filename: string,
    mimeType: string = 'text/plain;charset=utf-8',
) {
    // 兼容判断：如果已经是 Blob 就直接用，否则包装成 Blob
    const blob =
        content instanceof Blob
            ? content
            : new Blob([content], { type: mimeType });

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 0);
}
