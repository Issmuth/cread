# Bundled fonts

Each file is named after the family name the Font_Loader registers it under (`faceName()` in
`src/theme/fonts.ts`), and `src/theme/fontAssets.ts` maps those names to the files.

The files are the static TrueType instances that the Google Fonts CSS API serves for the
Prototype's font link in `design/index.html`, plus Literata 400 Italic (`.scrap`) and Courier Prime
400 and 700 (the typed role, Requirement 6.2):

```
https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Cinzel:wght@600;700;800;900&family=Cinzel+Decorative:wght@700;900&family=Lexend:wght@400;600&family=Literata:ital,wght@0,400;0,600;1,400&family=Montserrat:wght@500;600;700&family=Orbitron:wght@500;700;800&family=Courier+Prime:wght@400;700
```

Requested with a non-browser user agent (`curl/8.0`), the API returns one full `.ttf` per face.
All eight families are under the SIL Open Font License 1.1; each family's licence, from
`github.com/google/fonts/tree/main/ofl/<family>`, is in `licenses/`.
