# Fysio Plan Calendar – Akilles Senerehabilitering

Interaktiv treningsplan og kalender for opptrening etter akillesseneruptur, fra **15. september 2026 til 25. januar 2027** (uke 24–42).

## Innhold

- **Interaktiv Web-App (`index.html`)**:
  - Kompakt visning der alt passer på én skjerm uten unødvendig scrolling.
  - Git commit-stats kalenderrutenett med fargede firkanter og fargekoding for treningsdager, hviledager og fullførte dager.
  - Enkel dag-velger med neste/forrige og hurtigknapp for «I dag».
  - Sju øvelser i to grupper, **muskelbygging** og **spenst**. Kryss av det du faktisk gjør. Hele listen må ikke tas samme økt.
  - Teller per økt, for eksempel «3 av 7», og per gruppe, for eksempel «2 av 3».
  - Samme øvelsesliste følger med til neste treningsdag. Kryssene gjelder bare den dagen.
  - Knapp for å markere økten som trent, også når bare noen bokser er krysset av. Dagen blir grønn.
  - Direkte lokal lagring i nettleseren (`localStorage`).
  - Lyst og mørkt tema.
  - Serie av trente økter, neste merke (5, 10, 25, 40, 60) og måling av høyre legg fra 36 cm mot 37 cm.
  - Håndtering av overhoppet dag («Hopp over dag») med to valg:
    - **Hopp over og forskyv planen videre:** Rekalkulerer resten av planen slik at neste hviledag blir en treningsdag og annenhver-dag-rytmen bevares.
    - **Hopp over uten å forskyve:** Dagens økt utgår helt, og resten av dagene forblir som opprinnelig planlagt.
    - Mulighet for å angre / tilbakestille overhoppet dag når som helst.
  - Kort guide med faner: slik trener du, muskelbygging og spenst.
  - Øvelseslisten kan endres. Endringen gjelder alle økter.
- **Treningsplan i Markdown (`TRENINGSPLAN.md`)**:
  - Fullstendig sjekkliste (`- [ ]`) og øvelsesbeskrivelser for manuell sporing i GitHub, Obsidian eller Notion.
- **Kjernelogikk og Enhetstester (`tracker-core.js` & `tests/`)**:
  - Testet med Node.js sitt innebygde testverktøy (`node --test`).

## GitHub Pages

Appen er klargjort for automatisk publisering på GitHub Pages via GitHub Actions:
- **URL etter publisering:** `https://dagjomar.github.io/fysio-plan-calendar/`
- **Aktivering i repo-innstillinger på GitHub:**
  1. Gå til repositoriets **Settings** &rarr; **Pages**.
  2. Under **Build and deployment** / **Source**, velg **GitHub Actions** (eller **Deploy from a branch** &rarr; velg `main` og `/ (root)`).
  3. Når pull requesten merges til `main`, rulles web-appen automatisk ut og er tilgjengelig umiddelbart på mobilen din.

## Komme i gang

### Bruk på Mobil (PWA / Web-app på hjemskjermen)
Appen er bygget som en Progressive Web App (PWA) optimalisert spesielt for mobilbruk:
- **iPhone / iOS (Safari):** Åpne siden, trykk på **Del**-ikonet (firkant med pil opp) og velg **«Legg til på Hjem-skjerm»**. Da åpner den seg som en fullverdig app uten nettleserlinjer.
- **Android (Chrome):** Åpne siden, trykk på menyen med tre prikker øverst til høyre og velg **«Installer app»** eller **«Legg til på startsiden»**.
- **Offline-støtte:** Service Worker sørger for at appen fungerer selv uten internettilkobling når du trener i treningssenteret eller på farten. Avkrysninger og leggmål lagres lokalt i telefonens minne.

### Åpne direkte i nettleseren
Du kan åpne filen `index.html` direkte i en hvilken som helst nettleser på datamaskin, nettbrett eller mobil.

### Kjøre lokal utviklingsserver
```bash
npm start
```
Eller med Python:
```bash
python3 -m http.server 3000
```
Gå deretter til `http://localhost:3000` i nettleseren.

### Kjøre enhetstester
```bash
npm test
```

## Nøkkelprinsipper frem til 25. januar 2027
1. **Høyre legg:** 36 cm nå, mål 37 cm, lik venstre bein.
2. **Muskelbygging:** ett-beins tåhev med manual i høyre hånd, 3 sett × 8, deretter drop-sett.
3. **Spenst:** raske tåhev på gulv med begge bein, så lave hopp på trappetrinn. Videre mot cageball og skøyter.
4. **Annenhver dag:** senen trenger 36–48 timer mellom øktene.
5. **24-timers-regelen:** smerte under økten kan ligge på 3–4/10. Neste morgen skal den være tilbake til det vanlige.
6. **Tempo på styrke:** 3 sekunder opp, 2 sekunder hold, 3 sekunder kontrollert ned.
