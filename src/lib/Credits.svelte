<script>
	// Abspann: rollt beim Scrollen durchs Bild wie am Ende eines Films.
	let { cast, totalHours, firstYear, lastYear, progress = 0 } = $props();
	const fmt = (n) => Math.round(n).toLocaleString('de-DE');
</script>

<div class="credits" style="--p:{progress}">
	<div class="roll">
		<p class="head">Besetzung</p>
		<dl>
			{#each cast as c}
				<div class="row">
					<dt>{c.artist}</dt>
					<dd><span class="as">als</span> {c.role}</dd>
					<dd class="h">{fmt(c.hours)} Stunden · seit {c.since}</dd>
				</div>
			{/each}
		</dl>
		<p class="head">Laufzeit</p>
		<p class="big">{fmt(totalHours)} Stunden</p>
		<p class="head">Gedreht</p>
		<p class="big">{firstYear} – {lastYear}</p>
		<p class="head">Musik</p>
		<p class="big">mein Leben, laut Spotify</p>
	</div>
</div>

<style>
	.credits {
		position: absolute;
		inset: 0;
		overflow: hidden;
		mask-image: linear-gradient(transparent 6%, #000 22%, #000 78%, transparent 94%);
	}
	.roll {
		position: absolute;
		left: 50%;
		top: 100%;
		width: min(620px, 88vw);
		text-align: center;
		transform: translate(-50%, calc(var(--p) * -100% - var(--p) * 100vh));
	}
	.head {
		font: italic 300 18px/1 var(--display);
		letter-spacing: 0.3em;
		color: var(--rose);
		margin: 70px 0 26px;
		text-transform: lowercase;
	}
	dl {
		margin: 0;
	}
	.row {
		margin: 0 0 26px;
	}
	dt {
		font: 700 italic 30px/1.15 'EB Garamond', Georgia, serif;
		color: var(--cream);
	}
	dd {
		margin: 2px 0 0;
		font: italic 400 20px/1.3 var(--display);
		color: var(--cream-dim);
	}
	.as {
		opacity: 0.7;
	}
	dd.h {
		font-size: 15px;
		opacity: 0.75;
		font-variant-numeric: lining-nums;
	}
	.big {
		font: 700 italic 34px/1.2 'EB Garamond', Georgia, serif;
		color: var(--cream);
		margin: 0;
		font-variant-numeric: lining-nums;
	}
</style>
