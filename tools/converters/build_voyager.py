"""Build the playable Voyager in SC20 model space (+Z forward, Y up)."""

from collections import defaultdict
from pathlib import Path

import numpy as np
import resvg_py

from convert_models import GLB, MODELS, ROOT, unit


class Fighter:
    """Loft closed cross sections, then batch the surfaces by finish."""

    def __init__(self):
        self.glb = GLB(MODELS / "sc20.x")
        self.glb.doc["asset"] = {"version": "2.0", "generator": "Dragon Force Voyager"}
        self.parts = defaultdict(list)
        self.mapped = set()
        paint = resvg_py.svg_to_bytes(svg_path=str(Path(__file__).with_name("voyager.svg")),
                                      skip_system_fonts=True)
        self.glb.add("images", {"name": "Voyager", "mimeType": "image/png",
                                "bufferView": self.glb.view(paint)})
        self.glb.add("textures", {"source": 0})
        self.finish("Enamel", rough=.43, metal=.13, mapped=True)
        self.finish("Visor", rough=.18, metal=.25, mapped=True)
        self.finish("Titanium", (.31, .38, .47), .32, .60)
        self.finish("Graphite", (.049, .074, .116), .46, .42)
        self.finish("Recess", (.007, .012, .026), .7, .1)
        self.finish("Ion", (.12, .55, 1), glow=(.03, .59, 1))
        self.finish("Port", (1, .03, .01), glow=(1, .03, .008))
        self.finish("Starboard", (.01, 1, .56), glow=(.01, .95, .55))

    def finish(self, name, color=(1, 1, 1), rough=.5, metal=0, mapped=False, glow=None):
        pbr = dict(baseColorFactor=[*color, 1], roughnessFactor=rough, metallicFactor=metal)
        if mapped:
            self.mapped.add(name)
            pbr["baseColorTexture"] = {"index": 0}
        mat = dict(name=name, pbrMetallicRoughness=pbr)
        if glow:
            mat["emissiveFactor"] = glow
        self.glb.materials[name] = self.glb.add("materials", mat)

    def loft(self, points, finish, uv=None, flip=False, caps=("Graphite", "Graphite")):
        # Each row ends with a UV seam. Share the normal across it, but split
        # off the end caps so the edges of the openings stay sharply defined.
        rows, cols, _ = points.shape
        n = cols - 1
        p = points.reshape(-1, 3)
        tex = uv.reshape(-1, 2) / 320 if uv is not None else np.zeros((len(p), 2))
        start = np.arange(len(p)).reshape(rows, cols)[:-1, :-1, None]
        quads = (start + [0, 1, cols + 1, cols]).reshape(-1, 4)
        if flip:
            quads = quads[:, [0, 3, 2, 1]]
        # Weight each panel once, independently of its triangulation.
        a, b, c, d = p[quads].transpose(1, 0, 2)
        normals = np.zeros_like(p)
        normal = unit(np.cross(c - a, d - b))
        for corner in quads.T:
            np.add.at(normals, corner, normal)
        normals[::cols] += normals[n::cols]
        normals[n::cols] = normals[::cols]
        vertices = np.column_stack((p, unit(normals), tex))
        faces = quads[:, [0, 1, 3, 1, 2, 3]].reshape(-1, 2, 3)
        # Finishes may vary along the loft (engine rings) or around it (wings).
        names = np.broadcast_to(finish, (rows - 1, n)).ravel()
        for name in np.unique(names):
            self.parts[name].append(vertices[faces[names == name].reshape(-1, 3)])
        for end, name in zip((0, -1), caps):
            ring = points[end]
            fan = np.stack((np.tile(ring[:-1].mean(0), (n, 1)), ring[:-1], ring[1:]), axis=1)
            if (end == 0) != flip:
                fan = fan[:, ::-1]
            normal = unit(np.cross(fan[:, 1] - fan[:, 0], fan[:, 2] - fan[:, 0]))
            self.parts[name].append(np.concatenate(
                (fan, np.repeat(normal[:, None], 3, axis=1), np.zeros((n, 3, 2))), axis=2))

    def body(self, x, stations, finish, atlas=None, power=.76, sides=24, **kwargs):
        # Stations specify longitudinal position, height of centre, and radii.
        z, y, w, h = np.asarray(stations, float).T[:, :, None]
        turn = np.linspace(-.5, .5, sides + 1)

        def curve(v):
            v = v.round(12)
            return np.sign(v) * np.abs(v)**power

        a = turn * (2 * np.pi)
        points = np.stack(np.broadcast_arrays(x - w * curve(np.sin(a)),
                                              y + h * curve(np.cos(a)), z), axis=-1)
        uv = None
        if atlas:
            u, v, width = atlas
            uv = np.stack(np.broadcast_arrays(u + width * turn, v - z), axis=-1)
        if isinstance(finish, list):
            finish = np.asarray(finish)[:, None]
        self.loft(points, finish, uv, **kwargs)

    def save(self):
        primitives = []
        for name, chunks in self.parts.items():
            data = np.concatenate(chunks).reshape(-1, 8).astype("<f4")
            if name not in self.mapped:
                data[:, 6:] = 0
            verts, indices = np.unique(data, axis=0, return_inverse=True)
            assert len(verts) < 65535
            attr = {"POSITION": self.glb.accessor(verts[:, :3], "VEC3", target=34962, bounds=True),
                    "NORMAL": self.glb.accessor(verts[:, 3:6], "VEC3", target=34962)}
            if name in self.mapped:
                attr["TEXCOORD_0"] = self.glb.accessor(verts[:, 6:], "VEC2", target=34962)
            index = self.glb.accessor(indices.ravel(), "SCALAR", "<u2", 34963)
            primitives.append(dict(attributes=attr, indices=index, material=self.glb.materials[name]))
        self.glb.add("meshes", dict(name="Voyager", primitives=primitives))
        self.glb.add("nodes", dict(name="SC20", mesh=0))
        self.glb.doc["scenes"][0]["nodes"].append(0)
        self.glb.save(ROOT / "assets/player/voyager.glb")


def fuselage(ship):
    ship.body(0, [
        (-77, -10, 5, 5), (-74, -9, 8, 9), (-63, -8, 11, 13),
        (-40, -8, 13, 16), (-22, -7, 14, 16), (12, -6, 14, 16),
        (42, -6, 13, 15), (63, -7, 12, 13), (85, -9, 10.8, 12),
        (105, -12, 9.2, 11.5), (123, -16, 7, 9), (142, -20, 4, 5),
        (152, -22, 1.6, 2), (156, -22.5, .45, .55),
    ], "Enamel", (275, 164, 78), power=.79, sides=32)
    # Recessed tail grille between the two nozzles
    ship.body(0, [(-76, -10, 5, 4), (-78, -10, 4.5, 3.6), (-78.5, -10, 4, 3.1),
                  (-78.5, -10, 3.5, 2.6), (-77.5, -10, 3, 2.2)],
              ["Graphite", "Titanium", "Titanium", "Graphite"], power=.55, sides=16,
              flip=True, caps=("Graphite", "Recess"))
    for y in (-11.2, -10, -8.8):
        ship.body(0, [(-78.2, y, 3.3, .26), (-77.3, y, 3.3, .26)], "Titanium",
                  power=.5, sides=8, caps=("Titanium", "Graphite"))
    # The dark gasket follows the whole canopy sill, including the nose slope.
    cockpit = np.array([
        (29, 7.2, 4, 2.1), (36, 7.3, 6.7, 4), (46, 7, 8, 7),
        (60, 6, 8.5, 10), (74, 4.7, 8.3, 10.5), (86, 2.1, 7.6, 10),
        (99, -1, 6.7, 8), (110, -4.4, 5.1, 5.4), (118, -7, 3, 3),
        (123, -9, 1, 1),
    ])
    ship.body(0, cockpit + [0, -1.25, 1.1, .65], "Graphite", power=.9)
    ship.body(0, cockpit, "Visor", (194, 280, 64), power=.9)
    # Keel and dorsal service bay
    ship.body(0, [(-69, -16, 4, 2), (-50, -21, 8, 5), (-38, -23, 8, 5.5),
                  (-18, -22, 7, 4), (16, -20, 5, 2)], "Titanium", sides=12)
    ship.body(0, [(-70, 1, 4, 2), (-56, 5, 6, 2.6), (-24, 8, 7, 3),
                  (8, 9, 6, 2), (32, 8, 4, 1)], "Graphite", power=.48, sides=16)
    for i in range(8):
        z = -50 + i * 3.5
        y = 8 + i * .36
        ship.body(0, [(z, y, 4.8, .6), (z+1.9, y-.3, 5, .6)], "Titanium",
                  sides=8, caps=("Titanium", "Titanium"))


def engine(ship, sign):
    # Centres match the two exhaust sprites at combat scale.
    x, y = 17.75 * sign, -5.75
    ship.body(x, [
        (-66, y, 10.8, 11.6), (-63, y, 11.7, 13), (-48, -5, 12.3, 15),
        (-24, -4.5, 12.8, 16), (5, -4.5, 12.5, 16), (38, -5, 12, 15.5),
        (63, -6, 11.5, 14), (79, -7, 10, 11), (86, -7, 9.7, 10),
    ], "Enamel", (50, 245, 80), power=.67)
    # Raised ram scoop above the main pod
    ship.body(x, [
        (-72, 5, 5.2, 3), (-69, 6, 7, 4), (-58, 8, 8, 5.6),
        (-33, 10, 8.7, 7.3), (-21, 10, 8.6, 7), (-17, 9, 7.7, 6.6),
    ], "Enamel", (132, 245, 48), power=.58)
    ship.body(x, [(-18, 12, 6, 3), (-16, 12, 5.7, 2.6)], "Graphite",
              power=.55, caps=("Graphite", "Recess"))
    ship.body(x, [(-73, 5, 4, 1.7), (-71, 5, 4.5, 2)], "Titanium",
              power=.55, caps=("Recess", "Graphite"))
    ship.body(x, [(-73.3, 5, 3.1, .36), (-72.9, 5, 3.1, .36)], "Ion",
              sides=8, caps=("Ion", "Ion"))
    # Intake lip turns back inside the duct, and the nozzle opens aft.
    ship.body(x, [(85, -7, 9.5, 9.8), (89, -7, 9.3, 9.5), (90, -7, 8.6, 8.8),
                  (90, -7, 7.3, 7.5), (88, -7, 6.9, 7), (86.5, -7, 6, 6)],
              ["Graphite", "Titanium", "Titanium", "Graphite", "Recess"],
              caps=("Graphite", "Recess"))
    rings = [(-64, 10.8), (-68, 11.6), (-69, 11.6), (-70, 10.5), (-73, 10),
             (-74, 10.2), (-78, 9.5), (-79, 9), (-79, 7.8), (-78, 7.35),
             (-76, 7), (-75.5, 6.6), (-75, 5.7), (-74, 5.4), (-73, 4)]
    nozzle = np.repeat(np.array([
        "Graphite", "Titanium", "Graphite", "Recess", "Titanium", "Graphite", "Titanium",
        "Titanium", "Graphite", "Recess", "Ion", "Ion", "Graphite", "Ion",
    ])[:, None], 48, axis=1)
    nozzle[5:8, ::3] = "Recess"
    nozzle[5, 1::3] = "Titanium"
    ship.body(x, [(z, y, r, r) for z, r in rings], nozzle, power=1, sides=48,
              flip=True, caps=("Graphite", "Ion"))


def wing(ship, sign):
    # Span, camber line, leading edge, trailing edge, half-thickness
    sections = [
        (18, 3, 56, -71, 5.8), (26, 4.5, 43, -76, 5.8), (33, 5.4, 21, -77, 5.4),
        (41, 4.7, 7, -76, 4.7), (51, 3.3, -5, -74, 4), (63, .7, -17, -72, 3.6),
        (76, -3, -28, -71, 3.1), (90, -8.2, -40, -72, 2.6),
        (104, -14, -52, -75, 2), (111, -17.3, -59, -76, 1.35),
        (113, -18.3, -63, -75, .85),
    ]
    # Wrap one continuous airfoil around both edges, including the thin tips.
    profile = [(0, 0), (.013, .36), (.05, .64), (.16, .9), (.35, 1),
               (.62, .85), (.81, .57), (.97, .25), (1, .12), (1, -.12),
               (.97, -.22), (.81, -.45), (.62, -.66), (.35, -.78),
               (.16, -.71), (.05, -.5), (.013, -.28), (0, 0)]
    x, y, front, rear, h = np.asarray(sections).T[:, :, None]
    depth, lift = np.asarray(profile).T
    z = front + depth * (rear - front)
    xyz = np.stack(np.broadcast_arrays(sign*x, y + lift*h, z), axis=-1)
    # Swap the artwork across the keel so the underside lettering reads forwards.
    u = np.where(lift < 0, 120 + sign*x, 120 - sign*x)
    uv = np.stack((u, 64 - z), axis=-1)
    finishes = (["Titanium"] + ["Enamel"]*6 + ["Graphite"]*3 +
                ["Enamel"]*6 + ["Titanium"])
    ship.loft(xyz, finishes, uv, flip=sign > 0)
    tip = 111 * sign
    ship.body(tip, [(-77, -17.3, .7, .85), (-74, -17.3, 2, 2),
                    (-61, -17.3, 1.9, 2), (-55, -17.3, .6, .65)],
              "Graphite", sides=12)
    lamp = "Port" if sign > 0 else "Starboard"
    ship.body(tip, [(-78, -17.3, .75, .75), (-76, -17.3, 1.7, 1.65),
                    (-74, -17.3, 1.9, 1.9)], lamp, sides=12, caps=(lamp, lamp))


if __name__ == "__main__":
    fighter = Fighter()
    fuselage(fighter)
    for side in (-1, 1):
        engine(fighter, side)
        wing(fighter, side)
    fighter.save()
