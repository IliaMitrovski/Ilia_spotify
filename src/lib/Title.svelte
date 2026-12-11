<script>
	// Große Titel (Vorspann, Kapitel, Fin). Zwei Looks zum Umschalten:
	//   LOOK = 'script' → komplett in Snell Roundhand (Schreibschrift)
	//   LOOK = 'cover'  → Garamond Bold Italic mit Schmuck-Initial (wie das „Lust for Life“-Cover)
	//   weitere frühere Versuche: 'system', 'cormorant', 'interlope', 'garamond'
	// Snell Roundhand gibt es nur auf macOS – auf anderen Geräten greift Interlope.
	const LOOK = 'cover';

	// look: optional, überschreibt LOOK (z. B. für die Vergleichsseite /vergleich)
	let { text, tag = 'h2', class: cls = '', look = LOOK } = $props();
	const first = $derived(text.slice(0, 1));
	const rest = $derived(text.slice(1));
</script>

<svelte:element this={tag} class="title {look} {cls}" aria-label={text}>
	<span class="swash" aria-hidden="true">{first}</span><span aria-hidden="true">{rest}</span>
</svelte:element>

<style>
	.title {
		margin: 0;
		color: var(--cream);
		font-kerning: normal;
	}

	/* ---- Look „script“: alles Snell Roundhand ---- */
	.script {
		font-family: 'Snell Roundhand', 'Interlope', 'EB Garamond', serif;
		font-weight: 400;
		font-style: normal;
		letter-spacing: 0;
	}

	/* ---- weitere Varianten aus früheren Versionen (für /vergleich) ---- */
	.system {
		font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
		font-weight: 700;
		letter-spacing: -0.02em;
	}
	.cormorant {
		font-family: 'Cormorant Garamond', Georgia, serif;
		font-weight: 300;
		font-style: italic;
		text-transform: lowercase;
		letter-spacing: -0.01em;
	}
	.interlope {
		font-family: 'Interlope', 'Cormorant Garamond', serif;
		font-weight: 400;
	}
	.garamond {
		font-family: 'EB Garamond', Garamond, Georgia, serif;
		font-weight: 700;
		font-style: italic;
		letter-spacing: -0.015em;
	}

	/* ---- Look „cover“: Garamond Bold Italic + Schmuck-Initial ---- */
	.cover {
		font-family: 'EB Garamond', Garamond, Georgia, serif;
		font-weight: 700;
		font-style: italic;
		letter-spacing: -0.015em;
	}
	.cover .swash {
		font-family: 'Snell Roundhand', 'Interlope', 'EB Garamond', serif;
		font-weight: 700;
		font-style: normal;
		font-size: 1.55em;
		line-height: 0;
		margin-right: 0.02em;
		vertical-align: -0.04em;
		/* Initial leicht nach rechts, näher an den Rest des Wortes */
		position: relative;
		left: 0.05em;
	}
</style>
