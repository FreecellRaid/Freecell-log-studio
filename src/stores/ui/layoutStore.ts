import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { useLocalStorage } from '@vueuse/core';
import { leftSlots, rightSlots } from '@/components/panels/panelSlots';
import type { DockPanel, DockSide } from '@/types/editorLayout';

const sides = ['left', 'right'] as const;
type Placement = Record<DockSide, DockPanel[]>;
const defaults: Placement = {
    left: leftSlots.map((item) => item.name),
    right: rightSlots.map((item) => item.name),
};

function readPlacement(raw: string): Placement {
    const stored = JSON.parse(raw);
    const known = new Set([...defaults.left, ...defaults.right]);
    const result: Placement = { left: [], right: [] };
    for (const side of sides) {
        if (!Array.isArray(stored?.[side])) return defaults;
        for (const panel of stored[side]) {
            if (known.delete(panel)) result[side].push(panel);
        }
    }
    for (const side of sides)
        result[side].push(
            ...defaults[side].filter((panel) => known.has(panel)),
        );
    return result;
}

export const useLayoutStore = defineStore('layout', () => {
    const desktopPlacement = useLocalStorage<Placement>(
        'freecell-log-studio.ui.panelPlacement',
        defaults,
        {
            serializer: { read: readPlacement, write: JSON.stringify },
        },
    );
    const mobile = ref(false);
    const placement = computed(() =>
        mobile.value ? defaults : desktopPlacement.value,
    );
    function createState() {
        return {
            active: { left: 'chunkList', right: 'inspector' } as Record<
                DockSide,
                DockPanel
            >,
            visible: { left: false, right: false },
        };
    }
    const desktopState = ref(createState());
    const mobileState = ref(createState());
    const state = computed(() =>
        mobile.value ? mobileState.value : desktopState.value,
    );
    function active(side: DockSide) {
        const list = placement.value[side];
        return list.includes(state.value.active[side])
            ? state.value.active[side]
            : list[0];
    }
    function visible(side: DockSide) {
        return !!active(side) && state.value.visible[side];
    }
    function sideOf(panel: DockPanel): DockSide {
        return placement.value.left.includes(panel) ? 'left' : 'right';
    }
    let initialized = false;
    function initialize(isMobile: boolean) {
        if (initialized) return;
        initialized = true;
        mobile.value = isMobile;
        desktopState.value.visible.left = true;
    }
    const dragging = ref<DockPanel | null>(null);
    function setMobile(value: boolean) {
        dragging.value = null;
        mobile.value = value;
    }
    function selectPanel(panel: DockPanel) {
        state.value.active[sideOf(panel)] = panel;
    }
    function openPanel(panel = active('left')) {
        if (!panel) return;
        selectPanel(panel);
        state.value.visible[sideOf(panel)] = true;
    }
    function closeSide(side: DockSide) {
        state.value.visible[side] = false;
    }
    function movePanel(panel: DockPanel, destination: DockSide, index: number) {
        if (mobile.value) return;
        const lists = desktopPlacement.value;
        const source = sideOf(panel);
        const next = {
            left: lists.left.filter((id) => id !== panel),
            right: lists.right.filter((id) => id !== panel),
        };
        const insertion = lists[destination]
            .slice(0, index)
            .filter((id) => id !== panel).length;
        next[destination].splice(insertion, 0, panel);
        desktopPlacement.value = next;
        if (!next[source].length) closeSide(source);
        openPanel(panel);
    }
    function toggleRight() {
        if (visible('right')) closeSide('right');
        else {
            const panel = active('right');
            if (panel) openPanel(panel);
        }
    }
    return {
        placement,
        dragging,
        movePanel,
        active,
        visible,
        sideOf,
        closeSide,
        setMobile,
        sidebarOpen: computed(() => visible('left')),
        activePanel: computed(() => active('left')),
        rightPanel: computed(() => active('right')),
        inspectorOpen: computed(() => visible('right')),
        initialize,
        selectPanel,
        openPanel,
        closePanel: () => closeSide('left'),
        togglePanel: () => (visible('left') ? closeSide('left') : openPanel()),
        openInspector: () => openPanel('inspector'),
        closeInspector: () => closeSide(sideOf('inspector')),
        toggleInspector: toggleRight,
    };
});
