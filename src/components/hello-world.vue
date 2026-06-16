<script setup vapor lang="ts">
import { ref } from 'vue'

defineProps<{
  msg: string
}>()

const count = ref(0)
</script>

<template>
  <section id="center">
    <h1>{{ msg }}</h1>
    <button type="button" class="counter" @click="count++">
      Count is {{ count }}
    </button>
    <h2>Default slot</h2>
    <slot />

    <h3>Named slot</h3>
    <slot name="named" />
  </section>
</template>

<style>
#center {
  display: flex;
  flex-direction: column;
  gap: 25px;
  place-content: center;
  place-items: center;
}

h1 {
  font-size: 2em;
  color: #42b983;
  margin: 0;
}

.counter {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 16px;
  padding: 5px 10px;
  border-radius: 5px;
  color: #aa3bff;
  background: rgba(170, 59, 255, 0.1);
  border: 2px solid transparent;
}

button {
  cursor: pointer;
}
</style>