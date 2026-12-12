import type {
    ExportAdapterOptions,
    ExportFormat,
    ExportRow,
    ExportStyle,
} from '@/types/export';
import {
    createImageSourceResolver,
    type ImageExportSegment,
} from './imageSources';
import { DEFAULT_IMAGE_PLACEHOLDER } from '@/types/export';
import { renderMarkdownToHtml } from '@/editor/markdown';
import {
    renderExportBlocks,
    type RenderedExportSegment,
} from '../exportRender';

// ===== TEXT ADAPTER =====

type ImageSourceResolver = ReturnType<typeof createImageSourceResolver>;
async function renderSegmentsToText(
    segments: RenderedExportSegment[],
    resolveImage: ImageSourceResolver,
): Promise<string> {
    let text = '';
    for (const segment of segments) {
        if (segment.type === 'image') text += await resolveImage(segment);
        else if (segment.type === 'newline') text += '\n';
        else if (segment.type === 'tab') text += '\t';
        else text += segment.value;
    }
    return text;
}

// 定期交还事件循环，使浏览器能处理输入和绘制。
async function yieldToBrowser() {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

export async function textAdapter(
    rows: ExportRow[],
    format: ExportFormat,
    options: ExportAdapterOptions = {},
): Promise<string> {
    const resolveImage = createImageSourceResolver(options.resources);
    const parts: string[] = [];
    let start = performance.now();
    for (const block of renderExportBlocks(rows, format, options.resources)) {
        if (performance.now() - start >= 12) {
            await yieldToBrowser();
            start = performance.now();
        }
        if (block.type !== 'image')
            parts.push(block.plainText, block.trailingPlainText);
        else
            parts.push(
                await renderSegmentsToText(block.segments, resolveImage),
                await renderSegmentsToText(
                    block.trailingSegments,
                    resolveImage,
                ),
            );
    }
    return parts.join('');
}

// ===== HTML ADAPTER =====

function styleToCss(style?: ExportStyle): string {
    if (!style) return '';
    const css: string[] = [];
    if (style.color) css.push(`color: ${style.color}`);
    if (style.bold) css.push('font-weight: bold');
    if (style.italic) css.push('font-style: italic');
    return css.join('; ');
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function renderSegmentToHtml(segment: RenderedExportSegment): string {
    if (segment.type === 'newline') {
        return '<br/>';
    }

    if (segment.type === 'tab') {
        return '<span>&#9;</span>';
    }

    const escapedValue = escapeHtml(segment.value);
    const css = styleToCss(segment.style);

    return css
        ? `<span style="${escapeHtml(css)}">${escapedValue}</span>`
        : escapedValue;
}

async function renderSegmentsToHtmlWithOptions(
    segments: RenderedExportSegment[],
    options: ExportAdapterOptions,
    resolveImage: ImageSourceResolver,
): Promise<string> {
    let output = '';
    for (const segment of segments) {
        if (segment.type === 'image') {
            output += await renderImageToHtml(segment, resolveImage);
        } else if (segment.type === 'content' && options.enableMarkdown) {
            const css = styleToCss(segment.style);
            const styleAttribute = css ? ` style="${escapeHtml(css)}"` : '';
            const html = renderMarkdownToHtml(segment.value).trimEnd();
            const inlineMatch = html.match(/^<p>([\s\S]*)<\/p>$/);
            output += inlineMatch
                ? `<span class="markdown-content"${styleAttribute}>${inlineMatch[1]}</span>`
                : `<div class="markdown-content"${styleAttribute}>${html}</div>`;
        } else {
            output += renderSegmentToHtml(segment);
        }
    }
    return output;
}

async function renderImageToHtml(
    segment: ImageExportSegment,
    resolveImage: ImageSourceResolver,
): Promise<string> {
    const source = await resolveImage(segment);
    if (source === DEFAULT_IMAGE_PLACEHOLDER) return escapeHtml(source);
    // 属性独立转义，imageUrl token 仍按普通文本处理，不生成图片标签。
    const resource = segment.resource;
    const dimension = (value?: number) =>
        value && Number.isFinite(value) && value > 0
            ? Math.round(value)
            : undefined;
    const width = dimension(resource?.width);
    const height = dimension(resource?.height);
    const size = `${width ? ` width="${width}"` : ''}${height ? ` height="${height}"` : ''}`;
    return `<img class="export-image" src="${escapeHtml(source)}" alt="${escapeHtml(segment.imageName || DEFAULT_IMAGE_PLACEHOLDER)}"${size} style="max-width:100%;height:auto;vertical-align:top"/>`;
}

async function renderHtmlBody(
    rows: ExportRow[],
    format: ExportFormat,
    options: ExportAdapterOptions = {},
): Promise<string> {
    const parts: string[] = [];
    const resolveImage = createImageSourceResolver(options.resources);
    let start = performance.now();
    for (const block of renderExportBlocks(rows, format, options.resources)) {
        if (performance.now() - start >= 12) {
            await yieldToBrowser();
            start = performance.now();
        }
        const htmlContent =
            (await renderSegmentsToHtmlWithOptions(
                block.segments,
                options,
                resolveImage,
            )) +
            (await renderSegmentsToHtmlWithOptions(
                block.trailingSegments,
                options,
                resolveImage,
            ));

        if (block.type === 'documentSeparator')
            parts.push(`<div class="doc"><h3>${htmlContent}</h3></div>`);
        else if (block.type === 'chunkSeparator')
            parts.push(`<div class="chunk"><h4>${htmlContent}</h4></div>`);
        else parts.push(`<div class="msg">${htmlContent}</div>`);
    }
    return parts.join('\n');
}

export async function htmlAdapter(
    rows: ExportRow[],
    format: ExportFormat,
    options: ExportAdapterOptions = {},
): Promise<string> {
    const body = await renderHtmlBody(rows, format, options);

    return `<!DOCTYPE html>
    <html><head><meta charset="utf-8">
    <style>
    body{
    white-space:pre-wrap;
    font-family:sans-serif;
    padding:20px}
    .msg{margin-bottom:8px}
    .markdown-content{white-space:normal}
    .markdown-content>:first-child{margin-top:0}
    .markdown-content>:last-child{margin-bottom:0}
    .markdown-content pre,.markdown-content table{overflow-x:auto}
    .markdown-content table{border-collapse:collapse}
    .markdown-content th,.markdown-content td{border:1px solid #ddd;padding:4px 8px}
    .doc{text-align:center}
    </style>
    </head>
    <body>${body}</body>
    </html>`;
}

// ===== DOC ADAPTER (Word 兼容 HTML) =====

export async function docAdapter(
    rows: ExportRow[],
    format: ExportFormat,
    options: ExportAdapterOptions = {},
): Promise<string> {
    const body = await renderHtmlBody(rows, format, options);
    // 复用 HTML Adapter，但添加特定的 Word 命名空间
    return `\ufeff<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"></head><body>${body}</body></html>`;
}
