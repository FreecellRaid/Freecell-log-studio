import { describe, expect, it, vi } from 'vitest';
import type { DirectiveBinding, VNode } from 'vue';
import { vClickOutside } from '@/directives/clickOutside';

const outside = vi.hoisted(() => ({ register: vi.fn() }));
vi.mock('@vueuse/core', () => ({ onClickOutside: outside.register }));

describe('click outside directive', () => {
    it('keeps its listener across updates and calls the latest handler', () => {
        const stop = vi.fn();
        outside.register.mockReturnValue(stop);
        const element = {} as HTMLElement;
        const first = vi.fn();
        const latest = vi.fn();
        const binding = { value: first } as unknown as DirectiveBinding<
            (event: PointerEvent) => void
        >;
        const vnode = {} as VNode<Node, HTMLElement>;
        vClickOutside.mounted?.(element, binding, vnode, null);
        const listener = outside.register.mock.calls[0]![1];
        vClickOutside.updated?.(
            element,
            { ...binding, value: latest },
            vnode,
            vnode,
        );
        expect(outside.register).toHaveBeenCalledTimes(1);
        expect(stop).not.toHaveBeenCalled();
        const event = {} as PointerEvent;
        listener(event);
        expect(first).not.toHaveBeenCalled();
        expect(latest).toHaveBeenCalledWith(event);
        vClickOutside.unmounted?.(element, binding, vnode, null);
        expect(stop).toHaveBeenCalledTimes(1);
    });
});
