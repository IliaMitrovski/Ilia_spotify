<script>
	// Menüleiste oben (Desktop-Gefühl): links Titel + Zahlen, rechts „Now playing“
	// (das Video, dessen Ton gerade an ist) + Datum und Uhr, live.
	import { onMount } from 'svelte';

	let { site, reel, order = [] } = $props(); // order = Video-IDs auf der Seite, in Playlist-Reihenfolge

	let now = $state(new Date());
	let playing = $state(null); // Video-ID mit Ton oder null

	const fmt = (n) => Math.round(n).toLocaleString('de-DE');
	const day = $derived(now.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }));
	const time = $derived(now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }));
	const song = $derived(playing ? reel.find((c) => c.id === playing)?.label : null);
	const send = (id) => window.dispatchEvent(new CustomEvent('videobox-sound', { detail: id }));
	const skip = () => send(order[(order.indexOf(playing) + 1) % order.length]);

	onMount(() => {
		const t = setInterval(() => (now = new Date()), 1000);
		const onSound = (e) => (playing = e.detail);
		window.addEventListener('videobox-sound', onSound);
		return () => {
			clearInterval(t);
			window.removeEventListener('videobox-sound', onSound);
		};
	});
</script>

<header class="menubar">
	<span class="app"><i class="dot"></i><b>Spotify</b></span>
	<span class="item">{site.first_year}–{site.last_year}</span>
	<span class="item">{fmt(site.total_minutes)} min gehört</span>
	<span class="item">{site.artists_count} Acts</span>

	<span class="np" class:on={song}>
		<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
		{#if song}<span>Now playing · {song}</span>{:else}<span>Ton aus</span>{/if}
		{#if song}
			<button onclick={skip} title="nächster Song">⏭</button><button onclick={() => send(null)} title="Ton aus">■</button>
		{:else if order.length}
			<button class="play" onclick={() => send(order[0])}>▶ Play</button>
		{/if}
	</span>
	<span class="item">{day}</span>
	<span class="item clock">{time}</span>
</header>

<style>
	.menubar {
		position: sticky; top: 0; z-index: 1000;
		display: flex; align-items: center; gap: 18px;
		height: 28px; padding: 0 14px;
		background: var(--paper, #f3ede2); color: var(--ink, #141414);
		border-bottom: 1px solid var(--ink, #141414);
		font: 12px/1 ui-monospace, Menlo, monospace; white-space: nowrap; overflow: hidden;
	}
	.app { display: flex; align-items: center; gap: 7px; }
	.app b { font-weight: 700; letter-spacing: 0.02em; }
	.dot { width: 10px; height: 10px; border-radius: 50%; background: var(--accent, #ff2e88); }
	.item { opacity: 0.75; }
	.np { margin-left: auto; display: flex; align-items: center; gap: 8px; padding: 0 10px; height: 100%;
		border-left: 1px solid var(--ink, #141414); border-right: 1px solid var(--ink, #141414); overflow: hidden; text-overflow: ellipsis; }
	.np.on { background: var(--accent, #ff2e88); color: #fff; }
	.clock { font-weight: 700; opacity: 1; }
	.np button { font: inherit; background: none; color: inherit; border: 1px solid currentColor; padding: 2px 7px; cursor: pointer; }
	.np button.play { background: var(--ink, #141414); color: var(--paper, #f3ede2); border-color: var(--ink, #141414); }
	.np button:hover { background: var(--accent, #ff2e88); color: #fff; }

	.eq { display: flex; align-items: flex-end; gap: 2px; height: 12px; }
	.eq i { width: 3px; height: 3px; background: currentColor; }
	.np.on .eq i { animation: eq 0.9s ease-in-out infinite alternate; }
	.np.on .eq i:nth-child(2) { animation-delay: -0.3s; }
	.np.on .eq i:nth-child(3) { animation-delay: -0.6s; }
	.np.on .eq i:nth-child(4) { animation-delay: -0.15s; }
	@keyframes eq { from { height: 3px; } to { height: 12px; } }

	@media (max-width: 800px) { .item:not(.clock) { display: none; } }
	@media (prefers-reduced-motion: reduce) { .np.on .eq i { animation: none; height: 8px; } }
</style>
