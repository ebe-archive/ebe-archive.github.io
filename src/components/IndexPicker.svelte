<script>
  import { containers, selectedContainer, selectIndex } from '../stores/containers/containers'
  export let id
  export let remember = false
</script>

<div class="index">
  {#if $containers.length === 1}
    <b>Index</b>
    <span id={id}>{$selectedContainer}</span>
  {:else}
    <label for={id}><b>Index</b></label>
    <select {id} value={$selectedContainer} on:change={event => selectIndex(event.currentTarget.value, remember)}>
      {#each $containers as name}
        <option value={name}>{name}</option>
      {/each}
    </select>
    <slot />
  {/if}
</div>

<style>
  .index { display: flex; flex-wrap: wrap; gap: .75rem; align-items: center; margin-bottom: 1rem; }
  label, select { margin: 0; }
</style>
