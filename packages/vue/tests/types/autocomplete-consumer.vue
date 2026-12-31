<script setup lang="ts">
// A type test: `pnpm nx run vue:typecheck` fails when a use below does not compile, or when a `@vue-expect-error`
// line compiles. The types come from the props alone, as in the code of an app.
import { ref } from 'vue';
import { AutocompleteRoot } from '../../src/autocomplete';
interface City {
  readonly id: number;
  readonly name: string;
}
const fruit = ref<string | null>(null);
const text = ref('');
const fruits = ref<readonly string[]>([]);
const city = ref<City | null>(null);
const cityOrText = ref<City | string | null>(null);
const cities = ref<readonly City[]>([]);
const citiesOrTexts = ref<readonly (City | string)[]>([]);
const kinds = ref<readonly ('bug' | 'task')[]>([]);
const strict = ref(true);
const onFruit = (value: string | null): string | null => value;
const onFruits = (value: readonly string[]): readonly string[] => value;
const onCity = (value: City | null): City | null => value;
const onCities = (value: readonly City[]): readonly City[] => value;
</script>

<template>
  <AutocompleteRoot v-model="fruit" />
  <AutocompleteRoot v-model="fruit" require-selection />
  <AutocompleteRoot :model-value="text" @update:model-value="(value) => (text = value ?? '')" />
  <AutocompleteRoot default-value="Apple" @update:model-value="onFruit" />
  <AutocompleteRoot require-selection default-value="Apple" @update:model-value="onFruit" />
  <AutocompleteRoot v-model="fruits" multiple />
  <AutocompleteRoot v-model="fruits" multiple require-selection />
  <AutocompleteRoot v-model="fruits" multiple :require-selection="strict" />
  <AutocompleteRoot multiple :default-value="['Apple']" @update:model-value="onFruits" />
  <AutocompleteRoot multiple require-selection :default-value="['Apple']" @update:model-value="onFruits" />
  <AutocompleteRoot multiple @update:model-value="onFruits" />
  <AutocompleteRoot v-model="city" require-selection :by="(a, b) => a.id === b.id" />
  <AutocompleteRoot v-model="cityOrText" :item-to-string-value="(option) => option.name" />
  <AutocompleteRoot v-model="cities" multiple require-selection by="id" @update:model-value="onCities" />
  <AutocompleteRoot v-model="citiesOrTexts" multiple />
  <AutocompleteRoot v-model="kinds" multiple require-selection />
  <!-- The functions about an option get no `null` when the state holds one. -->
  <AutocompleteRoot
    v-model="fruit"
    :item-to-string-value="(value) => value.toLowerCase()"
    :by="(a, b) => a.toLowerCase() === b.toLowerCase()"
    :option-config="({ value }) => ({ disabled: value.startsWith('x') })"
  />
  <!-- @vue-expect-error a single value with multiple -->
  <AutocompleteRoot v-model="fruit" multiple />
  <!-- @vue-expect-error a list without multiple -->
  <AutocompleteRoot :model-value="fruits" @update:model-value="onFruit" />
  <!-- @vue-expect-error the typed text is a value too: the state cannot hold it -->
  <AutocompleteRoot :model-value="city" @update:model-value="onCity" />
  <!-- @vue-expect-error the typed texts are values too: the state cannot hold them -->
  <AutocompleteRoot :model-value="cities" multiple @update:model-value="onCities" />
</template>
