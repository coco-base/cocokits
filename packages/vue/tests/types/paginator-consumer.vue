<script setup lang="ts">
// A type test: `pnpm nx run vue:typecheck` fails when a slot prop below does not compile, or when a
// `@vue-expect-error` line compiles.
import { PaginatorList, PaginatorRoot } from '../../src/paginator';
</script>

<template>
  <PaginatorRoot :length="237">
    <PaginatorList v-slot="list">
      {{ list.items.length }}
      <!-- @vue-expect-error the list has no `missing` field -->
      {{ list.missing }}
    </PaginatorList>
  </PaginatorRoot>
</template>
