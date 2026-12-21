import { computed, type Ref } from 'vue';
import { useTimeoutFn } from '@vueuse/core';

// 仅对输入框连续编辑防抖。值立即写回，匹配计算等到最后一次输入后再执行。
export function useMatchDebounce() {
    const { isPending, start, stop } = useTimeoutFn(() => {}, 300, {
        immediate: false,
    });
    function input(value: Ref<string>) {
        return computed({
            get: () => value.value,
            set(text: string) {
                if (text === value.value) return;
                start();
                value.value = text;
            },
        });
    }
    return { input, pending: isPending, flush: stop };
}
