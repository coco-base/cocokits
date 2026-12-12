<script setup lang="ts">
// A type test: `pnpm nx run vue:typecheck` fails when a `v-model` below does not compile, or when a
// `@vue-expect-error` line compiles.
import { ref } from 'vue';
import {
  SliderMark,
  SliderMarks,
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from '../../src/slider';
const volume = ref(40);
const price = ref<[number, number]>([20, 80]);
const either = ref<number | readonly [number, number]>(10);
const onValue = (value: number | readonly [number, number]): number | readonly [number, number] => value;
</script>

<template>
  <SliderRoot v-model="volume" aria-label="Volume" @update:model-value="onValue">
    <SliderTrack><SliderRange /><SliderThumb /></SliderTrack>
    <SliderValue />
  </SliderRoot>
  <SliderRoot v-model="price" aria-label="Price" @value-commit="onValue">
    <SliderTrack><SliderRange /><SliderThumb :index="0" /><SliderThumb :index="1" /></SliderTrack>
  </SliderRoot>
  <SliderRoot :default-value="30" aria-label="Level">
    <SliderTrack>
      <SliderMarks><SliderMark :value="0">Low</SliderMark><SliderMark :value="100" /></SliderMarks>
      <SliderThumb />
    </SliderTrack>
  </SliderRoot>
  <!-- @vue-expect-error a mark needs its value -->
  <SliderMark />
  <SliderRoot v-model="either" aria-label="Either" />
  <SliderRoot :default-value="[20, 80]" :min-steps-between-thumbs="2" orientation="vertical" />
  <!-- @vue-expect-error a text bound to a Slider -->
  <SliderRoot model-value="40" />
  <!-- @vue-expect-error a thumb place beyond the second -->
  <SliderThumb :index="2" />
</template>
