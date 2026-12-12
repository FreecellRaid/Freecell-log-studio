import { getLogSource } from './sources/registry';
import type {
    DownloadProgress,
    DownloadStage,
    RemoteLogRequest,
} from './sources/types';
import { validateRemoteUrl } from './remoteLink';
import { decodeText } from './textDecoder';

export interface RemoteReadOptions {
    signal?: AbortSignal;
    fetch?: typeof fetch;
    onProgress?: (progress: DownloadProgress) => void;
    timeoutMs?: number;
    maxBytes?: number;
}

export async function readRemoteLog(
    request: RemoteLogRequest,
    options: RemoteReadOptions = {},
) {
    const source = getLogSource(request.source);
    const controller = new AbortController();
    const abort = () => controller.abort(options.signal?.reason);
    if (options.signal?.aborted) abort();
    else options.signal?.addEventListener('abort', abort, { once: true });
    let timedOut = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function resetIdleTimer() {
        clearTimeout(timer);
        timer = setTimeout(() => {
            timedOut = true;
            controller.abort();
        }, options.timeoutMs ?? 30000);
    }
    const maxBytes = options.maxBytes ?? 32 * 1024 * 1024;
    const readText = async (
        value: string,
        stage: DownloadStage = 'download',
    ): Promise<string> => {
        const limit = stage === 'metadata' ? 1024 * 1024 : maxBytes;
        const sizeError = () =>
            new Error(
                `${stage === 'metadata' ? '元信息' : '日志'}超过允许的下载大小（${limit.toLocaleString()} 字节）`,
            );
        options.onProgress?.({ stage, loaded: 0 });
        resetIdleTimer();
        controller.signal.throwIfAborted();
        const url = validateRemoteUrl(value);
        const response = await (options.fetch ?? globalThis.fetch)(url.href, {
            signal: controller.signal,
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
        });
        if (!response.ok)
            throw new Error(`日志下载失败（HTTP ${response.status}）`);
        if (response.url) validateRemoteUrl(response.url);
        const declaredSize = Number(response.headers.get('content-length'));
        if (declaredSize > limit) {
            await response.body?.cancel();
            throw sizeError();
        }
        if (!response.body) throw new Error('日志服务器未返回内容');
        let total =
            declaredSize > 0 && !response.headers.get('content-encoding')
                ? declaredSize
                : undefined;
        options.onProgress?.({ stage, loaded: 0, total });
        resetIdleTimer();
        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let size = 0;
        try {
            while (true) {
                controller.signal.throwIfAborted();
                const chunk = await reader.read();
                if (chunk.done) break;
                if (!chunk.value.byteLength) continue;
                resetIdleTimer();
                size += chunk.value.byteLength;
                if (size > limit) throw sizeError();
                if (total !== undefined && size > total) total = undefined;
                options.onProgress?.({ stage, loaded: size, total });
                chunks.push(chunk.value);
            }
        } catch (error) {
            await reader.cancel().catch(() => undefined);
            throw error;
        } finally {
            clearTimeout(timer);
            reader.releaseLock();
        }
        const bytes = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) {
            bytes.set(chunk, offset);
            offset += chunk.length;
        }
        return (await decodeText(bytes)).text;
    };
    try {
        const result = await source.load(request, {
            readText,
            signal: controller.signal,
            maxBytes,
        });
        controller.signal.throwIfAborted();
        if (!result.text.trim()) throw new Error('日志服务器返回了空日志');
        return result;
    } catch (error) {
        if (timedOut) throw new Error('日志下载超时，请重试');
        if (options.signal?.aborted) throw error;
        if (error instanceof TypeError)
            throw new Error('无法读取日志，请检查网络和日志服务器的跨域设置');
        throw error;
    } finally {
        clearTimeout(timer);
        options.signal?.removeEventListener('abort', abort);
    }
}
