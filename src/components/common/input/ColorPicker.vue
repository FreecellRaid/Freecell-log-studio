<template>
    <span ref="rootRef" class="color-picker" :class="$attrs.class">
        <PopoverRoot v-model:open="isOpen">
            <PopoverTrigger
                v-bind="{ ...$attrs, class: undefined }"
                class="color-picker-trigger"
                :disabled="disabled"
                :aria-label="`${label}：${hexValue}`"
                :title="`${label}：${hexValue}`"
                :style="{ backgroundColor: hexValue }"
                @click.stop
            />
            <PopoverPortal v-if="portalTarget" :to="portalTarget">
                <PopoverContent
                    class="color-picker-content"
                    :aria-label="label"
                    align="end"
                    :side-offset="6"
                    :collision-padding="8"
                    @click.stop
                >
                    <ColorAreaRoot
                        v-slot="{ style }"
                        :key="areaVersion"
                        :model-value="color"
                        color-space="hsb"
                        x-channel="saturation"
                        y-channel="brightness"
                        @update:color="updateColor"
                    >
                        <ColorAreaArea class="color-picker-area" :style="style">
                            <ColorAreaThumb
                                class="color-picker-thumb"
                                aria-label="饱和度和亮度"
                                :style="{ backgroundColor: hexValue }"
                            />
                        </ColorAreaArea>
                    </ColorAreaRoot>
                    <ColorSliderRoot
                        :model-value="color"
                        channel="hue"
                        class="color-picker-slider"
                        @update:color="updateHue"
                    >
                        <ColorSliderTrack class="color-picker-track" />
                        <ColorSliderThumb
                            class="color-picker-thumb"
                            aria-label="色相"
                        />
                    </ColorSliderRoot>
                    <ColorFieldRoot
                        :model-value="color"
                        disable-wheel-change
                        class="color-picker-field"
                        @update:color="updateColor"
                    >
                        <span
                            class="color-picker-preview"
                            :style="{ backgroundColor: hexValue }"
                        />
                        <ColorFieldInput
                            class="color-picker-input"
                            aria-label="颜色值"
                            spellcheck="false"
                            autocomplete="off"
                        />
                    </ColorFieldRoot>
                    <ColorSwatchPickerRoot
                        class="color-picker-presets"
                        aria-label="预设颜色"
                        :model-value="hexValue.toLowerCase()"
                        :disabled="disabled"
                        selection-behavior="replace"
                        @update:model-value="selectPreset"
                    >
                        <ColorSwatchPickerItem
                            v-for="preset in presetColors"
                            :key="preset.value"
                            :value="preset.value"
                            :aria-label="preset.label"
                            :title="`${preset.label} ${preset.value}`"
                            :style="{ backgroundColor: preset.value }"
                            class="color-picker-preset"
                        />
                    </ColorSwatchPickerRoot>
                </PopoverContent>
            </PopoverPortal>
        </PopoverRoot>
    </span>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import {
    ColorAreaArea,
    ColorAreaRoot,
    ColorAreaThumb,
    ColorFieldInput,
    ColorFieldRoot,
    ColorSliderRoot,
    ColorSliderThumb,
    ColorSliderTrack,
    ColorSwatchPickerItem,
    ColorSwatchPickerRoot,
    PopoverContent,
    PopoverPortal,
    PopoverRoot,
    PopoverTrigger,
    colorToString,
    convertToHsb,
    getChannelValue,
    parseColor,
    type Color,
} from 'reka-ui';

defineOptions({ inheritAttrs: false });
const props = withDefaults(
    defineProps<{
        modelValue?: string;
        disabled?: boolean;
        label?: string;
    }>(),
    { modelValue: '#000000', disabled: false, label: '选择颜色' },
);
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const rootRef = ref<HTMLElement>();
const portalTarget = ref<HTMLElement>();
const isOpen = ref(false);
const areaVersion = ref(0);
const color = ref<Color>(parseColor(props.modelValue));
const hexValue = computed(() => colorToString(color.value, 'hex'));
const presetColors = [
    { label: '黑色', value: '#000000' },
    { label: '深灰', value: '#616161' },
    { label: '灰色', value: '#9e9e9e' },
    { label: '白色', value: '#ffffff' },
    { label: '红色', value: '#d32f2f' },
    { label: '橙色', value: '#f57c00' },
    { label: '琥珀色', value: '#ffa000' },
    { label: '黄色', value: '#fbc02d' },
    { label: '绿色', value: '#388e3c' },
    { label: '青绿', value: '#00796b' },
    { label: '青色', value: '#0097a7' },
    { label: '蓝色', value: '#1976d2' },
    { label: '靛蓝', value: '#303f9f' },
    { label: '紫色', value: '#7b1fa2' },
    { label: '粉色', value: '#c2185b' },
    { label: '棕色', value: '#795548' },
];

function selectPreset(value: unknown) {
    if (typeof value !== 'string' || !value) return;
    updateColor(parseColor(value));
    areaVersion.value++;
}

watch(
    () => props.modelValue,
    (value) => {
        // 保留内部颜色对象中的色相和精度，避免灰色或黑色丢失已选色相
        if (value.toLowerCase() !== hexValue.value.toLowerCase()) {
            color.value = parseColor(value);
        }
    },
);
function updateColor(value: Color) {
    color.value = value;
    emit('update:modelValue', colorToString(value, 'hex'));
}
function updateHue(value: Color) {
    // 黑色和灰色的十六进制值不包含色相，显式保留色相并刷新色板背景
    updateColor({
        ...convertToHsb(color.value),
        h: getChannelValue(value, 'hue'),
    });
    areaVersion.value++;
}
onMounted(() => {
    // 挂载到所属对话框或编辑器内，继承主题并保留焦点约束
    portalTarget.value =
        rootRef.value?.closest<HTMLElement>('.modal-backdrop') ??
        document.getElementById('editor') ??
        undefined;
});
</script>

<style>
.color-picker {
    display: inline-flex;
    flex-shrink: 0;
    vertical-align: middle;
}
.color-picker-trigger {
    width: 20px;
    height: 20px;
    border: none;
    padding: 0;
    border-radius: 4px;
    cursor: pointer;
    outline: none;
}
.color-picker-trigger:focus-visible,
.color-picker-trigger[data-state='open'] {
    outline: 2px solid var(--active-accent);
}
.color-picker-trigger:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}
.color-picker-content {
    box-sizing: border-box;
    z-index: 100;
    width: 236px;
    max-width: calc(100vw - 16px);
    padding: 12px;
    border: 1px solid var(--border-color);
    background: var(--bg-topbar);
    color: var(--text-primary);
    box-shadow: 0 4px 12px var(--box-shadow);
}
.color-picker-area {
    position: relative;
    height: 150px;
    border-radius: 4px;
}
.color-picker-thumb {
    display: block;
    box-sizing: border-box;
    width: 14px;
    height: 14px;
    border: 2px solid white;
    border-radius: 50%;
    box-shadow: 0 0 2px 1px #0008;
    outline: none;
}
.color-picker-thumb:focus-visible {
    outline: 2px solid var(--active-accent);
    outline-offset: 2px;
}
.color-picker-slider {
    position: relative;
    display: flex;
    align-items: center;
    height: 24px;
    margin: 8px 0;
    touch-action: none;
}
.color-picker-track {
    height: 10px;
    flex: 1;
    border-radius: 5px;
}
.color-picker-field {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 8px;
    border: 1px solid var(--border-color);
    border-radius: 4px;
    background: var(--bg-workspace);
}
.color-picker-field:focus-within {
    border-color: var(--active-accent);
    box-shadow: 0 0 0 1px var(--active-accent);
}
.color-picker-preview {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    border: 1px solid var(--border-color);
    border-radius: 3px;
}
.color-picker-input {
    width: 100%;
    min-width: 0;
    padding: 0;
    border: none;
    outline: none;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 13px;
    line-height: 22px;
}
.color-picker-presets {
    display: grid;
    grid-template-columns: repeat(8, minmax(0, 1fr));
    gap: 6px;
    margin-top: 12px;
}
.color-picker-preset {
    aspect-ratio: 1;
    border: 1px solid var(--border-color);
    border-radius: 4px;
    cursor: pointer;
    outline: none;
}
.color-picker-preset[data-state='checked'] {
    box-shadow: inset 0 0 0 2px var(--bg-topbar);
    outline: 2px solid var(--active-accent);
    outline-offset: 1px;
}
.color-picker-preset[data-highlighted],
.color-picker-preset:focus-visible {
    outline: 2px solid var(--active-accent);
    outline-offset: 1px;
}
</style>
