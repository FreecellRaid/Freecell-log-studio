import type { DocxJob } from './exportDocx';
import { docxAdapter } from './adapters/docxAdapter';
import { createExportResourceContext } from './exportResources';

self.onmessage = async ({ data }: MessageEvent<DocxJob>) => {
    try {
        const blob = await docxAdapter(data.rows, data.format, {
            enableMarkdown: data.enableMarkdown,
            resources: createExportResourceContext(data.resources),
        });
        self.postMessage(blob);
    } catch (error) {
        self.postMessage(
            error instanceof Error ? error.message : 'DOCX 导出失败',
        );
    }
};
