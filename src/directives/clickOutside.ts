import type { ObjectDirective } from 'vue';
import { onClickOutside } from '@vueuse/core';

type ClickOutsideHandler = (event: PointerEvent) => void;

const clickOutsideStates = new WeakMap<
    HTMLElement,
    { handler: ClickOutsideHandler; stop: () => void }
>();

export const vClickOutside: ObjectDirective<HTMLElement, ClickOutsideHandler> =
    {
        mounted(el, binding) {
            const state = {
                handler: binding.value,
                stop: () => {},
            };
            state.stop = onClickOutside(el, (event) => state.handler(event));
            clickOutsideStates.set(el, state);
        },
        updated(el, binding) {
            const state = clickOutsideStates.get(el);
            if (state) state.handler = binding.value;
        },
        unmounted(el) {
            clickOutsideStates.get(el)?.stop();
            clickOutsideStates.delete(el);
        },
    };
