import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, ref } from 'vue';
import { useInlineEditorPlacement } from '@/composables/interaction/useInlineEditorPlacement';

const observers = vi.hoisted(() => ({ resize: vi.fn(), mutation: vi.fn() }));
vi.mock('@vueuse/core', () => ({
    useResizeObserver: observers.resize,
    useMutationObserver: observers.mutation,
}));

class ElementStub {
    scrollTop = 30;
    clientWidth = 600;
    clientHeight = 400;
    scrollBy = vi.fn();
    bounds = { top: 100, left: 30, height: 160 };
    getBoundingClientRect() {
        return this.bounds;
    }
}
let frames: Map<number, FrameRequestCallback>;
let nextFrame: number;
beforeEach(() => {
    frames = new Map();
    nextFrame = 0;
    observers.resize.mockReset();
    observers.mutation.mockReset();
    vi.stubGlobal('HTMLElement', ElementStub);
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
        frames.set(++nextFrame, callback);
        return nextFrame;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
});
afterEach(() => vi.unstubAllGlobals());
function flushFrame() {
    const callbacks = [...frames.values()];
    frames.clear();
    callbacks.forEach((callback) => callback(0));
}
function setup() {
    const host = new ElementStub();
    host.bounds = { top: 80, left: 20, height: 400 };
    const scroller = new ElementStub();
    const editor = new ElementStub();
    const scope = effectScope();
    const placement = scope.run(() =>
        useInlineEditorPlacement({
            container: ref(host as unknown as HTMLElement),
            scroller: ref({
                $el: scroller as unknown as HTMLElement,
                getItemOffset: () => 500,
                scrollToItem: vi.fn(),
                scrollToBottom: vi.fn(),
            }),
            editor: ref({ element: editor as unknown as HTMLElement }),
            messageId: ref('message'),
            index: ref(5),
        }),
    )!;
    return { placement, scroller, scope };
}
describe('stable inline editor placement', () => {
    it('positions from measured list offsets without needing a mounted message row and batches frame updates', () => {
        const { placement, scope } = setup();
        placement.schedule();
        placement.schedule();
        expect(frames.size).toBe(1);
        flushFrame();
        expect(placement.position.value).toEqual({
            top: '490px',
            left: '10px',
            width: '600px',
        });
        scope.stop();
    });
    it('updates the placeholder height when the stable editor resizes', () => {
        const { placement, scope } = setup();
        observers.resize.mock.calls[0]![1]();
        expect(placement.height.value).toBe(160);
        scope.stop();
        expect(frames.size).toBe(0);
    });
    it('routes wheel input over the overlay into the list while preserving browser zoom', () => {
        const { placement, scroller, scope } = setup();
        const preventDefault = vi.fn();
        placement.forwardWheel({
            ctrlKey: false,
            deltaMode: 1,
            deltaY: 2,
            deltaX: 0,
            preventDefault,
        } as unknown as WheelEvent);
        expect(preventDefault).toHaveBeenCalledOnce();
        expect(scroller.scrollBy).toHaveBeenCalledWith({ top: 32, left: 0 });
        scroller.scrollBy.mockClear();
        placement.forwardWheel({
            ctrlKey: true,
            preventDefault,
        } as unknown as WheelEvent);
        expect(scroller.scrollBy).not.toHaveBeenCalled();
        scope.stop();
    });
});
