import type { ImportTextEntry } from '@/types/import';

export interface RemoteLogRequest {
    source: string;
    id?: string;
    url?: string;
    format?: string;
    password?: string;
}

export type DownloadStage = 'metadata' | 'download';

export interface DownloadProgress {
    stage: DownloadStage;
    loaded: number;
    total?: number;
}

export interface RemoteSourceContext {
    signal: AbortSignal;
    maxBytes: number;
    readText: (url: string, stage?: DownloadStage) => Promise<string>;
}

export interface LogSourceAdapter {
    id: string;
    load: (
        request: RemoteLogRequest,
        context: RemoteSourceContext,
    ) => Promise<ImportTextEntry>;
}
