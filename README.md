# Fretwell, a sample guitar shop site

    pnpm install
    pnpm dev      # work on it
    pnpm build    # static site in dist/, host it anywhere

- Shop name, address, hours and phone: `src/shop.json`
- Page text: `index.html`, `know-your-guitar.html`
- Guitar parts, descriptions and close-up angles: `src/parts.js`
- Colours and type: top of `src/style.css`

The guitar is built by `blender/build_guitar.py` (run inside Blender with `ROOT` set to this folder),
stills by `blender/render_stills.py`, then `./blender/pack.sh` compresses everything for the web.
The shop name on the headstock and the paper label is set in `build_guitar.py`.
