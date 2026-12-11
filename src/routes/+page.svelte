<script>
	// Startseite (Raster). Layout aus static/edits/layout.json (bearbeiten unter /layout),
	// Schnitte aus static/edits/cuts.json (bearbeiten unter /schnitt).
	// Pfeil-Kasten (Typ 'arrow') → alle Kästen fliegen raus, der Bildschirm wird dunkel → Seite zwei (/zwei).
	// Typografie bewusst neutral – die macht Ilia selbst.
	import { onMount } from 'svelte';
	import { withCuts } from '#lib/edits.js';
	import Night from '#lib/Night.svelte';
	import TransitionClock from '#lib/TransitionClock.svelte';
	import { setIcon } from '#lib/icon.js';
	import Board from '#lib/Board.svelte';
	import MenuBar from '#lib/MenuBar.svelte';
	import { nav } from '#lib/nav.js';

	let { data } = $props();
	const s = data.site;
	const [tag] = withCuts(data.cuts);
	// Playlist-Reihenfolge der Videos auf der Seite (wie im Board)
	const order = $derived(
		data.layout
			? [...new Set(data.layout.items.filter((it) => it.type === 'video' && !it.hidden).map((it) => it.clip ?? 0))].sort((a, b) => a - b).map((i) => tag.reel[i]?.id)
			: []
	);

	let leaving = $state(false);
	// Rückkehr von Seite zwei: aus dem Dunkeln, Kästen fliegen von den Rändern herein, Menüleiste fällt von oben
	let back = $state(nav.from === 'zwei');
	nav.from = null;
	let dawn = $state(back);
	let gen = $state(0); // neu zählen = Tag-Raster neu aufbauen (nach der Rückkehr aus der Nacht)

	// Nachtseite: wird hier schon unsichtbar geladen und läuft stumm vor (nightOn = sichtbar)
	let nightMounted = $state(false);
	let nightOn = $state(false);
	let nightGen = $state(0);
	let toNight = $state(false); // Uhr im Übergang: 20:00 → 22:00
	let toDay = $state(false); // zurück: 05:00 → 10:00
	let light = $state(back); // Rückweg aus der Nacht: es wird hell statt dunkel
	let dayGone = $state(false); // Tag-Raster abbauen, solange die Nacht zu sehen ist (weniger Player gleichzeitig)

	$effect(() => setIcon(nightOn ? 'night' : 'day'));

	function fromNight() {
		// Rückweg ohne Seitenwechsel: Tag-Raster neu aufbauen, Kästen fliegen herein, Nacht wird neu vorgeladen
		window.scrollTo(0, 0);
		window.__nightShown = false;
		light = true;
		toNight = false;
		dayGone = false;
		nightOn = false;
		nightMounted = false;
		leaving = false;
		back = true;
		dawn = true;
		gen += 1;
		requestAnimationFrame(() => requestAnimationFrame(() => (dawn = false)));
		setTimeout(() => {
			nightGen += 1;
			nightMounted = true;
		}, 6000);
	}

	onMount(() => {
		if (back) requestAnimationFrame(() => requestAnimationFrame(() => (dawn = false)));
		const onLeave = (e) => {
			if (e.detail === '/' && nightOn) {
				// Rückweg aus der Nacht: die Uhr läuft auf den Morgen zu (die Nacht macht den Rest)
				toDay = true;
				return;
			}
			if (leaving || e.detail !== '/zwei') return;
			leaving = true;
			light = false;
			toDay = false;
			toNight = true;
			window.dispatchEvent(new CustomEvent('videobox-sound', { detail: null })); // lauter Ton aus
			// sehr früher Klick: Nacht jetzt laden statt die Seite zu wechseln – so läuft die Uhr immer gleich lang
			if (!nightMounted) nightMounted = true;
			// Während die Uhr läuft, laden die übrigen Nacht-Videos schon (night-show);
			// eingeblendet wird die Nacht, wenn die Uhr fast bei 22:00 ist.
			setTimeout(() => {
				window.__nightShown = true;
				window.dispatchEvent(new CustomEvent('night-show'));
				setTimeout(() => {
					nightOn = true;
					setTimeout(() => (dayGone = true), 1000); // nach dem Einblenden: Tag-Videos beenden
				}, 1700);
			}, 1500);
		};
		window.addEventListener('page-leave', onLeave);
		// Nachtseite im Hintergrund laden, sobald die Tag-Videos laufen (spätestens nach 6 s)
		let pre = setTimeout(() => (nightMounted = true), 6000);
		const onReady = () => {
			clearTimeout(pre);
			pre = setTimeout(() => (nightMounted = true), 1500);
			window.removeEventListener('videobox-ready', onReady);
		};
		window.addEventListener('videobox-ready', onReady);
		return () => {
			clearTimeout(pre);
			window.removeEventListener('videobox-ready', onReady);
			window.removeEventListener('page-leave', onLeave);
		};
	});
</script>

<svelte:head><title>Spotify</title></svelte:head>

<div class="mag" class:leaving class:back class:dawn>
	<div class="top"><MenuBar site={s} reel={tag.reel} {order} /></div>
	{#if data.layout}
		{#key gen}
			{#if !dayGone}<div class="day-board"><Board layout={data.layout} site={s} reel={tag.reel} enter={back} /></div>{/if}
		{/key}
	{/if}
</div>
<div class="dusk" class:on={leaving || dawn} class:lift={back && !leaving} class:light={light && !leaving} aria-hidden="true"></div>
<TransitionClock from="20:00" to="22:00" run={toNight} dur={3500} />
<TransitionClock from="05:00" to="10:00" run={toDay} tint="#141414" wait={500} dur={3200} />
{#if nightMounted && data.layout2}
	{#key nightGen}
		<div class="night" class:on={nightOn} aria-hidden={!nightOn} inert={!nightOn}>
			<Night {data} live={nightOn} onback={fromNight} />
		</div>
	{/key}
{/if}

<style>
	.mag {
		padding: 0; /* ganze Bildschirmbreite, kein Streifen unter dem Pfeil */
		font-family: var(--body);
		background: #f3ede2;
		transition: background 1.2s ease 0.3s;
	}
	/* Tagseite: Aquavit statt Garamond/Cormorant (Nacht bleibt kursiv-serif). Kein Kursiv im Schnitt → nicht schräg rechnen */
	.day-board {
		margin: 0;
		--display: 'aquavit', 'Helvetica Neue', Arial, sans-serif;
		--body: 'aquavit', 'Helvetica Neue', Arial, sans-serif;
		font-family: var(--body);
		font-synthesis: none;
	}
	.top { position: sticky; top: 0; z-index: 1000; transition: transform 0.8s cubic-bezier(0.55, 0, 0.85, 0.35); }

	/* Abgang: Menüleiste nach oben weg, Fläche dahinter wird dunkel */
	.leaving { background: #12101a; overflow: hidden; }
	.leaving .top { transform: translateY(-110%); }
	.dusk { position: fixed; inset: 0; z-index: 2000; background: #12101a; opacity: 0; pointer-events: none;
		transition: opacity 0.9s ease 0.6s; }
	.dusk.on { opacity: 1; pointer-events: auto; }
	/* Nachtseite: liegt unsichtbar über allem und läuft stumm vor; beim Pfeil blendet sie ein */
	.night { position: fixed; inset: 0; z-index: 2100; overflow-y: auto; opacity: 0; pointer-events: none; transition: opacity 0.8s ease; }
	.night.on { opacity: 1; pointer-events: auto; }
	/* Rückkehr: das Dunkel hebt sich, während die Kästen hereinfliegen */
	.dusk.lift { transition: opacity 1.4s ease 0.1s; }
	.dusk.light { background: #f3ede2; }
	.dawn .top { transform: translateY(-110%); transition: none; }
	.back .top { transition: transform 0.9s cubic-bezier(0.15, 0.65, 0.3, 1) 0.5s; }
	@media (prefers-reduced-motion: reduce) {
		.top, .dusk { transition-duration: 0.3s; transition-delay: 0s; }
	}
</style>
