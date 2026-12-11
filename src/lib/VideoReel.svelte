<script>
	// „Live-Schnitt“: offizielle YouTube-Musikvideos als kurze Ausschnitte nacheinander
	// (eingebettet über den YouTube-Player – nichts wird heruntergeladen oder kopiert).
	//
	// Zwei Player im Wechsel (wie zwei Projektoren im Kino): Während Player A sichtbar läuft,
	// startet Player B unsichtbar schon LEAD Sekunden vor seinem Ausschnitt. Beim Schnitt ist
	// YouTubes Start-Einblendung (Pause-Symbol, Titel) längst vorbei – und der Schnitt ist nahtlos.
	//
	// Übergänge wie im Club: Bild UND Ton werden weich übergeblendet (der nächste Track wird
	// hochgeregelt, während der alte leiser wird).
	//
	// clips: [{ id, start, end, label, bpm?, xf? }] · mood: 'day' | 'night' | 'dream' (Seite zwei)
	// Meldet per window-Event 'reel-now' (detail = Video-ID), welcher Clip gerade läuft,
	// und 'reel-ready', sobald das erste Bild da ist.
	//   start: Einstieg (auf eine „Eins“ legen) · end: hier ist der Clip ganz weg
	//   xf:    Übergang am Ende dieses Clips in Sekunden (0 = harter Schnitt auf den Beat);
	//          die Blende beginnt bei end - xf, genau dann ist der nächste Clip bei seinem start.
	import { onMount } from 'svelte';

	let { clips = [], sound = false, mood = 'night' } = $props();

	const LEAD = 5; // Sekunden Vorlauf, bevor ein Ausschnitt sichtbar wird
	const XF = mood === 'day' ? 2.5 : 3.5; // Standard-Überblendung (Bild + Ton), wenn ein Clip kein xf hat
	const xfOf = (c) => (c?.xf ?? XF);
	let curXf = $state(XF); // Dauer der laufenden Bild-Überblendung (für CSS)

	let hosts = $state([]);
	let players = [null, null];
	let front = $state(0); // welcher Player gerade sichtbar ist
	let index = $state(0); // welcher Ausschnitt gerade läuft
	let ready = $state(false); // erst zeigen, wenn der erste Ausschnitt wirklich begonnen hat
	let preloaded = false;
	let synced = 0; // 1 = schon einmal gesprungen
	let rates = [1, 1]; // aktuelle Abspielgeschwindigkeit je Player
	let fadingAudio = false;
	let timer;

	function loadApi() {
		if (window.YT?.Player) return Promise.resolve();
		return new Promise((resolve) => {
			const prev = window.onYouTubeIframeAPIReady;
			window.onYouTubeIframeAPIReady = () => {
				prev?.();
				resolve();
			};
			if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
				const s = document.createElement('script');
				s.src = 'https://www.youtube.com/iframe_api';
				document.head.appendChild(s);
			}
		});
	}

	const clip = (i) => clips[((i % clips.length) + clips.length) % clips.length];

	function hideCaptions(p) {
		try {
			p.unloadModule?.('captions');
			p.unloadModule?.('cc');
		} catch {}
	}

	// Ton nur am sichtbaren Player (außer während einer Überblendung)
	function applySound() {
		if (fadingAudio) return;
		players.forEach((p, i) => {
			if (!p?.mute) return;
			if (sound && i === front) {
				p.unMute();
				p.setVolume(100);
			} else {
				p.mute();
			}
		});
	}

	function makePlayer(host, c, playNow) {
		return new window.YT.Player(host, {
			videoId: c.id,
			host: 'https://www.youtube-nocookie.com',
			playerVars: {
				autoplay: playNow ? 1 : 0, mute: 1, controls: 0, playsinline: 1, rel: 0,
				modestbranding: 1, iv_load_policy: 3, disablekb: 1, fs: 0, cc_load_policy: 0,
				start: Math.max(0, Math.floor(c.start - LEAD))
			},
			events: {
				onReady: (e) => {
					e.target.mute();
					if (playNow) applySound();
					e.target.playVideo(); // beide laufen von Anfang an (der hintere stumm und unsichtbar)
				},
				onStateChange: (e) => {
					if (e.data === window.YT.PlayerState.PLAYING) hideCaptions(e.target);
				}
			}
		});
	}

	function cut() {
		const oldP = players[front];
		const newP = players[1 - front];
		const xf = xfOf(clip(index));
		curXf = xf;
		front = 1 - front; // Bild blendet per CSS über (Dauer = xf, 0 = harter Schnitt)
		index = (index + 1) % clips.length;
		window.dispatchEvent(new CustomEvent('reel-now', { detail: clip(index).id }));
		preloaded = false;
		synced = 0;
		newP?.setPlaybackRate?.(1); // ab dem Schnitt wieder normal schnell
		rates[front] = 1;
		if (sound && xf < 0.15 && oldP?.mute && newP?.unMute) {
			// harter Schnitt: Ton sofort umschalten
			newP.unMute();
			newP.setVolume(100);
			oldP.mute();
		} else if (sound && oldP?.setVolume && newP?.setVolume) {
			// Ton überblenden: alter Track leiser, neuer lauter
			fadingAudio = true;
			newP.setVolume(0);
			newP.unMute();
			const steps = Math.max(1, Math.round(xf * 20));
			let k = 0;
			const fade = setInterval(() => {
				k += 1;
				const x = k / steps;
				newP.setVolume(Math.round(100 * Math.sin((x * Math.PI) / 2)));
				oldP.setVolume(Math.round(100 * Math.cos((x * Math.PI) / 2)));
				if (k >= steps) {
					clearInterval(fade);
					oldP.mute();
					fadingAudio = false;
					applySound();
				}
			}, 50);
		} else {
			applySound();
		}
		// Den alten Player NICHT anhalten: nach einer Pause blendet YouTube beim nächsten Start
		// sein Bedienfeld ein. Er läuft stumm und unsichtbar weiter, bis er den nächsten Ausschnitt lädt.
	}

	function tick() {
		const p = players[front];
		if (!p?.getCurrentTime) return;
		const c = clip(index);
		const t = p.getCurrentTime();
		if (!ready && t >= c.start) {
			ready = true;
			window.dispatchEvent(new CustomEvent('reel-ready'));
			window.dispatchEvent(new CustomEvent('reel-now', { detail: c.id }));
		}
		const cutAt = c.end - xfOf(c);
		const n = clip(index + 1);
		const b = players[1 - front];
		// rechtzeitig den nächsten Ausschnitt im unsichtbaren Player vorlaufen lassen
		if (!preloaded && t >= cutAt - LEAD && clips.length > 1) {
			b?.loadVideoById?.({ videoId: n.id, startSeconds: Math.max(0, n.start - LEAD) });
			b?.mute?.();
			preloaded = true;
		}
		// Taktgenau: Laden/Puffern verschiebt den vorlaufenden (stummen) Player. Statt zu springen
		// (Springen = erneutes Puffern = wieder zu spät) läuft er kurz schneller oder langsamer,
		// bis er genau dort ist, wo er beim Schnitt sein muss. Nur bei großem Abstand einmal springen.
		const left = cutAt - t;
		if (preloaded && left > 0.05 && b?.getPlayerState?.() === 1) {
			const diff = n.start - left - b.getCurrentTime(); // > 0: zu spät, < 0: zu früh
			if (!synced && Math.abs(diff) > 1.2 && left > 2) {
				b.seekTo(n.start - left + 0.3, true);
				synced = 1;
			} else {
				const a = Math.abs(diff);
				const rate = a < 0.03 ? 1 : diff > 0 ? (a > 0.4 ? 1.5 : 1.25) : a > 0.4 ? 0.5 : 0.75;
				if (rate !== rates[1 - front]) {
					b.setPlaybackRate?.(rate);
					rates[1 - front] = rate;
				}
			}
		}
		if (t >= cutAt && preloaded) cut();
	}

	onMount(() => {
		let alive = true;
		loadApi().then(() => {
			if (!alive || !clips.length) return;
			players[0] = makePlayer(hosts[0], clip(0), true);
			players[1] = makePlayer(hosts[1], clip(1), false);
			if (import.meta.env.DEV) window.__ytPlayers = players; // nur zum Testen
			timer = setInterval(tick, 40); // fein getaktet, damit Schnitte auf dem Beat landen
		});
		// Im Hintergrund pausiert YouTube die Player – beim Zurückkommen einfach weiterspielen
		const wake = () => {
			if (document.visibilityState !== 'visible') return;
			players.forEach((p) => p?.getPlayerState?.() === 2 && p.playVideo());
		};
		document.addEventListener('visibilitychange', wake);
		return () => {
			document.removeEventListener('visibilitychange', wake);
			alive = false;
			clearInterval(timer);
			players.forEach((p) => p?.destroy?.());
		};
	});

	$effect(() => {
		sound; // bei jedem Umschalten anwenden
		front;
		applySound();
	});
</script>

<div class="reel {mood}" class:ready style="--xf:{curXf}s">
	{#each [0, 1] as i}
		<div class="frame" class:front={front === i}><div bind:this={hosts[i]}></div></div>
	{/each}
	<div class="tint"></div>
	{#if ready && clip(index)}
		<p class="now">♪ <em>{clip(index).label}</em></p>
	{/if}
</div>

<style>
	.reel {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: #0b090c;
		container-type: size; /* Video füllt den eigenen Kasten (ganzer Bildschirm oder Raster-Kasten) */
	}
	.frame {
		position: absolute;
		inset: 0;
		opacity: 0;
		transition: opacity var(--xf) ease-in-out;
	}
	/* nur der vordere Player ist sichtbar – und erst, wenn der Ausschnitt begonnen hat */
	.ready .frame.front {
		opacity: 1;
	}
	/* Video bildschirmfüllend (16:9 zuschneiden), Klicks gehen nicht ans Video */
	.frame :global(iframe) {
		position: absolute;
		top: 50%;
		left: 50%;
		width: max(100cqw, 177.78cqh);
		height: max(100cqh, 56.25cqw);
		transform: translate(-50%, -50%) scale(1.12); /* Ränder (Titel, Logo) abschneiden */
		border: 0;
		pointer-events: none;
	}
	/* Nacht: Retro – weich, ausgeblichen, lavendel, langsame Überblendung */
	.night .frame { filter: blur(1.6px) saturate(0.55) brightness(0.6) contrast(0.9); }
	/* Tag: hell, klar, leicht überbelichtet wie Morgenlicht */
	.day .frame { filter: saturate(1.12) contrast(1.04) brightness(1.06); }
	.day .frame :global(iframe) { transform: translate(-50%, -50%) scale(1.2); }
	.tint {
		position: absolute;
		inset: 0;
		mix-blend-mode: color;
		pointer-events: none;
	}
	.night .tint { background: radial-gradient(ellipse at 50% 40%, #8f95e0, #2a2450 80%); opacity: 0.6; }
	.reel::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, rgb(11 9 12 / 0.78), rgb(11 9 12 / 0.25) 55%, rgb(11 9 12 / 0.5));
		pointer-events: none;
	}
	.day::after {
		background: linear-gradient(90deg, rgb(0 0 0 / 0.35), transparent 50%);
	}
	.now {
		position: absolute;
		right: 130px;
		top: calc(7vh + 18px);
		z-index: 2;
		margin: 0;
		font: italic 400 17px/1.3 var(--display);
		color: var(--cream-dim);
		letter-spacing: 0.02em;
	}
	.day .now { top: 22px; color: #fff; text-shadow: 0 1px 6px rgb(0 0 0 / 0.6); }
	/* Seite zwei: weich, leicht ausgeblichen, etwas Glanz – aber das Bild bleibt klar */
	.dream .frame { filter: saturate(0.85) brightness(0.95) contrast(0.94); }
	.dream .frame :global(iframe) { transform: translate(-50%, -50%) scale(1.35); }
	.dream .tint { background: radial-gradient(ellipse at 50% 45%, transparent 55%, rgb(14 12 24 / 0.55)); mix-blend-mode: normal; }
	.dream::after { background: none; }
	.dream .now { display: none; }
	@media (prefers-reduced-motion: reduce) {
		.frame { transition: none; }
	}
</style>
