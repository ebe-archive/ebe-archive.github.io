<script>
  import { containers, selectedContainer, selectIndex } from '../stores/containers/containers'
  export let id
</script>

<div class="index">
  {#if $containers.length === 1}
    <b>Index</b>
    <span id={id}>{$selectedContainer}</span>
  {:else}
    <label for={id}><b>Index</b></label>
    <select {id} value={$selectedContainer} on:change={event => selectIndex(event.currentTarget.value)}>
      {#each $containers as name}
        <option value={name}>{name}</option>
      {/each}
    </select>
  {/if}
</div>

<style>
  .index { display: flex; gap: .75rem; align-items: center; margin-bottom: 1rem; }
  label, select { margin: 0; }
</style>
