# Camera Lucida

**[Open Camera Lucida](https://peterkuo.github.io/camera-lucida/)** · **[Explore more apps by TaiOne](https://peterkuo.github.io/webApps/)**

A minimalist offline digital **Camera Lucida** (optical tracing mirror) for phones, tablets, and desktop browsers. Rest your phone on a tall cup or stand above your paper, point the rear camera at your sheet and pen, and trace over a semi-transparent reference image or live Sobel edge outline. **100% offline, zero uploads.**

## Key features

- **Live rear-camera overlay**: View real paper and pen underneath your reference guide via `getUserMedia` (HTTPS / `localhost`). Falls back smoothly to a matte sketch-paper preview when opened without a camera or via `file://`.
- **Local photo import & built-in geometric studies**: Load any image from your device (or drag and drop on desktop) strictly in memory. Includes 5 procedural offline studies: Still life (sphere & cube), Botanical vase, Perspective archway, Head proportion grid, and Composition grid.
- **One-tap Sobel edge extractor**: Extract crisp outlines in pure JavaScript with cached gradient magnitudes for smooth threshold tuning. Switch between **Dark ink** (transparent over white paper), **Light chalk** (for dark surfaces), and **White sheet** (opaque line drawing).
- **Direct gestures & lock mode**: Drag with one finger to position, pinch with two fingers to zoom and rotate (or use mouse wheel / keyboard arrows, `+`/`-`, `[`/`]`, `E` edges, `L` lock, `R` reset). Mirror horizontally and tune opacity from the thumb bar. Tap **Lock** to freeze the canvas and hide controls while sketching.
- **18 languages & RTL support**: Automatic detects your browser's primary language (falling back to English), or choose manually.
- **Zero-upload privacy**: All images, video frames, and edge calculations remain exclusively on your device. No account, no external CDN, no silent-audio wake tricks (uses native Screen Wake Lock with a toggle in Help).

## Limitations

- Browsers restrict live camera access (`getUserMedia`) to HTTPS sites or `localhost`. In plain HTTP LAN previews or saved `offline.html` files opened via `file://`, use the built-in paper preview backdrop to load images and test Sobel filters.
- Built-in practice images are drawn procedurally via Canvas; imported photos are automatically scaled down on load (max 1400px photo / 720px edge map) to stay responsive on mobile devices.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/camera-lucida/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, images, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it safely without interrupting active tracing.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone fixed-version file. The saved file never updates itself, even online; download again for a newer version.

- **iPhone / iPad**: Open in Safari → **Share** → **Add to Home Screen** → **Add**.
- **Android**: Open in Chrome → **⋮** menu → **Install** or **Add to Home screen**.

## Version history

Open **Help (?)** and expand **Version history** while online to open or download older published standalone releases with isolated storage. The first release (`v001 · Beta`) has an empty archive list.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [the preview](http://127.0.0.1:4173/). To publish a clean `main` branch after authorization, fill `tools/directory-names.json` (already complete for 18 languages) and run `node tools/publish.mjs` (or enqueue via `../webapp-kit/tools/publish-app.mjs camera-lucida --publish --queue`).

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
