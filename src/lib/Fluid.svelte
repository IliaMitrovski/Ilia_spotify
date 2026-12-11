<script>
	// Flüssiger 3D-Strang: ein glatter, farbiger Strang läuft mittig durch den Streifen.
	// Dicke = Minuten je Woche (series aus site.weekly_minutes); die Wochen wandern mit dem Strang nach rechts.
	// Gerendert mit einem kleinen WebGL-Shader (Raymarching, Stränge laufen weich ineinander), kein Bild, kein Video.
	import { onMount } from 'svelte';

	// dir = 1: Wochen laufen von links nach rechts, dir = -1: von rechts nach links.
	// ground = Hintergrund in Kontrastfarbe zum Pink ('white', 'trip' = Blau/Violett-Marmor, 'blue', 'lime').
	// tint = Farbe des Strangs ('yellow', 'blue', 'black').
	// beat = true: pulsiert wie ein Bass-Schlag im Tempo (BPM) des Videos, das gerade Ton hat (clips aus scenes.js).
	let { series = [], speed = 0.8, dir = 1, ground = 'white', tint = 'yellow', beat = false, clips = [], motion = true } = $props();
	// tint darf auch eine Liste sein: ['black', 'blue', 'black'] = drei Stränge als Zopf in einem Kasten
	const tints = $derived(Array.isArray(tint) ? tint.slice(0, 3) : [tint]);
	const TINTS = {
		yellow: [[1.0, 0.88, 0.0], [1.0, 0.95, 0.45], [0.93, 0.6, 0.0]],
		blue: [[0.16, 0.38, 1.0], [0.48, 0.64, 1.0], [0.04, 0.13, 0.55]],
		black: [[0.07, 0.07, 0.08], [0.32, 0.32, 0.35], [0.0, 0.0, 0.0]]
	};

	let canvas;
	const N = 64; // so viele Wochen passen höchstens gleichzeitig in den Streifen
	const SP = 0.55; // Abstand zweier Wochen (Welt-Einheiten, Streifenhöhe = 1)
	const GROUNDS = {
		lime: [[0.62, 0.9, 0.06], [0.8, 1.0, 0.22]],
		trip: [[0.04, 0.1, 0.62], [0.16, 0.5, 1.0]],
		white: [[0.93, 0.93, 0.94], [1.0, 1.0, 1.0]],
		blue: [[0.1, 0.27, 0.92], [0.22, 0.46, 1.0]]
	};

	const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
	const FRAG = `
precision highp float;
uniform vec2 res; uniform float time; uniform float scroll; uniform float dir; uniform sampler2D hs;
uniform vec3 g0; uniform vec3 g1; uniform float streak; uniform float kick; uniform float count;
uniform vec3 c0; uniform vec3 c1; uniform vec3 c2;
const float SP = ${SP.toFixed(3)};
const float N = ${N}.;

// Hintergrund: weich, bei 'trip' mit Schlieren
vec3 bg(vec2 uv){
	vec2 w = uv + 0.35 * vec2(sin(uv.y * 3.1 + time * 0.5), sin(uv.x * 0.8 - time * 0.4));
	float f = 0.5 + 0.5 * sin(w.x * 1.6 + 2.2 * sin(w.y * 2.4 + time * 0.35) + time * 0.25);
	vec3 c = mix(g0, g1, smoothstep(0.15, 0.85, f));
	return mix(c, vec3(0.45, 0.12, 0.95), streak * 0.35 * smoothstep(0.6, 1., sin(w.x * 0.7 - time * 0.2)));
}

// Wochenwert an Stelle x, zwischen zwei Wochen weich übergeblendet
float week(float x){
	float W = res.x / res.y * 0.5;
	float u = (x + W) / SP + fract(scroll);
	float i = floor(u), f = fract(u);
	float a = texture2D(hs, vec2((i + 0.5) / N, 0.5)).r, b = texture2D(hs, vec2((i + 1.5) / N, 0.5)).r;
	return mix(a, b, f * f * (3. - 2. * f));
}

// Mittellinie von Strang i: einzeln ruhig geschwungen, zu dritt als Zopf umeinander
vec2 mid(float x, float i){
	float ph = i * 2.094;
	if (count < 1.5) return vec2(0.12 * sin(x * 0.75 - time * 0.7), 0.2 * cos(x * 0.45 - time * 0.4));
	float f = 0.5 + 0.13 * i;   // jeder Strang schwingt in seinem eigenen Rhythmus → kein starres Seil
	return vec2(0.17 * sin(x * f - time * (0.5 + 0.15 * i) + ph) + 0.04 * sin(x * 1.9 + time * 0.6 + ph),
	            0.26 * cos(x * f * 0.8 - time * 0.45 + ph));
}

// Dicke von Strang i: Wochenminuten + zähe Tropfen, die den Strang entlang wandern + Bass-Schlag
float rad(float x, float i, float v){
	float ph = i * 2.094;
	float base = count < 1.5 ? 0.1 + 0.27 * v : 0.08 + 0.2 * v;
	float drop = 1. + 0.32 * pow(0.5 + 0.5 * sin(x * 1.6 - time * 1.05 + ph * 1.3), 3.);
	float wob = 1. + 0.06 * sin(x * 3.4 + time * 1.6 + ph) + 0.04 * sin(x * 5.1 - time * 2.3);
	return base * drop * wob * (1. + 0.14 * sin(time * 2.2 - x * 1.4)) * (1. + 0.45 * kick);
}

float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }

// Abstand zur Flüssigkeit; d3 = Abstand je Strang (für die Farbe)
float map(vec3 p, out vec3 d3){
	float x = p.x * dir;
	float v = week(x);
	d3 = vec3(9.);
	float d = 9.;
	for (int k = 0; k < 3; k++) {
		float i = float(k);
		if (i >= count) break;
		float di = length(p.yz - mid(x, i)) - rad(x, i, v);
		d3[k] = di;
		d = k == 0 ? di : smin(d, di, 0.13);   // Stränge fließen ineinander, wo sie sich berühren
	}
	return d;
}

vec3 nrm(vec3 p){
	vec3 dd; vec2 e = vec2(0.0015, -0.0015);
	return normalize(e.xyy * map(p + e.xyy, dd) + e.yyx * map(p + e.yyx, dd) + e.yxy * map(p + e.yxy, dd) + e.xxx * map(p + e.xxx, dd));
}

void main(){
	vec2 uv = (gl_FragCoord.xy - 0.5 * res) / res.y;
	vec3 ro = vec3(uv, -2.), rd = vec3(0., 0., 1.);
	float t = 1.3; bool hit = false; vec3 p; vec3 d3;
	for (int i = 0; i < 56; i++) {
		p = ro + rd * t;
		float d = map(p, d3);
		if (d < 0.001) { hit = true; break; }
		t += d * 0.8;
		if (t > 2.8) break;
	}
	vec3 col = bg(uv);
	if (hit) {
		vec3 n = nrm(p);
		// Farbe: der Strang, dem dieser Punkt am nächsten ist (weich gemischt, wo sie ineinanderlaufen)
		vec3 w = exp(-max(d3, 0.) * 35.);
		if (count < 1.5) w = vec3(1., 0., 0.);
		if (count < 2.5) w.z = 0.;
		vec3 base = (c0 * w.x + c1 * w.y + c2 * w.z) / max(w.x + w.y + w.z, 1e-4);
		float c = max(dot(n, -rd), 0.);
		float fr = pow(1. - c, 2.5);
		col = mix(base * 0.5, base, smoothstep(-0.95, 0.3, n.y));   // unten dunkler
		col = mix(col, base * 0.4, fr * 0.5);                      // Kanten satt
		// nass glänzend wie dicke Flüssigkeit: kleine, scharfe Lichtpunkte, kein Leuchten
		vec3 r = reflect(rd, n);
		col += vec3(1.) * pow(max(dot(r, normalize(vec3(-0.35, 0.65, -0.68))), 0.), 70.) * 0.6;
		col += vec3(1.) * pow(max(dot(r, normalize(vec3(0.45, 0.35, -0.82))), 0.), 120.) * 0.35;
		col += vec3(1.) * smoothstep(0.7, 0.86, n.y) * smoothstep(0.97, 0.86, n.y) * 0.18;
	} else {
		// weicher Schatten unter der Flüssigkeit
		float sd = 9.;
		float x = uv.x * dir, v = week(x);
		for (int k = 0; k < 3; k++) {
			float i = float(k);
			if (i >= count) break;
			sd = min(sd, abs(uv.y + 0.06 - mid(x, i).x) - rad(x, i, v));
		}
		col *= 1. - 0.09 * exp(-max(sd, 0.) * 10.);
	}
	gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
}`;

	onMount(() => {
		const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
		if (!gl) return;
		const sh = (type, src) => {
			const s = gl.createShader(type);
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
			return s;
		};
		const pr = gl.createProgram();
		gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
		gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
		gl.linkProgram(pr);
		gl.useProgram(pr);
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		const loc = gl.getAttribLocation(pr, 'p');
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
		const U = (n) => gl.getUniformLocation(pr, n);
		const uRes = U('res'), uTime = U('time'), uScroll = U('scroll');
		const [g0, g1] = GROUNDS[ground] ?? GROUNDS.white;
		gl.uniform3fv(U('g0'), g0);
		gl.uniform3fv(U('g1'), g1);
		gl.uniform1f(U('streak'), ground === 'white' ? 0 : 1);
		const col = (k) => (TINTS[tints[k] ?? tints[0]] ?? TINTS.yellow)[0];
		gl.uniform3fv(U('c0'), col(0));
		gl.uniform3fv(U('c1'), col(1));
		gl.uniform3fv(U('c2'), col(2));
		gl.uniform1f(U('count'), tints.length);
		const uKick = U('kick');
		// Bass-Puls: Spielposition des lauten Videos mitlesen, Takt aus dessen BPM
		let pos = null;
		const onTime = (e) => {
			const c = clips.find((k) => k.id === e.detail.id);
			pos = c?.bpm ? { bpm: c.bpm, start: e.detail.start, t: e.detail.t, at: performance.now() } : null;
		};
		const onSound = (e) => { if (!e.detail) pos = null; };
		if (beat) { window.addEventListener('videobox-time', onTime); window.addEventListener('videobox-sound', onSound); }
		const kickNow = (now) => {
			if (!pos || now - pos.at > 600) return 0;
			const tt = pos.t + (now - pos.at) / 1000;
			const ph = (((tt - pos.start) * pos.bpm) / 60) % 1; // 0 = Schlag (Schnitte liegen auf dem Takt)
			return Math.exp(-ph * 6) * (ph < 0 ? 0 : 1);
		};
		gl.uniform1f(U('dir'), dir < 0 ? -1 : 1);
		// Wochenwerte als 64×1-Textur (eine Zeile Graustufen), weich interpoliert
		const tex = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

		// Dicke: leicht gestauchte Skala (Potenz 0,6), damit leise Wochen noch sichtbar sind; 0 Minuten = dünnster Strang
		const max = Math.max(1, ...series);
		const raw = series.map((v) => (v > 0 ? 0.06 + 0.94 * Math.pow(v / max, 0.6) : 0));
		// leicht geglättet (Mittel über 3 Wochen), damit der Strang nicht zappelt
		const norm = raw.map((v, i) => (raw[i - 1] ?? v) * 0.25 + v * 0.5 + (raw[i + 1] ?? v) * 0.25);
		const hs = new Uint8Array(N);

		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || !motion;
		let visible = true, raf = 0, t0 = performance.now();
		const io = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			if (visible && !raf) raf = requestAnimationFrame(frame);
		});
		io.observe(canvas);

		function size() {
			const dpr = Math.max(1.5, Math.min(devicePixelRatio || 1, 2)) /* feiner rechnen = glatte Kanten */;
			const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
			if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
			gl.viewport(0, 0, w, h);
			gl.uniform2f(uRes, w, h);
		}

		function frame(now) {
			raf = 0;
			size();
			const t = reduce ? 0 : (now - t0) / 1000;
			const s = t * speed; // Wochen, die schon durchgelaufen sind
			const first = Math.floor(s);
			// Stelle k zeigt die Woche (first - k): neue Wochen kommen links herein und wandern nach rechts
			for (let k = 0; k < N; k++) {
				const w = (((first - k) % norm.length) + norm.length) % norm.length;
				hs[k] = Math.round((norm[w] ?? 0) * 255);
			}
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, N, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, hs);
			gl.uniform1f(uTime, t);
			gl.uniform1f(uKick, beat && !reduce ? kickNow(now) : 0);
			gl.uniform1f(uScroll, -s);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			if (!reduce && visible) raf = requestAnimationFrame(frame);
		}
		raf = requestAnimationFrame(frame);
		const ro = new ResizeObserver(() => { if (!raf) raf = requestAnimationFrame(frame); });
		ro.observe(canvas);
		return () => { window.removeEventListener('videobox-time', onTime); window.removeEventListener('videobox-sound', onSound); cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
	});
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
	canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; background: #fff; }
</style>
