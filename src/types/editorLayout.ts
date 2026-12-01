export type LeftPanel =
    | 'chunkList'
    | 'search'
    | 'resources'
    | 'exportFormat'
    | 'coloring';
export type DialogName = 'remoteImport' | 'imageInsert' | 'replace';
export type WorkspaceView =
    | { kind: 'empty' }
    | { kind: 'scene'; chunkId: string }
    | { kind: 'help' }
    | { kind: 'preview'; formatId: string };
export interface WorkspacePane {
    paneId: string;
    view: WorkspaceView;
}
export type PaneDirection = 'horizontal' | 'vertical';
