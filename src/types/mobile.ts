export type MobileSheetName = 'message' | null;

export type MobileBottomPanelName =
    | 'chunkList'
    | 'coloring'
    | 'resources'
    | 'search'
    | 'exportFormat';

export type MobileOverlay =
    | { kind: 'leftDrawer' }
    | { kind: 'sheet'; sheet: Exclude<MobileSheetName, null> }
    | null;
