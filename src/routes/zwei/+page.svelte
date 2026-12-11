<script>
	// Seite zwei direkt aufgerufen (/zwei). Normalerweise kommt man per Pfeil von der Startseite –
	// dort ist die Nachtseite schon vorgeladen (siehe Night.svelte und routes/+page.svelte).
	import Night from '#lib/Night.svelte';
	let { data } = $props();
</script>

<svelte:head><title>Spotify · leise</title></svelte:head>

<Night {data} />
