# Credits

Everything visual in Odds Lab is original: the mascot Ace, the map scenery, the cards, chips, wheel and dice are inline SVG drawn for this project. Sounds are synthesized in the browser with the Web Audio API (`src/store/sound.ts`); there are no audio files.

## Fonts

Both fonts are self-hosted (Latin subset only) from the Fontsource packages and licensed under the [SIL Open Font License 1.1](https://openfontlicense.org).

| Font    | Used for          | Package                              | Copyright                                                                            |
| ------- | ----------------- | ------------------------------------ | ------------------------------------------------------------------------------------ |
| Fredoka | Headings, buttons | `@fontsource-variable/fredoka` 5.3.1 | Copyright 2016 The Fredoka Project Authors (https://github.com/hafontia/Fredoka-One) |
| Nunito  | Body text and UI  | `@fontsource-variable/nunito` 5.3.1  | Copyright 2014 The Nunito Project Authors (https://github.com/googlefonts/nunito)    |

## Libraries

| Library           | Used for                                                                       | Licence |
| ----------------- | ------------------------------------------------------------------------------ | ------- |
| `canvas-confetti` | Confetti for a new ★★★ or a boss clear (lazy-loaded, off under reduced motion) | ISC     |

The rest of the dependencies are listed in `package.json`.
