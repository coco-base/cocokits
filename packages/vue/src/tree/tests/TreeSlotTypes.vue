<script setup lang="ts">
import { TreeItem, TreeRoot } from '../index';
import { files, getChildren, getKey, type FileNode } from './fixtures';

defineProps<{ items?: readonly FileNode[] }>();
</script>

<template>
  <TreeRoot aria-label="Files" :items="items ?? files" :get-key="getKey" :get-children="getChildren" v-slot="{ nodes }">
    <TreeItem v-for="node in nodes" :key="node.key" :node="node">
      {{ node.item.name }}
      <!-- @vue-expect-error the item type has no `missing` field -->
      {{ node.item.missing }}
    </TreeItem>
  </TreeRoot>
</template>
