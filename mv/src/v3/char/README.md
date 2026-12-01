# v3 character assets (Puppet manifests)

`src/v3/Puppet.tsx` draws every pose from a manifest, so swapping in new or final art is a copy step.

- Manifest (the `meta.json` contract of `$SP/work/charlib/STYLE.md`): `src/v3/char/<pose>.json`
  (`canvas`, `base_expression`, `base_cut`, `expressions{name:{patch,x,y,w,h}}`, `anchors{face_center, eyes, mouth, head_box, ...}`).
- Images: `public/char/<pose>/base_cut.png` and one `public/char/<pose>/<expr>.png` per patch
  (the manifest's `patches/<expr>.png` path is resolved by file name).
- Registry: `POSES` in `src/v3/Puppet.tsx` imports each manifest. A NEW pose needs one import line there;
  updated art for an existing pose needs only the copy below. A pose that is not registered renders as a neutral
  placeholder box with its name, so layout and timing still work.

## Copy recipe (run from `mv/`)

```bash
SP=/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad
LIB=$SP/work/charlib/poses
for p in bust_point bust_sing full_front; do        # add new poses here (and in POSES)
  mkdir -p public/char/$p
  cp "$LIB/$p/base_cut.png" public/char/$p/
  cp "$LIB/$p"/patches/*.png public/char/$p/
  cp "$LIB/$p/meta.json" src/v3/char/$p.json
done
```

Copied on 2026-12-01 09:33 UTC from the library state at that time (all three poses had meta.json).
Expressions used by the sample: bust_point = shout (base), serene, sing_o, sing_m, pout, blink;
bust_sing = sing_closed (base), closed_m, happy; full_front = serene (base), surprised.

## How the Puppet uses a manifest
- Expressions are hard swaps: the base expression is `base_cut.png` alone; any other expression overlays its patch at (x, y).
- `FaceKey.keepEyes` keeps one expression's eyes and swaps only an elliptical mouth region (around `anchors.mouth`)
  from another expression (e.g. pout eyes + shout mouth). This relies on patches being pixel-aligned to the base
  (face_patch.py output, shift ~0.2 px).
- Placement pins: `eyes` (midpoint of `anchors.eyes`), `face` (`face_center`), `mouth`, `feet` (`center_x`, `feet_baseline_y`).
- The charcoal silhouette shadow is the base_cut alpha, so it follows any art update automatically.
