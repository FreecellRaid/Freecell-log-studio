import {
    FolderOpen,
    Images,
    ListFilter,
    Palette,
    Search,
    TextInitial,
} from '@lucide/vue';
import type { LeftPanel } from '@/types/editorLayout';

export const leftSlots = [
    { name: 'chunkList', label: '场景', title: '场景列表', icon: FolderOpen },
    {
        name: 'coloring',
        label: '样式',
        title: '角色管理与样式规则',
        icon: Palette,
    },
    { name: 'search', label: '搜索', title: '搜索与筛选', icon: Search },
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

export const rightSlots = [
    { name: 'inspector', label: '详情', title: '消息详情', icon: ListFilter },
] as const;

export const panelSlots = [...leftSlots, ...rightSlots];
