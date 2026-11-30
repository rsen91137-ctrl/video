"""Generate backgrounds and props with nano-banana."""
import sys, os
SP = os.environ.get('MV_WORK', os.path.abspath('.'))
sys.path.insert(0, SP + '/scripts')
import rep

OUT = SP + '/work/art/props_raw'
os.makedirs(OUT, exist_ok=True)

FLAT = ("Flat 2D vector illustration style like a cute Chinese anime MV: clean simple shapes, soft muted colors, "
        "minimal shading, no outlines or thin outlines. No text, no letters, no watermark.")
STICKER = ("Cute flat 2D sticker-style illustration, clean shapes, soft colors, thin dark outline, centered, "
           "isolated on a plain pure white background. No text, no letters, no watermark.")

PROPS = {
    # backgrounds (16:9)
    "bg_hq": ("A dim celestial command room high above the clouds: a large curved holographic screen on the back wall showing a glowing world map and data charts in teal and cyan, metal panels, a soft spotlight cone from above onto a long wooden meeting table in the foreground center. Moody teal-blue palette, anime background art, no people. " + FLAT, "16:9", "google/nano-banana-pro"),
    "bg_field": ("A wide peaceful green grassland under a bright blue sky with big fluffy white cumulus clouds and soft blue mountains on the horizon, a few small trees far away. Anime background art, painterly but clean, no people. No text, no watermark.", "16:9", "google/nano-banana-pro"),
    "bg_earth": ("Planet Earth seen from space on a pure black background, half lit by the sun with a dark night side, realistic but slightly stylized, centered, filling about half of the image height. No text, no watermark.", "16:9", "google/nano-banana"),
    "bg_pixel_street": ("A pixel-art side-scrolling video game street scene: brick apartment buildings with windows and air conditioners, green pixel trees, a sidewalk, a small shop front with an orange awning, street lamps, a few golden coins floating above the sidewalk. Bright daytime colors, 16-bit retro style, no characters. No text, no letters.", "16:9", "google/nano-banana"),
    "bg_sky_cloud": ("A soft teal sky with one huge fluffy cream-white cloud on the right side of the image, stylized flat anime background, simple shapes. " + FLAT, "16:9", "google/nano-banana"),
    # props on white
    "ship": ("A divine spaceship shaped like a big glowing orange sunburst asterisk (eight thick rounded rays radiating from a center, like a stylized star flower), made of smooth glossy terracotta-orange metal with a warm golden glow underneath, seen from a slight low angle. " + STICKER, "4:3", "google/nano-banana"),
    "angels": ("Two tiny cute simple grey creatures standing side by side: round bean-shaped bodies with no visible face details except two small dot eyes, tiny stubby arms, each with a small glowing golden halo above the head and tiny white wings on the back. Very minimal mascot design. " + STICKER, "4:3", "google/nano-banana"),
    "suits": ("Three faceless men in black business suits with ties standing in a row, simple flat style, faces are plain skin-colored ovals without features, one in the middle reaching his right hand forward for a handshake. Full body. " + STICKER, "16:9", "google/nano-banana"),
    "scientist_suit": ("Two faceless people standing and talking: a bald old scientist with round glasses and a white lab coat holding a pointer, and a man in a black suit gesturing. Faces have minimal features. Full body, simple flat style. " + STICKER, "16:9", "google/nano-banana"),
    "photo_create": ("A small flat illustration for a polaroid photo: a faceless grey person sitting at a laptop late at night, glowing code on the screen, and a tiny colorful planet with clouds magically appearing above the laptop. Simple flat style, muted colors, full-bleed scene, no frame. No text.", "4:3", "google/nano-banana"),
    "photo_weather": ("A small flat illustration for a polaroid photo: a faceless grey person standing in a city plaza confidently pointing a smartphone at the sky, the sky split into a sunny half and a rainy half with clouds obeying them. Simple flat style, muted colors, full-bleed scene, no frame. No text.", "4:3", "google/nano-banana"),
    "photo_build": ("A small flat illustration for a polaroid photo: faceless grey workers and tall construction cranes building a futuristic city skyline while a rocket launches into the sky in the background. Simple flat style, muted colors, full-bleed scene, no frame. No text.", "4:3", "google/nano-banana"),
    "icon_coffee": ("A paper takeaway coffee cup with a lid and a little steam swirl. " + STICKER, "1:1", "google/nano-banana"),
    "icon_night": ("A crescent moon wearing a tiny sleeping cap next to an alarm clock showing 3 o'clock, representing staying up late. " + STICKER, "1:1", "google/nano-banana"),
    "icon_prompt": ("A chat input box with a blinking text cursor and a small keyboard below it, representing typing an AI prompt. " + STICKER, "1:1", "google/nano-banana"),
    "icon_elixir": ("A traditional Chinese calabash gourd bottle spilling out a few glowing golden immortality pills, representing an elixir. " + STICKER, "1:1", "google/nano-banana"),
    "icon_cultivate": ("A small glowing lotus flower on a swirl of cloud with sparkling spiritual energy, representing Taoist immortal cultivation. " + STICKER, "1:1", "google/nano-banana"),
    "icon_summon": ("A glowing golden magic summoning circle with runes and a sparkle in the center, representing a summoning spell. " + STICKER, "1:1", "google/nano-banana"),
    "bed": ("A simple single bed with a lavender purple blanket and pillow plus a small bedside drawer, seen from a slight high front-left angle, flat style. " + STICKER, "16:9", "google/nano-banana"),
}

names = sys.argv[1:] or list(PROPS)
for name in names:
    prompt, ar, model = PROPS[name]
    if os.path.exists(f"{OUT}/{name}.png") or os.path.exists(f"{OUT}/{name}.jpg"):
        print("skip", name); continue
    inp = {"prompt": prompt, "aspect_ratio": ar, "output_format": "png"}
    if model.endswith("-pro"):
        inp["resolution"] = "2K"
    try:
        rep.run(model, inp, OUT, name)
    except Exception as e:
        print("FAILED", name, e, flush=True)
