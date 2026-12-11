<script>
	// Seite zwei (Nacht): ruhig, dreamy, lose Collage. Layout aus static/edits/layout2.json (Editor: /layout → „Seite 2“).
	// Jedes Video ist ein eigenes Bildstück; der Ton wandert von Stück zu Stück und blendet weich über.
	// Wird auf der Startseite schon unsichtbar geladen (live = false): Die Videos laufen dort stumm vor,
	// sodass nach dem Klick auf den Pfeil alles sofort läuft – ohne Laden und ohne YouTubes Start-Symbole.
	// Pfeil zurück → Kästen fliegen raus, Bildschirm wird dunkel → onback() bzw. Startseite.
	import { onMount } from 'svelte';
	import { setIcon } from '#lib/icon.js';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { reelOf } from '#lib/edits.js';
	import Board from '#lib/Board.svelte';
	import { nav } from '#lib/nav.js';

	let { data, live = true, onback = null } = $props();
	const reel = reelOf('leise', data.cuts);

	// Playlist-Reihenfolge wie im Board: erstes Video = das, mit dem es losgeht
	const first = $derived(
		reel[Math.min(...(data.layout2?.items ?? []).filter((it) => it.type === 'video' && !it.hidden).map((it) => it.clip ?? 0))]?.id
	);

	// Wer per Pfeil kommt, hat schon geklickt → Ton darf gleich an (beim Entwickeln: sessionStorage.stumm = 1)
	let sounded = false;
	$effect(() => {
		if (!live || sounded || !first) return;
		sounded = true;
		const stumm = import.meta.env.DEV && sessionStorage.getItem('stumm');
		if (navigator.userActivation?.hasBeenActive && !stumm)
			setTimeout(() => window.dispatchEvent(new CustomEvent('videobox-sound', { detail: first })), 300);
	});

	// kleine Sterne, die leise auffunkeln (feste Zufallsfolge, damit sie bei jedem Besuch gleich liegen)
	let seed = 7;
	const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	const stars = Array.from({ length: 46 }, () => ({
		x: rnd() * 100, y: rnd() * 100, s: 1 + rnd() * 2.2, d: rnd() * 9, t: 3.5 + rnd() * 5
	}));

	let leaving = $state(false);
	$effect(() => {
		if (live) setIcon('night');
	});
	onMount(() => {
		const onLeave = (e) => {
			if (!live || leaving || e.detail === '/zwei') return; // der Pfeil der Startseite ist nicht gemeint
			leaving = true;
			window.dispatchEvent(new CustomEvent('videobox-sound', { detail: null })); // Ton blendet aus
			nav.from = 'zwei';
			setTimeout(() => (onback ? onback() : goto(resolve(e.detail))), 1500);
		};
		window.addEventListener('page-leave', onLeave);
		return () => window.removeEventListener('page-leave', onLeave);
	});
</script>

<div class="still">
	<div class="stars" aria-hidden="true">
		{#each stars as st}
			<i style="left:{st.x}%; top:{st.y}%; --s:{st.s}px; --d:{st.d}s; --t:{st.t}s"></i>
		{/each}
	</div>
	{#if data.layout2}
		<Board layout={data.layout2} site={data.site} {reel} calm hold={!live} />
	{/if}
</div>
<div class="dusk" class:on={leaving} aria-hidden="true"></div>

<style>
	/* Nachtblau, das nach unten heller und dunstig wird (Mazzy Star, „Fade Into You“) */
	.still { min-height: 100vh; overflow: hidden; background-color: #12101a; background-attachment: fixed;
		background-image:
			radial-gradient(ellipse 90% 55% at 50% 115%, rgb(170 195 235 / 0.55), transparent 70%),
			linear-gradient(to top, #5d7cae 0%, #34507f 22%, #1d2645 55%, #12101a 88%); }
	.still { position: relative; }
	.still > :global(.board) { position: relative; z-index: 1; }
	/* Rückweg zum Tag: es wird hell */
	.stars { position: absolute; inset: 0; pointer-events: none; z-index: 0; }
	.stars i { position: absolute; width: var(--s); height: var(--s); border-radius: 50%; background: #f3ede2;
		box-shadow: 0 0 6px 1px rgb(243 237 226 / 0.55); opacity: 0.15;
		animation: twinkle var(--t) ease-in-out var(--d) infinite; }
	/* jeder fünfte Stern als kleines Kreuz, funkelt etwas stärker */
	.stars i:nth-child(5n) { background: none; box-shadow: none; width: 9px; height: 9px; }
	.stars i:nth-child(5n)::before, .stars i:nth-child(5n)::after { content: ''; position: absolute; left: 50%; top: 50%;
		background: #f3ede2; transform: translate(-50%, -50%); border-radius: 1px; }
	.stars i:nth-child(5n)::before { width: 1px; height: 9px; }
	.stars i:nth-child(5n)::after { width: 9px; height: 1px; }
	@keyframes twinkle { 0%, 100% { opacity: 0.12; transform: scale(0.8); } 50% { opacity: 0.85; transform: scale(1.15); } }
	@media (prefers-reduced-motion: reduce) { .stars i { animation: none; opacity: 0.35; } }
	.dusk { position: fixed; inset: 0; z-index: 2000; background: #f3ede2; opacity: 0; pointer-events: none;
		transition: opacity 0.9s ease 0.6s; }
	.dusk.on { opacity: 1; pointer-events: auto; }
</style>
