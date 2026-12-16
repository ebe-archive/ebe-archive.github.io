<script>
  import Content from './Content.svelte'
  import Spinner from './components/Spinner.svelte'
  import { containers, loadContainers } from './stores/containers/containers'

  const ready = loadContainers()
  const retry = () => window.location.reload()
</script>

<svelte:window on:pageshow={event => { if (event.persisted) retry() }} />

{#await ready}
  <Spinner message="Checking archive access..." />
{:then}
  {#if $containers.length}
    <Content />
  {:else}
    <main role="status">
      <h1>Document Search</h1>
      <h2>No indexes available</h2>
      <p>Your account can't search any indexes. Contact the help desk if you need access.</p>
      <button on:click={retry}>Check again</button>
    </main>
  {/if}
{:catch}
  <main role="alert">
    <h1>Document Search</h1>
    <h2>Couldn't verify access</h2>
    <p>Check your connection and sign-in, then try again.</p>
    <button on:click={retry}>Try again</button>
  </main>
{/await}
