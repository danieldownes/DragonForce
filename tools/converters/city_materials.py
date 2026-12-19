"""Procedural UV materials for Island City. Colour inputs are in sRGB bytes."""

import numpy as np
from scipy.ndimage import zoom
from scipy.interpolate import LinearNDInterpolator


def field(rng, size, width, height=None):
    h = height or width
    seed = rng.standard_normal((h, width), dtype=np.float32)
    return zoom(seed, (size/h, size/width), grid_mode=True, mode="grid-wrap")


def mix(a, b, t):
    a, b = np.asarray(a, np.float32), np.asarray(b, np.float32)
    return a + np.clip(t, 0, 1)[..., None] * (b-a)


def meadow(parts):
    rng = np.random.default_rng(28)
    size = 2048
    def noise(n):
        return field(rng, size, n)
    x = np.arange(size, dtype=np.float32)/size*680-340
    z = x[:, None]
    broad = noise(10)*.6 + noise(31)*.43 + noise(76)*.22
    grain = noise(145)*.29 + noise(480)*.22 + noise(1024)*.16
    # Cool moss, golden turf and exposed bedrock near the rim.
    turf = mix([48, 79, 64], [150, 157, 80], .54+broad*.45+grain*.29)
    # Fade down to bare rock along the actual contours of the plateau.
    # Sampling the original survey keeps the boundary independent of LOD.
    survey = np.unique(parts[1][2], axis=0)
    elevation = LinearNDInterpolator(survey[:, [0,2]], survey[:,1], fill_value=-40)
    height = elevation(x, z).astype(np.float32)
    shale = mix([46,44,44], [146,121,95], .49 + grain*.56 + broad*.2)
    erosion = np.clip((-height-16)/10, 0, 1)
    turf = mix(turf, shale, erosion + (grain*.72+broad*.24)*4*erosion*(1-erosion))
    turf += (grain*22 + rng.standard_normal((size, size), dtype=np.float32)*9)[..., None]

    # Ground contact and inset pavement follow the actual bases. Leave the
    # hollow frames open between their supporting columns.
    clearance = np.full((size, size), 500, np.float32)
    for _, kind, p, _ in parts[2:]:
        if p[:, 1].min() > 1 or kind in ("smltowr2", "flyt2"):
            continue
        low = p[p[:, 1] < p[:, 1].min()+5]
        a, b = low.min(0), low.max(0)
        if kind in ("ruin2", "smltowr1", "tall"):
            dist = np.hypot(x-(a[0]+b[0])/2, z-(a[2]+b[2])/2) - (b[0]-a[0])/2
        else:
            dist = np.maximum(np.maximum(a[0]-x, x-b[0]), np.maximum(a[2]-z, z-b[2]))
        np.minimum(clearance, dist, out=clearance)
    grit = rng.standard_normal((size, size), dtype=np.float32)
    panels = mix([106,114,113], [142,148,146], noise(100)*.17+.5)
    panels[(x%4 < .25) | (z%4 < .25)] *= .66
    panels[(clearance > 3.8) & (clearance < 4.45)] = [226,172,77]
    panels += (grit*7)[..., None]
    turf = mix(turf, [104,94,70], (11-clearance)*.12 + np.minimum(.25, grain*.48))
    turf = mix(turf, panels, (5.4-clearance)*2)
    turf *= (1-.6*np.exp(-np.maximum(clearance, 0)*.18))[..., None]
    return turf


def basalt():
    size = 1024
    rng = np.random.default_rng(762)
    def noise(w, h=None):
        return field(rng, size, w, h)
    weather = .6*noise(6) + .4*noise(18) + .16*noise(45)
    fractures = np.abs(noise(13, 7) + .27*noise(33) + .1*noise(102))
    seams = np.exp(-fractures*16)
    strata = np.arange(size, dtype=np.float32)[:, None] * (2*np.pi*12/size) + weather*2
    band = np.cos(strata) + .43*np.sin(strata*5)
    grain = noise(227)*.23 + noise(745)*.17
    stone = mix([48,41,47], [181,145,114], .48 + weather*.33 + grain + band*.14)
    stone *= (1-.7*seams)[..., None]
    return stone


def cladding(style):
    """A tile of eight bays and eight floors, with a separate light channel."""
    size = 512
    rng = np.random.default_rng(24 + sum(map(ord, style)))
    y, x = np.indices((size, size))
    u, v = x%64, y%64
    i, j = x//64, y//64
    color, glass, accent = {
        "bulky": ([144,164,165], [31,59,72], [211,151,70]),
        "ryan": ([104,81,61], [28,37,47], [193,122,63]),
        "flyt1": ([51,70,91], [16,37,57], [104,170,197]),
        "flyt3": ([64,81,99], [15,37,52], [227,136,52]),
        "tall": ([54,74,126], [24,34,68], [113,144,204]),
        "smltowr1": ([174,139,69], [58,69,61], [222,174,81]),
        "steel": ([109,133,145], [40,57,74], [235,144,48]),
        "alloy": ([126,146,164], [46,61,80], [165,179,185]),
        "ivory": ([194,202,202], [75,89,102], [160,137,90]),
        "copper": ([174,94,65], [65,42,37], [234,157,81]),
    }[style]
    light = np.zeros((size, size, 3), np.float32)
    panel = np.tile(np.array(color, np.float32), (size, size, 1))
    panel *= rng.uniform(.9, 1.05, (8, 8))[j, i, None]
    panel *= (1 - .23*np.exp(-v/10))[..., None]
    panel[(u<2) | (v<2)] = glass
    panel[(u==3) | (v==3)] *= 1.36
    bolt = (np.minimum(u, 64-u)-7)**2 + (np.minimum(v, 64-v)-7)**2 < 3
    panel[bolt] *= .54
    if style in ("steel", "ivory", "copper", "alloy"):
        panel[(y%256<9) | (x%256<4)] = glass
        panel[(y%256==10) | (x%256==5)] = accent
        vent = (j%4==2) & (i%4==1) & (v>17) & (v<47) & (u>10) & (u<54)
        panel[vent & (v%5<3)] = glass
        if style=="alloy":
            # Recessed locking plates with an occasional inspection stencil.
            panel[(j%4==0) & (v<12) & (u<17)] = [75,88,98]
            panel[(j%4==0) & (i%4==1) & (v<8) & (u<12)] = [202,132,60]
        else:
            panel[(j%4==0) & (v<15) & (u<22)] = accent
    else:
        # Deep reveals and transoms give each district its original proportions.
        wide = style in ("bulky", "flyt1")
        bottom = 41 if wide else 49
        side = 5 if wide else 11
        panel[(v>9) & (v<bottom+4) & (u>side-3) & (u<67-side)] = [19,26,38]
        panel[(v==bottom+4) & (u>side-3) & (u<67-side)] *= 1.5
        window = (u>side) & (u<64-side) & (v>12) & (v<bottom) & (abs(u-32)>1)
        glass_color = np.array(glass) + (v*.57 + 6*np.cos((x+y*.45)*.05))[..., None]
        panel[window] = glass_color[window]
        lit = rng.uniform(size=(8,16))[j,x//32]
        warm = (lit>.89) | ((style=="ryan") & (lit>.75))
        active = window & (lit > (.79 if style=="bulky" else .71))
        light[active] = [69, 166, 209]
        light[active & warm] = [242, 171, 81]
        light *= np.clip((v-10)/18, .28, 1)[..., None]
        panel[(y%256 < 6) | (x%256 < 5)] = accent
        if style == "bulky":
            brace = np.minimum(abs(x%128-y%128), abs(128-x%128-y%128))
            panel[brace<4] = accent
            panel[brace==4] = glass
            light[brace<=4] = 0
        elif style in ("ryan", "tall"):
            panel[u<7] = accent
            panel[u<3] = glass
            light[(x%256<3) & (y%256>21)] = [168,92,42] if style=="ryan" else [63,164,255]
    panel += (rng.normal(size=x.shape)*3 + field(rng, size, 180, 8)*3)[..., None]
    return panel, light
