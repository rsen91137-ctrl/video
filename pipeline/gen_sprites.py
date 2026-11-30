"""Generate character sprites with nano-banana-pro using the sheet + style ref + anchor sprite."""
import sys, os, json
SP = os.environ.get('MV_WORK', os.path.abspath('.'))
sys.path.insert(0, SP + '/scripts')
import rep

ART = SP + '/work/art'
OUT = ART + '/sprites_raw'
os.makedirs(OUT, exist_ok=True)

BASE = """Image 1 is the character design sheet. Image 2 is ONLY an art-style reference (ignore its character, cat ears, maid outfit, colors and background). Image 3 is the target rendering of our character: match its face, hair, outfit, halo and art style exactly.
Draw the same girl as in image 3. {pose}
Keep her design: very long straight orange hair, large amber-orange eyes with star-shaped highlights, orange sunburst flower hair ornament with a black ribbon and white lace tails, white blouse with a black bow tie and a small orange flower brooch, short white capelet with orange sunburst embroidery, black corset, white skirt with orange and black panels, and a thin glowing golden halo floating above her head.
Art style: cute VTuber Live2D-model look, chibi-leaning proportions, clean lineart, flat cel shading, soft blush. Expression: {expr}
{bg}"""

WHITE = "Plain pure white background. No text, no watermark, no other characters."

SPRITES = {
    "sing_closed": dict(pose="Half-body portrait from the waist up, facing slightly to the right, eyes closed, mouth open singing passionately, one hand clenched into a small fist in front of her chest.", expr="blissful and proud, eyes closed, singing.", ar="4:3"),
    "full_stand": dict(pose="Full-body standing pose from head to boots, facing the viewer, holding the brown leather book against her chest with both arms.", expr="calm, aloof, regal, with a faint confident smile.", ar="3:4"),
    "bed_sleepy": dict(pose="Half-body from the chest up, holding a smartphone with both hands in front of her chest and looking down at it, slightly messy hair.", expr="extremely sleepy, eyes squeezed shut like '> <' with tiny tears, wobbly mouth, drowsy blush.", ar="4:3"),
    "surprised": dict(pose="Half-body from the chest up, holding a smartphone with both hands in front of her chest.", expr="suddenly wide awake and startled, eyes wide open with sparkles, small open mouth, a sweat drop on her cheek.", ar="4:3"),
    "front_calm": dict(pose="Half-body portrait from the waist up, facing the viewer directly, arms relaxed down at her sides.", expr="calm and thoughtful with a hint of puzzlement, as if something feels strangely familiar, slightly tilted head.", ar="4:3"),
    "realize": dict(pose="Half-body portrait from the waist up, facing the viewer, one index finger raised beside her face.", expr="sudden realization, eyes wide and shining, mouth open in an 'Ah!' shape, a tiny sparkle near her head.", ar="4:3"),
    "present": dict(pose="Half-body from the waist up, facing the viewer, leaning forward slightly with both palms placed flat on a table edge at the very bottom of the image (do not draw the table, just her hands resting at the bottom edge).", expr="serious, dignified and authoritative, like a commander giving a report.", ar="4:3"),
    "deadpan_laptop": dict(pose="Half-body from the waist up, holding an open silver laptop with both hands in front of her, the screen facing away from the viewer.", expr="deadpan and speechless, half-lidded flat eyes, a big sweat drop, tiny straight-line mouth.", ar="4:3"),
    "walk_side": dict(pose="Full-body side view walking to the right, from head to boots, long hair flowing behind her, book held at her side.", expr="calm and elegant, gently smiling.", ar="3:4"),
    "peek": dict(pose="Only her head, shoulders and one hand visible as she peeks out from behind the left edge of the image, body hidden off-frame to the left, NO halo (she has hidden it).", expr="curious and sneaky, big round eyes.", ar="1:1"),
    "proud_smile": dict(pose="Half-body portrait from the waist up, one hand on her hip and the other hand raised elegantly with an open palm, facing slightly to the left.", expr="regal, cool and confident, gentle superior smile, eyes half-lidded.", ar="4:3"),
}

names = sys.argv[1:] or list(SPRITES)
for name in names:
    s = SPRITES[name]
    if os.path.exists(f"{OUT}/{name}.png"):
        print("skip", name); continue
    prompt = BASE.format(pose=s["pose"], expr=s["expr"], bg=WHITE)
    inp = {"prompt": prompt,
           "image_input": ["@" + ART + "/ref_sheet.jpg", "@" + ART + "/style_point.jpg", "@" + ART + "/anchor.jpg"],
           "resolution": "2K", "aspect_ratio": s["ar"], "output_format": "png"}
    try:
        rep.run("google/nano-banana-pro", inp, OUT, name)
    except Exception as e:
        print("FAILED", name, e, flush=True)
