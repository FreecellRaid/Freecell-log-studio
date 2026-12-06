export type MobileSheetName = 'message' | null;

export type MobileOverlay =
    | { kind: 'leftDrawer' }
    | { kind: 'sheet'; sheet: Exclude<MobileSheetName, null> }
    | null;
