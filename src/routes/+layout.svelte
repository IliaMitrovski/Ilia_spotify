<script>
	import { asset } from '$app/paths';
	// Schriften lokal gebündelt (kein Google-Fonts-Aufruf)
	import '@fontsource/cormorant-garamond/300.css';
	import '@fontsource/cormorant-garamond/300-italic.css';
	import '@fontsource/cormorant-garamond/400-italic.css';
	import '@fontsource/cormorant-garamond/500-italic.css';
	import '@fontsource/eb-garamond/400.css';
	import '@fontsource/eb-garamond/400-italic.css';
	import '@fontsource/eb-garamond/500.css';
	import '@fontsource/eb-garamond/700-italic.css';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" type="image/svg+xml" href="{asset('/star-day.svg')}?v=3" />
	<!-- Adobe Fonts: Aquavit (nur Tagseite) -->
	<link rel="stylesheet" href="https://use.typekit.net/tef6chj.css" />
</svelte:head>

{@render children()}

<style>
	/* Interlope von Gabriel Dubourg / Velvetyne, SIL Open Font License 1.1 (siehe static/fonts/Interlope-LICENSE.txt) */
	@font-face {
		font-family: 'Interlope';
		src: url('/fonts/Interlope-Regular.woff2') format('woff2');
		font-display: block;
	}
	:global(:root) {
		/* Snell Roundhand ist eine macOS-Systemschrift (nicht einbettbar) – auf anderen Geräten greift Interlope */
		--script: 'Snell Roundhand', 'Interlope', var(--display);
		/* Dreamy-Palette: staubiges Rosé, Creme, Pflaume, Dämmerung */
		--night: #1d1820;
		--cream: #f3e6d8;
		--cream-dim: #cdb9ac;
		--rose: #d4708a; /* Akzent, geprüft gegen --night */
		--mauve: #7d6a78; /* gedämpft */
		--display: 'Cormorant Garamond', 'Bodoni 72', Didot, Georgia, serif;
		--body: 'EB Garamond', Garamond, Georgia, serif;
	}
	:global(html) {
		background: var(--night);
		color: var(--cream);
		font: 19px/1.6 var(--body);
		-webkit-font-smoothing: antialiased;
	}
	:global(body) {
		margin: 0;
	}
	:global(::selection) {
		background: rgb(212 112 138 / 0.4);
	}
</style>
