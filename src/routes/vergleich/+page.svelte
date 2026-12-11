<script>
	// Vergleichsseite: alle bisher ausprobierten Titel-Schriften nebeneinander
	// (nur zum Entscheiden, nicht Teil des Films).
	import Title from '#lib/Title.svelte';

	const looks = [
		{ key: 'system', name: 'Systemschrift', note: 'v1 · Dashboard' },
		{ key: 'cormorant', name: 'Cormorant Garamond', note: 'v2 · dreamy, kursiv, klein' },
		{ key: 'interlope', name: 'Interlope', note: 'v3 · Film-Vorspann' },
		{ key: 'script', name: 'Snell Roundhand', note: 'v4 + v7 · aktuell' },
		{ key: 'garamond', name: 'EB Garamond Bold Italic', note: 'Zwischenschritt ohne Initial' },
		{ key: 'cover', name: 'Garamond + Schmuck-Initial', note: 'v5 · „Lust for Life“' }
	];
</script>

<svelte:head><title>Schrift-Vergleich</title></svelte:head>

<main>
	{#each looks as l}
		<section>
			<p class="label">{l.name} <span>· {l.note}</span></p>
			<Title text="Spotify" tag="h1" look={l.key} class="big" />
			<Title text="Kapitel eins" look={l.key} class="mid" />
		</section>
	{/each}
</main>

<style>
	main {
		min-height: 100vh;
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		background: #0b090c;
	}
	section {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 10px;
		padding: 5vh 2vw;
		text-align: center;
		border-right: 1px solid rgb(243 230 216 / 0.1);
		border-bottom: 1px solid rgb(243 230 216 / 0.1);
		min-height: 50vh;
		box-sizing: border-box;
	}
	.label {
		font: italic 400 16px/1.2 var(--display);
		color: var(--rose);
		letter-spacing: 0.06em;
		margin: 0 0 2vh;
	}
	.label span {
		color: var(--cream-dim);
	}
	section :global(.big) {
		font-size: clamp(48px, 6vw, 110px);
		line-height: 1.1;
		text-shadow: 0 0 30px rgb(243 230 216 / 0.2), 0 0 70px rgb(212 112 138 / 0.3);
	}
	section :global(.mid) {
		font-size: clamp(26px, 2.6vw, 46px);
		line-height: 1.2;
		color: var(--cream-dim);
	}
</style>
