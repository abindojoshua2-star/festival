#!/usr/bin/env python3
"""Generates SVG artwork (Union Jack flags, artist posters, member avatar) for FESTIVAL REPUBLIC UK."""
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'client', 'public', 'media')
os.makedirs(OUT, exist_ok=True)

UK_FLAG_PATHS = """
<clipPath id="t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath>
<path d="M0,0 v30 h60 v-30 z" fill="#012169"/>
<path d="M0,0 60,30 M60,0 0,30" stroke="#ffffff" stroke-width="6"/>
<path d="M0,0 60,30 M60,0 0,30" clip-path="url(#t)" stroke="#C8102E" stroke-width="4"/>
<path d="M30,0 v30 M0,15 h60" stroke="#ffffff" stroke-width="10"/>
<path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/>
"""


def flag_svg(w=1200, h=675):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 60 30">{UK_FLAG_PATHS}</svg>'''


def flag_cover(name, w, h, tilt="0", blur=False, extra=""):
    f = "filter='url(#soft)'" if blur else ""
    soft = '<filter id="soft"><feGaussianBlur stdDeviation="0.6"/></filter>' if blur else ""
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
<defs>{soft}
<linearGradient id="sh" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#0b1030" stop-opacity="0.78"/>
<stop offset="0.55" stop-color="#012169" stop-opacity="0.55"/>
<stop offset="1" stop-color="#5c0118" stop-opacity="0.8"/>
</linearGradient>
</defs>
<rect width="{w}" height="{h}" fill="#02112f"/>
<g transform="rotate({tilt} {w/2} {h/2})" {f}>
<g transform="translate({-w*0.18} {-h*0.2}) scale({w/640})">{UK_FLAG_PATHS}</g>
</g>
<rect width="{w}" height="{h}" fill="url(#sh)"/>
{extra}</svg>'''


# --- Hero slides ------------------------------------------------------------
hero_titles = [
    ("FESTIVAL REPUBLIC UK", "British music, British artists, British pride"),
    ("THE THAMES COLLECTIVE", "London Lights - 10 second clip"),
    ("UNION JACK STAGE", "Every member earns from British clips"),
    ("ALBION BEATS", "Camden Nights - 10 second video"),
    ("ROYAL GUARANTEE", "Fast withdrawals, Monday to Friday"),
    ("MANCHESTER GROOVE", "Northern Soul - 10 second clip"),
    ("FESTIVAL REPUBLIC UK", "VIP levels 1 to 12 - earn more every day"),
    ("BRISTOL WAVES", "Harbour Flow - 10 second video"),
]
for i, (title, sub) in enumerate(hero_titles, start=1):
    extra = f'''<g>
<text x="50%" y="86%" text-anchor="middle" font-family="Georgia, 'DejaVu Serif', serif" font-size="{int(1000*0.048)}" fill="#ffffff" letter-spacing="2">{title}</text>
<text x="50%" y="93%" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="{int(1000*0.026)}" fill="#ffd76e">{sub}</text>
</g>'''
    svg = flag_cover(
        f"flag-{i}.svg",
        1000,
        620,
        tilt=str(-6 if i % 2 else 6),
        blur=True,
        extra=extra,
    )
    # special treatment: artist slides show an artist silhouette instead of just flag
    if i in (2, 4, 6, 8):
        svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="620" viewBox="0 0 1000 620">
<defs>
<radialGradient id="spot" cx="50%" cy="30%" r="70%">
<stop offset="0" stop-color="#ffffff" stop-opacity="0.34"/>
<stop offset="0.5" stop-color="#f2c14e" stop-opacity="0.16"/>
<stop offset="1" stop-color="#011030" stop-opacity="0.96"/>
</radialGradient>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#011030"/><stop offset="0.5" stop-color="#06204f"/><stop offset="1" stop-color="#5c0118"/>
</linearGradient>
</defs>
<rect width="1000" height="620" fill="url(#bg)"/>
<g opacity="0.24" transform="translate(-60,-40) scale(18.6)">{UK_FLAG_PATHS}</g>
<rect width="1000" height="620" fill="url(#spot)"/>
<g opacity="0.5" fill="#ffd76e">
<circle cx="140" cy="70" r="16"/><circle cx="260" cy="46" r="9"/><circle cx="900" cy="90" r="13"/><circle cx="820" cy="40" r="7"/>
</g>
<!-- stage lights -->
<g stroke="#ffd76e" stroke-opacity="0.22" stroke-width="6">
<line x1="500" y1="0" x2="330" y2="620"/><line x1="500" y1="0" x2="640" y2="620"/><line x1="520" y1="0" x2="520" y2="620"/>
</g>
<!-- performer -->
<g>
<ellipse cx="500" cy="585" rx="150" ry="26" fill="#000" opacity="0.45"/>
<path d="M392 585 q10 -170 108 -178 q100 8 108 178 z" fill="#0a1734"/>
<path d="M470 430 q30 -18 60 0 l6 42 q-36 20 -72 0 z" fill="#e8b48f"/>
<circle cx="500" cy="366" r="54" fill="#f3c7a4"/>
<path d="M446 352 q10 -62 54 -62 q44 0 54 62 q-26 -26 -54 -26 q-30 0 -54 26 z" fill="#2b1a12"/>
<rect x="470" y="486" width="60" height="60" rx="18" fill="#0a1734"/>
<rect x="492" y="470" width="16" height="120" rx="8" fill="#1d2b4d"/>
<circle cx="500" cy="466" r="20" fill="#233257"/><circle cx="500" cy="466" r="11" fill="#4a5b86"/>
</g>
<text x="500" y="548" text-anchor="middle" font-family="Georgia, 'DejaVu Serif', serif" font-size="52" fill="#ffffff" letter-spacing="2">{title}</text>
<text x="500" y="594" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="28" fill="#ffd76e">{sub}</text>
</svg>'''
    with open(os.path.join(OUT, f"flag-{i}.svg"), "w") as fh:
        fh.write(svg)

# --- Clip posters -----------------------------------------------------------
clips = [
    ("uk-01", "The Thames Collective", "London Lights", "AUDIO"),
    ("uk-02", "Albion Beats", "Camden Nights", "VIDEO"),
    ("uk-03", "Manchester Groove", "Northern Soul", "AUDIO"),
    ("uk-04", "Bristol Waves", "Harbour Flow", "VIDEO"),
    ("uk-05", "Camden Echo", "Regent Street", "AUDIO"),
    ("uk-06", "Liverpool Sound", "Mersey Beat", "VIDEO"),
    ("uk-07", "Yorkshire Rhymes", "Moors & Rain", "AUDIO"),
    ("uk-08", "Brighton Pulse", "Pier Sunset", "VIDEO"),
    ("uk-09", "Glasgow Fires", "Highland Wind", "AUDIO"),
    ("uk-10", "Oxford Strings", "Dreaming Spires", "VIDEO"),
    ("uk-11", "Sheffield Steel", "Anvil Song", "AUDIO"),
    ("uk-12", "Welsh Dragons", "Cardiff Roar", "VIDEO"),
]
for i, (cid, artist, title, kind) in enumerate(clips, start=1):
    grad_from = "#02112f" if i % 2 else "#2a0110"
    grad_to = "#7a0a19" if i % 2 else "#012169"
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
<defs>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="{grad_from}"/><stop offset="1" stop-color="{grad_to}"/>
</linearGradient>
<linearGradient id="shade" x1="0" y1="0.35" x2="0" y2="1">
<stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.72"/>
</linearGradient>
</defs>
<rect width="640" height="360" fill="url(#g)"/>
<g opacity="0.3" transform="translate(-40,-150) scale(8)">{UK_FLAG_PATHS}</g>
<rect width="640" height="360" fill="url(#shade)"/>
<g opacity="0.35" fill="#ffd76e">
<rect x="70" y="150" width="14" height="60" rx="7"/><rect x="92" y="120" width="14" height="90" rx="7"/>
<rect x="114" y="90" width="14" height="120" rx="7"/><rect x="136" y="135" width="14" height="75" rx="7"/>
<rect x="158" y="105" width="14" height="105" rx="7"/><rect x="180" y="145" width="14" height="65" rx="7"/>
</g>
<g>
<circle cx="520" cy="120" r="42" fill="#ffffff" fill-opacity="0.16" stroke="#ffffff" stroke-opacity="0.5" stroke-width="3"/>
<path d="M508 100 l30 20 -30 20 z" fill="#ffffff"/>
</g>
<text x="40" y="252" font-family="Georgia, 'DejaVu Serif', serif" font-size="34" fill="#ffffff">{artist}</text>
<text x="40" y="292" font-family="Helvetica, Arial, sans-serif" font-size="22" fill="#ffd76e">{title}</text>
<text x="600" y="330" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="18" fill="#ffffff" fill-opacity="0.75">10 SEC &middot; {kind} &middot; UK</text>
</svg>'''
    with open(os.path.join(OUT, f"poster-{i}.svg"), "w") as fh:
        fh.write(svg)

# --- Member avatar (European member portrait, flat illustration) -----------
avatar = f'''<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#012169"/><stop offset="0.6" stop-color="#0b1f52"/><stop offset="1" stop-color="#7a0a19"/>
</linearGradient>
<radialGradient id="glow" cx="50%" cy="35%" r="60%">
<stop offset="0" stop-color="#ffffff" stop-opacity="0.28"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
</radialGradient>
</defs>
<rect width="400" height="400" fill="url(#bg)"/>
<g opacity="0.18" transform="translate(-20,-60) scale(7)">{UK_FLAG_PATHS}</g>
<rect width="400" height="400" fill="url(#glow)"/>
<circle cx="200" cy="168" r="98" fill="#ffffff" fill-opacity="0.1" stroke="#ffd76e" stroke-opacity="0.55" stroke-width="4"/>
<!-- shoulders -->
<path d="M92 400 q0 -112 108 -124 q108 12 108 124 z" fill="#12203f"/>
<path d="M196 276 l4 44 -4 0 z" fill="#0d1730"/>
<!-- shirt collar -->
<path d="M168 286 l32 34 32 -34 q-32 -14 -64 0 z" fill="#ffffff" fill-opacity="0.9"/>
<path d="M200 320 l-16 80 16 0 16 -80 z" fill="#ffd76e"/>
<!-- neck -->
<rect x="178" y="252" width="44" height="46" rx="18" fill="#efb993"/>
<!-- head -->
<ellipse cx="200" cy="178" rx="70" ry="82" fill="#f7cfae"/>
<!-- ears -->
<ellipse cx="130" cy="182" rx="12" ry="18" fill="#efb993"/>
<ellipse cx="270" cy="182" rx="12" ry="18" fill="#efb993"/>
<!-- hair (blond) -->
<path d="M128 168 q6 -86 72 -86 q66 0 72 86 q-14 -44 -42 -52 q-30 12 -60 -2 q-28 10 -42 54 z" fill="#e8c07a"/>
<path d="M130 172 q-4 44 8 60 q-16 -28 -8 -60 z" fill="#e8c07a"/>
<path d="M270 172 q4 44 -8 60 q16 -28 8 -60 z" fill="#e8c07a"/>
<!-- brows -->
<path d="M158 160 q18 -10 36 -2" stroke="#b78d52" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M242 160 q-18 -10 -36 -2" stroke="#b78d52" stroke-width="5" fill="none" stroke-linecap="round"/>
<!-- eyes (blue) -->
<ellipse cx="174" cy="180" rx="14" ry="10" fill="#ffffff"/>
<ellipse cx="226" cy="180" rx="14" ry="10" fill="#ffffff"/>
<circle cx="174" cy="180" r="7" fill="#2f6fb5"/>
<circle cx="226" cy="180" r="7" fill="#2f6fb5"/>
<circle cx="174" cy="180" r="3" fill="#0d1c33"/>
<circle cx="226" cy="180" r="3" fill="#0d1c33"/>
<!-- nose + mouth -->
<path d="M200 190 q8 14 -2 20" stroke="#d99c7c" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M182 226 q18 14 36 0" stroke="#b45757" stroke-width="5" fill="none" stroke-linecap="round"/>
<ellipse cx="200" cy="216" rx="26" ry="16" fill="#ffffff" fill-opacity="0.9"/>
<path d="M182 226 q18 14 36 0" stroke="#b45757" stroke-width="5" fill="none" stroke-linecap="round"/>
<circle cx="152" cy="206" r="10" fill="#f0a6a0" fill-opacity="0.5"/>
<circle cx="248" cy="206" r="10" fill="#f0a6a0" fill-opacity="0.5"/>
</svg>'''
with open(os.path.join(OUT, "avatar-member.svg"), "w") as fh:
    fh.write(avatar)

# --- Logo -------------------------------------------------------------------
logo = f'''<svg xmlns="http://www.w3.org/2000/svg" width="360" height="96" viewBox="0 0 360 96">
<rect width="360" height="96" rx="18" fill="#05102b"/>
<g transform="translate(14,18)">
<clipPath id="c"><circle cx="30" cy="30" r="30"/></clipPath>
<g clip-path="url(#c)"><g transform="translate(0,0) scale(1)">{UK_FLAG_PATHS}</g></g>
<circle cx="30" cy="30" r="30" fill="none" stroke="#ffd76e" stroke-width="3"/>
</g>
<text x="88" y="44" font-family="Georgia, 'DejaVu Serif', serif" font-size="25" fill="#ffffff" letter-spacing="1">FESTIVAL</text>
<text x="88" y="72" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="#ffd76e" letter-spacing="4">REPUBLIC UK</text>
</svg>'''
with open(os.path.join(OUT, "logo.svg"), "w") as fh:
    fh.write(logo)

# --- Favicon / white flag png source ---------------------------------------
with open(os.path.join(OUT, "flag-uk.svg"), "w") as fh:
    fh.write(flag_svg(600, 300))

print("SVG assets written to", OUT)
