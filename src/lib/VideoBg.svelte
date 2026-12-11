<script>
	// Musikvideo als verträumter Hintergrund (YouTube-Einbettung, kein eigenes Schneiden).
	// Weichgezeichnet, ausgeblichen, mit Filmkorn und Lichtschimmer.
	// Ton per Knopf; dafür wird der Player mit mute=0 neu geladen.
	let { video, sound = false, hue = 340 } = $props();

	const src = $derived(
		video?.id
			? `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&mute=${sound ? 0 : 1}` +
					`&controls=0&loop=1&playlist=${video.id}&playsinline=1&rel=0&modestbranding=1` +
					(video.start ? `&start=${video.start}` : '') +
					(video.end ? `&end=${video.end}` : '')
			: null
	);
</script>

<div class="bg" style="--hue:{hue}">
	<div class="leak a"></div>
	<div class="leak b"></div>
	{#if src}
		{#key src}
			<iframe {src} title={video.label} allow="autoplay; encrypted-media" tabindex="-1" aria-hidden="true"></iframe>
		{/key}
	{/if}
	<div class="haze"></div>
	<div class="grain"></div>
	{#if video?.label}
		<p class="now">♪ <em>{video.label}</em>{#if !video.id}<span> · video folgt</span>{/if}</p>
	{/if}
</div>

<style>
	.bg {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background:
			radial-gradient(ellipse 80% 60% at 70% 15%, oklch(0.42 0.07 var(--hue) / 0.9), transparent 70%),
			radial-gradient(ellipse 70% 70% at 20% 90%, oklch(0.32 0.06 calc(var(--hue) + 40) / 0.9), transparent 70%),
			linear-gradient(170deg, oklch(0.27 0.04 calc(var(--hue) - 30)), #1d1820 75%);
	}
	/* weiche Lichtflecken wie auf altem Film */
	.leak {
		position: absolute;
		width: 70vmax;
		height: 70vmax;
		border-radius: 50%;
		filter: blur(80px);
		opacity: 0.35;
		mix-blend-mode: screen;
		animation: drift 38s ease-in-out infinite alternate;
	}
	.leak.a {
		background: oklch(0.75 0.1 30);
		top: -30vmax;
		right: -20vmax;
	}
	.leak.b {
		background: oklch(0.6 0.09 330);
		bottom: -35vmax;
		left: -25vmax;
		animation-duration: 46s;
		animation-direction: alternate-reverse;
	}
	@keyframes drift {
		to {
			transform: translate(-8vmax, 6vmax) scale(1.15);
		}
	}
	iframe {
		position: absolute;
		top: 50%;
		left: 50%;
		width: max(100vw, 177.78vh);
		height: max(100vh, 56.25vw);
		transform: translate(-50%, -50%) scale(1.06);
		border: 0;
		pointer-events: none;
		filter: blur(1.5px) saturate(0.7) sepia(0.25) contrast(0.9) brightness(0.8);
		opacity: 0.65;
		mix-blend-mode: luminosity;
	}
	.haze {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(ellipse at center, transparent 40%, rgb(16 12 18 / 0.75) 100%),
			linear-gradient(90deg, rgb(29 24 32 / 0.7), transparent 65%);
	}
	.grain {
		position: absolute;
		inset: -50%;
		opacity: 0.14;
		mix-blend-mode: overlay;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
		animation: grain 1.2s steps(6) infinite;
	}
	@keyframes grain {
		0% { transform: translate(0, 0); }
		33% { transform: translate(-3%, 2%); }
		66% { transform: translate(2%, -3%); }
		100% { transform: translate(-1%, 1%); }
	}
	.now {
		position: absolute;
		right: 130px;
		top: calc(7vh + 18px);
		text-align: right;
		margin: 0;
		font: italic 400 17px/1.3 var(--display);
		letter-spacing: 0.02em;
		color: var(--cream-dim);
		z-index: 1;
	}
	.now span {
		opacity: 0.6;
	}
	@media (prefers-reduced-motion: reduce) {
		.leak,
		.grain {
			animation: none;
		}
	}
</style>
