// Die Video-Sets der Seite: 'tag' = Startseite (laut), 'leise' = Seite zwei (/zwei, ruhig).
//
// video.id:    YouTube-ID aus dem Link, z. B. https://www.youtube.com/watch?v=XXXXXXXXXXX -> 'XXXXXXXXXXX'
//              (leer lassen = Platzhalter)
// video.start / video.end: Ausschnitt in Sekunden
// hue:         Farbton der Dämmerung im Hintergrund (Tag warm, Nacht kühl)
// lines:       Sätze für Szene 1 (Uhr) und Szene 2 (Stimmen) – Platzhalter, in eigenen Worten umschreiben

export const chapters = [
	{
		key: 'tag',
		word: 'eins',
		title: '', // Kapitelname folgt
		subtitle: 'der Tag · 10 – 20 Uhr',
		hue: 55,
		lines: ['Tagsüber ist alles laut.', 'Die Stimmen des Tages'],
		video: { id: '', start: 0, end: 30, label: 'Girl, so confusing – Charli xcx' },
		// Live-Schnitt aus offiziellen YouTube-Videos (id, Start-/Endsekunde) – Zeiten frei anpassbar
		// Set vom artsy Morgen zur Party: twigs → Arca → ROSALÍA → SOPHIE → Slayyyter → Kesha
		// bpm: Tempo (Beatport/Mixgraph/Karaoke-Version; SOPHIE unbekannt → per Tap-Tempo bestimmen)
		// xf:  Übergang am Ende des Clips in s – 0 = harter Schnitt auf den Beat (bei großen Tempo-Sprüngen)
		// Längen = ganze Takte ab start. Feinjustieren im Schnitt-Werkzeug: /schnitt
		reel: [
			{ id: 'KnGSVIZGkQo', start: 150, end: 170.14, bpm: 143, xf: 0, label: 'Eusexua – FKA twigs' },
			{ id: 'NL-tvd8jeBc', start: 195.05, end: 215.26, bpm: 95, xf: 2.53, label: 'Prada/Rakata – Arca' },
			{ id: '6o7bCAZSxsg', start: 20, end: 39.2, bpm: 100, xf: 0, label: 'SAOKO – ROSALÍA' },
			{ id: 'es9-P1SOeHU', start: 60, end: 82, bpm: null, xf: 0, label: 'Faceshopping – SOPHIE' },
			{ id: 'hhvW8qB-W3M', start: 48, end: 69.49, bpm: 134, xf: 0.45, label: 'BEAT UP CHANEL$ – Slayyyter' },
			{ id: 'AVu5p2DMIf8', start: 60, end: 79.35, bpm: 124, xf: 0, label: 'ACCELERANDO – Grimes' }
		]
	},
	{
		// Seite zwei (/zwei): ruhig, dreamy, lose Collage. Jedes Video ist ein eigenes Bildstück;
		// der Ton wandert von Stück zu Stück und blendet dabei weich über. Ausschnitte nach Gefühl –
		// feinjustieren in cuts.json. Auswahl nach Stimmung, nicht nach Hörzeit.
		key: 'leise',
		word: 'zwei',
		title: '',
		subtitle: '',
		hue: 270,
		lines: [],
		video: { id: '', start: 0, end: 30, label: '' },
		reel: [
			{ id: 'cE6wxDqdOV0', start: 54, end: 88, zoom: 1.75, label: 'Video Games – Lana Del Rey' },
			{ id: 'ImKY6TZEyrI', start: 62, end: 96, label: 'Fade Into You – Mazzy Star' },
			{ id: 'ANmL7LvNzdw', start: 40, end: 74, label: 'Party Girl – Michelle Gurevich' },
			{ id: 'vx4kLgnFexo', start: 38, end: 72, label: 'My Love Mine All Mine – Mitski' },
			{ id: 'xu-t3tqDyAY', start: 70, end: 104, label: 'Crush – Ethel Cain' },
			{ id: 'qooWnw5rEcI', start: 50, end: 84, label: 'Nobody – Mitski' },
			{ id: '_n4eVWOxOBM', start: 60, end: 94, label: 'Russian Romance – Michelle Gurevich' },
			{ id: '83yYI2bWN0U', start: 60, end: 94, label: 'If I Leave – Mitski' },
			{ id: 'NqGQIO2m3YQ', start: 60, end: 94, label: 'First Six Months of Love – Michelle Gurevich' }
		]
	}
];
