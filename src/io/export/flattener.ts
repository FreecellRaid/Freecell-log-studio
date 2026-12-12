import type { LogDocument, Message } from '@/types/log';
import type { ViewSettings, StyleRule } from '@/types/style';
import type { ExportRow, ExportStyle } from '@/types/export';
import { computeStyleForMessage } from '@/editor/styleEngine';
import { normalizeExportContentNewlines } from './templateParser';
import { formatDate } from '@/utils/date';
import type { CSSProperties } from 'vue';

//将 Web 端的 CSSProperties 转换为导出通用的抽象 ExportStyle
function mapCssToExportStyle(css: CSSProperties): ExportStyle {
    const style: ExportStyle = {};

    if (css.color) style.color = css.color as string;

    // 预留的一些其他样式接口
    if (css.fontWeight) {
        style.bold =
            css.fontWeight === 'bold' ||
            (typeof css.fontWeight === 'number' && css.fontWeight > 500);
    }

    if (css.fontStyle === 'italic') {
        style.italic = true;
    }

    return style;
}

/**
 * 核心转换函数：将嵌套的文档结构展平为线性的导出行
 * @param documents 原始文档数组
 * @param viewSettings 当前的视图过滤设置
 * @param activeRules 当前启用的染色规则
 */
export function flattenLogToRows(
    documents: LogDocument[],
    viewSettings: ViewSettings,
    activeRules: StyleRule[],
): ExportRow[] {
    const rows: ExportRow[] = [];

    // 仅在所有规则都依赖同一身份字段时复用结果，仍由样式引擎处理子串和优先级。
    const identityKey = (['playerName', 'account'] as const).find((key) =>
        activeRules.every((rule) =>
            Object.keys(rule.filter).every((field) => field === key),
        ),
    );
    const styles = new Map<string, ReturnType<typeof computeStyleForMessage>>();

    documents.forEach((doc) => {
        rows.push({
            type: 'documentSeparator',
            content: doc.docName || '未命名文档',
        });

        doc.chunks.forEach((chunk) => {
            rows.push({
                type: 'chunkSeparator',
                content: chunk.chunkName || '未命名分块',
            });

            chunk.messages.forEach((msg: Message) => {
                if (msg.isOoc && viewSettings.hideOoc) return;
                if (msg.isCommand && viewSettings.hideCommand) return;
                const identity = identityKey && msg[identityKey];
                let computed =
                    identity === undefined ? undefined : styles.get(identity);
                if (!computed) {
                    computed = computeStyleForMessage(msg, activeRules);
                    if (identity !== undefined) styles.set(identity, computed);
                }

                const context = {
                    playerName: msg.playerName,
                    account: msg.account,
                    time: formatDate(msg.time),
                    nameStyle: mapCssToExportStyle(computed.nameStyle),
                    contentStyle: mapCssToExportStyle(computed.contentStyle),
                };
                // 纯图片消息不额外生成空正文行；空文本消息保留原有行为。
                if (msg.content || !msg.images?.length)
                    rows.push({
                        ...context,
                        type: 'message',
                        content: normalizeExportContentNewlines(msg.content),
                    });
                for (const image of msg.images ?? [])
                    rows.push({
                        ...context,
                        type: 'image',
                        image: { ...image },
                    });
            });
        });
    });

    return rows;
}
