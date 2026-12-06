import { FolderOpen, Images, Palette, Search, TextInitial } from '@lucide/vue';
import type { LeftPanel } from '@/types/editorLayout';

export const leftSlots = [
    { name: 'chunkList', label: '场景', title: '文件列表', icon: FolderOpen },
    { name: 'coloring', label: '样式', title: '样式', icon: Palette },
    { name: 'search', label: '搜索', title: '搜索过滤', icon: Search },
    {
        name: 'exportFormat',
        label: '模板',
        title: '导出模板',
        icon: TextInitial,
    },
    { name: 'resources', label: '资源', title: '资源管理', icon: Images },
] as const satisfies readonly {
    name: LeftPanel;
    label: string;
    title: string;
    icon: typeof Search;
}[];

export const rightSlots = [{ name: 'inspector', title: '消息详情' }] as const;

export type RightPanel = (typeof rightSlots)[number]['name'];
