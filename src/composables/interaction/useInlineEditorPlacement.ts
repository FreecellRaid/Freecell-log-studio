import { computed, onScopeDispose, ref, watch, type Ref } from 'vue';
import { useMutationObserver, useResizeObserver } from '@vueuse/core';

export interface MessageScroller {
    $el?: Element;
    scrollToItem: (index: number, options?: { offset: number }) => void;
    scrollToBottom: () => void;
    getItemOffset: (index: number) => number;
}

// 编辑器始终是列表的兄弟节点；这里只更新几何信息，不移动或重新挂载输入框
export function useInlineEditorPlacement(options: {
    container: Ref<HTMLElement | null>;
    scroller: Ref<MessageScroller | null>;
    before?: Ref<HTMLElement | null>;
    editor: Ref<{ element: HTMLElement | null } | null>;
    messageId: Ref<string | null>;
    index: Ref<number>;
}) {
    const height = ref(0);
    const position = ref({ top: '0px', left: '0px', width: '100%' });
    const scrollerElement = computed(() => {
        const element = options.scroller.value?.$el;
        return element instanceof HTMLElement ? element : null;
    });
    const editorElement = computed(() => options.editor.value?.element ?? null);
    let frame: number | null = null;
    function update() {
        frame = null;
        const container = options.container.value;
        const scroller = scrollerElement.value;
        if (
            !container ||
            !scroller ||
            !options.messageId.value ||
            options.index.value < 0
        )
            return;
        const host = container.getBoundingClientRect();
        const bounds = scroller.getBoundingClientRect();
        const offset =
            options.scroller.value?.getItemOffset(options.index.value) ?? 0;
        position.value = {
            top: `${bounds.top - host.top + (options.before?.value?.offsetHeight ?? 0) + offset - scroller.scrollTop}px`,
            left: `${bounds.left - host.left}px`,
            width: `${scroller.clientWidth}px`,
        };
    }
    function schedule() {
        if (!options.messageId.value || options.index.value < 0) return;
        if (frame === null) frame = requestAnimationFrame(update);
    }
    function forwardWheel(event: WheelEvent) {
        const scroller = scrollerElement.value;
        if (!scroller || event.ctrlKey) return;
        event.preventDefault();
        const unit =
            event.deltaMode === 1
                ? 16
                : event.deltaMode === 2
                  ? scroller.clientHeight
                  : 1;
        scroller.scrollBy({
            top: event.deltaY * unit,
            left: event.deltaX * unit,
        });
    }
    useResizeObserver(editorElement, () => {
        const next = editorElement.value?.getBoundingClientRect().height ?? 0;
        if (next > 0) height.value = next;
        schedule();
    });
    useResizeObserver(options.container, schedule);
    useResizeObserver(scrollerElement, schedule);
    // 包括测量后的位置修正、池排序与回收，不依赖消息节点持续存在
    useMutationObserver(scrollerElement, schedule, {
        attributes: true,
        childList: true,
        subtree: true,
    });
    watch([options.messageId, options.index], schedule, { flush: 'post' });
    onScopeDispose(() => {
        if (frame !== null) cancelAnimationFrame(frame);
    });
    return { height, position, schedule, forwardWheel };
}
