"""Build the flight island and its matching collision surface from the 2004 city."""

import json
from collections import defaultdict
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image

from city_materials import basalt, cladding, meadow
from convert_models import GLB, MODELS, ROOT, import_scene, traverse, unit

OUTPUT = ROOT / "assets/city"


def source_parts(source, folder):
    scene = import_scene(source, folder)
    for node, world in traverse(scene.root_node):
        for index in node.mesh_indices:
            mesh = scene.meshes[index]
            p = np.asarray(mesh.vertices).reshape(-1, 3) @ world[:3, :3].T + world[:3, 3]
            faces = np.asarray(mesh.indices, dtype=int).reshape(-1, 3)
            material = scene.materials[mesh.material_index]
            name = Path(material["TEXTURE_BASE"].replace("\\", "/")).stem.lower()
            yield node.name, name, p, faces


def rim(faces):
    """Walk the single open boundary from the westernmost point."""
    edges = set(map(tuple, faces[:, [[0, 1], [1, 2], [2, 0]]].reshape(-1, 2)))
    links = dict(edges - {(b, a) for a, b in edges})
    loop = [min(links)]  # points are sorted by X
    while links[loop[-1]] != loop[0]:
        loop.append(links[loop[-1]])
    assert len(loop) == len(links) == 16
    return np.array(loop)


def terrain(parts):
    # The original rock stops inside the lawn. Join its top ring to the
    # actual outer lip, preserving the outline and the existing summit.
    def weld(part):
        _, _, p, f = part
        points, ids = np.unique(p.round(4), axis=0, return_inverse=True)
        return points, ids.ravel()[f]
    base, rock = weld(parts[0])
    top, grass = weld(parts[1])
    # An inverted fold in the north-west meadow doubles back over its
    # neighbour. Flip the diagonal, leaving the four survey points intact.
    for old, new in [([8, 10, 20], [8, 10, 14]), ([20, 14, 8], [14, 10, 20])]:
        row, = np.flatnonzero((grass == old).all(1))
        grass[row] = new
    links = np.arange(len(base)) + len(top)
    links[rim(rock)] = rim(grass)[-np.arange(16)]
    faces = np.vstack((grass, links[rock]))
    used, remap = np.unique(faces, return_inverse=True)
    points = np.vstack((top, base))[used]
    faces = remap.reshape(-1, 3)
    ground = np.arange(len(faces)) < len(grass)
    rng = np.random.default_rng(2004)
    for step in range(2):
        edges = faces[:, [[0, 1], [1, 2], [2, 0]]].reshape(-1, 2)
        pairs, ids, count = np.unique(np.sort(edges, axis=1), axis=0, return_inverse=True,
                                      return_counts=True)
        assert (count == 2).all()
        a, b = points[pairs].transpose(1, 0, 2)
        mid = (a+b)/2
        # Restrict the occupied plateau to a small vertical ripple. The
        # fractured cliffs and underside can take much larger displacements.
        length = np.linalg.norm(a-b, axis=1)
        cliff = np.clip((-mid[:, 1] - 24) / 48, 0, 1)
        # Bound the displacement by the narrower of the two triangles. Long
        # thin faces on the underside otherwise fold back across each other.
        u, v, w = points[faces].transpose(1, 0, 2)
        cross = np.cross(v-u, w-u)
        altitude = np.linalg.norm(cross, axis=1) / length[ids].reshape(-1, 3).max(1)
        scale = np.full(len(mid), 10. / (step+1))
        np.minimum.at(scale, ids.ravel(), np.repeat(altitude*.19, 3))
        direction = np.zeros_like(mid)
        np.add.at(direction, ids.ravel(), np.repeat(unit(cross), 3, axis=0))
        strength = np.minimum(scale, .48 / (step+1) + cliff*scale)
        mid += unit(direction) * (rng.uniform(-1, 1, len(mid)) * strength)[:, None]
        corners = np.column_stack((faces, ids.reshape(-1, 3) + len(points)))
        faces = corners[:, [[0,3,5], [3,1,4], [5,4,2], [3,4,5]]].reshape(-1, 3)
        points = np.vstack((points, mid))
        ground = ground.repeat(4)

    points = points.round(3)
    OUTPUT.mkdir(exist_ok=True, parents=True)
    # Use the very same indexed triangles for simulation and rendering.
    (OUTPUT / "terrain.json").write_text(json.dumps(
        dict(vertices=points.tolist(), triangles=faces.tolist()), separators=(",", ":")) + "\n")
    return points, faces, ground


class City:
    """Batch the district meshes and their architectural details by finish."""

    def __init__(self, source, parts):
        self.glb = GLB(source)
        self.glb.doc["asset"]["generator"] = "Dragon Force Island City"
        self.surfaces = defaultdict(list)
        self.structures = defaultdict(list)
        self.structure = None
        self.materials = {}
        self.finish("Highland", pixels=meadow(parts))
        self.finish("Basalt", pixels=basalt(), rough=.98)
        for kind in ("bulky", "ryan", "tall", "flyt1", "flyt3", "smltowr1", "steel", "ivory", "copper"):
            pixels, glow = cladding(kind)
            self.finish(kind, pixels=pixels, glow=glow, rough=.54, metal=.2)
        self.finish("Graphite", [.056,.086,.138], metal=.42)
        self.finish("Titanium", [.48,.56,.63], metal=.46)
        self.finish("Brass", [.79,.38,.097], metal=.54)
        self.finish("Ice", [.12,.59,.81], emission=[.09,.72,1])
        self.finish("Amber", [.86,.26,.03], emission=[1,.31,.035])

    def texture(self, name, pixels, lossless=False):
        with BytesIO() as out:
            im = Image.fromarray(np.uint8(np.clip(pixels, 0, 255)))
            if lossless:
                im.save(out, "PNG")
            else:
                im.save(out, "JPEG", quality=91, subsampling=0, optimize=True)
            image = self.glb.add("images", dict(name=name, bufferView=self.glb.view(out.getvalue()),
                                                mimeType="image/png" if lossless else "image/jpeg"))
        return {"index": self.glb.add("textures", {"source": image})}

    def finish(self, name, color=(1,1,1), pixels=None, glow=None, emission=None, rough=.65, metal=0):
        pbr = dict(baseColorFactor=[*color,1], roughnessFactor=rough, metallicFactor=metal)
        if pixels is not None:
            pbr["baseColorTexture"] = self.texture(name, pixels)
        mat = dict(name=name, pbrMetallicRoughness=pbr, doubleSided=True)
        if glow is not None and glow.any():
            mat["emissiveTexture"] = self.texture(name+" lights", glow, True)
            mat["emissiveFactor"] = [.91,.91,.91]
        if emission:
            mat["emissiveFactor"] = emission
        self.materials[name] = self.glb.add("materials", mat)

    def surface(self, name, triangles, scale=24, normals=None, uv=None, color=None):
        xyz = np.asarray(triangles).reshape(-1,3,3)
        # Keep structural skins, deck profiles and foundations. Leave the
        # decorative trim and lamps out of the collision mesh.
        if self.structure and name not in ("Graphite", "Titanium", "Brass", "Ice", "Amber"):
            self.structures[self.structure].append(xyz)
        a, b, c = xyz.transpose(1,0,2)
        normal = unit(np.cross(b-a, c-a))
        if normals is None:
            normals = np.repeat(normal[:,None,:], 3, axis=1)
        if uv is None:
            # Project in metres, so neighbouring faces keep their floor lines
            # and long bridge spans never stretch a single texture.
            axis = np.abs(normal).argmax(1)
            u = np.where((axis==0)[:, None], xyz[:,:,2], xyz[:,:,0])
            v = np.where((axis==1)[:, None], xyz[:,:,2], -xyz[:,:,1])
            uv = np.stack((u, v), axis=-1) / scale
        if color is None:
            color = np.ones_like(xyz)
        self.surfaces[name].append(np.concatenate((xyz, normals, uv, color), axis=2).reshape(-1,11))

    def girder(self, name, a, b, width, depth=None):
        """Square-edged structural trim, with the long axis between the two end points."""
        a, b = np.array(a), np.array(b)
        d = b-a
        d = d/np.linalg.norm(d)
        ref = [0,1,0] if abs(d[1])<.98 else [1,0,0]
        x = np.cross(d, ref)
        x /= np.linalg.norm(x)
        y = np.cross(d, x) * (depth or width)/2
        x *= width/2
        offsets = np.array([-x-y, x-y, x+y, -x+y])
        p = np.vstack((a+offsets, b+offsets))
        quads = np.array([[3,2,1,0], [4,5,6,7], [0,1,5,4], [1,2,6,5], [2,3,7,6], [3,0,4,7]])
        self.surface(name, p[quads[:, [[0,1,2],[0,2,3]]]])

    def ring(self, name, centre, radius, height, sides=12, taper=1):
        angle = np.arange(sides)*2*np.pi/sides
        circle = np.column_stack((np.cos(angle), np.zeros(sides), np.sin(angle)))*radius
        bottom = centre+circle-[0,height/2,0]
        top = centre+circle*taper+[0,height/2,0]
        self.band(name, bottom, top)
        for edge, sign in [(top, 1), (bottom, -1)]:
            cap = np.broadcast_to(np.add(centre, [0,sign*height/2,0]), edge.shape)
            self.surface(name, np.stack((cap, edge, np.roll(edge,sign,axis=0)),axis=1))

    def band(self, name, bottom, top):
        bands = np.stack((bottom, top, np.roll(top,-1,axis=0), np.roll(bottom,-1,axis=0)),axis=1)
        self.surface(name, bands[:, [[0,1,2],[0,2,3]]], 12)

    def save(self):
        structures = []
        for name, rows in self.structures.items():
            points, ids = np.unique(np.vstack(rows).reshape(-1,3).astype("<f4"),
                                    axis=0, return_inverse=True)
            structures.append(dict(name=name, vertices=points.tolist(),
                                   triangles=ids.reshape(-1,3).tolist()))
        (OUTPUT / "structures.json").write_text(json.dumps(structures, separators=(",", ":"))+"\n")
        primitives = []
        for name, rows in self.surfaces.items():
            mat = self.materials[name]
            pbr = self.glb.doc["materials"][mat]["pbrMetallicRoughness"]
            values = np.vstack(rows).astype("<f4")
            if "baseColorTexture" not in pbr:
                values[:, 6:8] = 0
            v, ids = np.unique(values, axis=0, return_inverse=True)
            attr = {"POSITION": self.glb.accessor(v[:,:3], "VEC3", target=34962, bounds=True),
                    "NORMAL": self.glb.accessor(v[:,3:6], "VEC3", target=34962)}
            if "baseColorTexture" in pbr:
                attr["TEXCOORD_0"] = self.glb.accessor(v[:,6:8], "VEC2", target=34962)
            if not np.all(v[:,8:]==1):
                attr["COLOR_0"] = self.glb.accessor(v[:,8:], "VEC3", target=34962)
            idx = self.glb.accessor(ids.ravel(), "SCALAR", "<u2" if len(v)<65536 else "<u4", 34963)
            primitives.append(dict(attributes=attr, indices=idx, material=mat))
        self.glb.add("meshes", dict(name="Island City", primitives=primitives))
        self.glb.add("nodes", dict(name="Island", mesh=0))
        self.glb.doc["scenes"][0]["nodes"].append(0)
        self.glb.save(OUTPUT / "island.glb")


def landscape(city, parts):
    p, faces, ground = terrain(parts)
    # Use the rock projection on steep faces to avoid stretching the
    # overhead meadow texture down the sides of the lip.
    a,b,c = p[faces].transpose(1,0,2)
    incline = unit(np.cross(b-a,c-a))[:,1]
    lawn = ground & (p[faces,1].mean(1) > -30) & (incline > .6)
    for high, name in [(True,"Highland"), (False,"Basalt")]:
        ids = faces[lawn==high]
        tris = p[ids]
        a,b,c = tris.transpose(1,0,2)
        face = unit(np.cross(b-a,c-a))
        sums = np.zeros_like(p)
        for col in ids.T:
            np.add.at(sums, col, face)
        normal = unit(sums[ids].reshape(-1,3)).reshape(tris.shape)
        if high:
            city.surface(name, tris, normals=normal, uv=tris[:,:,[0,2]]/680+.5)
        else:
            # Keep individual fractured facets readable from below.
            normal = unit((normal + 1.35*face[:,None]).reshape(-1,3)).reshape(tris.shape)
            shade = np.clip(.83 + .18*np.sin(p[:,0]*.16 + p[:,2]*.05) + .001*p[:,1], .38, 1)
            city.surface(name, tris, 105, normals=normal, color=shade[ids,None]*[.93,.96,1])


def bridge(city, p):
    # Follow all five original deck stations, including the central sag.
    lo, hi = p.min(0), p.max(0)
    along = (hi-lo).argmax()
    across = 2-along
    top = p[p[:,1]>hi[1]-2]
    stations = np.unique(top[:,along].round(3))
    assert len(stations)==5
    heights = [top[top[:,along].round(3)==s,1].max() for s in stations]
    centre = (lo[across]+hi[across])/2
    half = (hi[across]-lo[across])/2
    def point(s, side, drop):
        v = np.zeros(3)
        v[along] = s
        v[across] = centre + side
        v[1] = np.interp(s, stations, heights)-drop
        return v

    for a, b in zip(stations, stations[1:]):
        for sign in [-1,1]:
            for lateral, drop, width, name in [
                (half, .15, .42, "Titanium"), (half-.54, -.03, .14, "Amber"),
                (half-.23, 3.32, .46, "Graphite"),
            ]:
                city.girder(name, point(a, sign*lateral, drop), point(b, sign*lateral, drop), width)
            steps = np.linspace(a,b, max(2, int(np.ceil((b-a)/6)))+1)
            for i, (s,t) in enumerate(zip(steps, steps[1:])):
                high, low = point(s, sign*half, .3), point(t, sign*(half-.18), 3.25)
                if i%2:
                    high, low = point(t,sign*half,.3), point(s,sign*(half-.18),3.25)
                city.girder("Brass", high, low, .23)
    for s in stations:
        for sign in [-1,1]:
            city.girder("Graphite", point(s, sign*half,-.4), point(s, sign*(half-.2),3.67),.58)
            city.girder("Ice", point(s, sign*half,-.65), point(s, sign*half,-.32),.49)


def trim(city, p, f, name, width, minimum, threshold=.64, deck_lights=False):
    """Trace exposed hard corners without outlining coplanar triangles."""
    v, ids = np.unique(p.round(4), axis=0, return_inverse=True)
    faces = ids.ravel()[f]
    a,b,c = v[faces].transpose(1,0,2)
    normals = unit(np.cross(b-a,c-a))
    shared = defaultdict(list)
    for tri, n in zip(faces, normals):
        for edge in ((0,1),(1,2),(2,0)):
            shared[tuple(sorted(tri[list(edge)]))].append(n)
    for (i,j), ns in shared.items():
        if np.linalg.norm(v[i]-v[j]) < minimum:
            continue
        if len(ns)==2 and np.dot(*ns)>threshold:
            continue
        city.girder(name, v[i], v[j], width)
        if deck_lights and any(n[1] > .8 for n in ns) and np.linalg.norm(v[i]-v[j]) > 7:
            step = (v[j]-v[i])*.05
            city.girder("Amber", v[i]+step+[0,.11,0], v[j]-step+[0,.11,0], .14)


def foundation(city, p):
    # The six- and eight-sided feet sit on an incline. Extend their outlines
    # through the lawn so no daylight shows beneath the downhill edge.
    foot = np.unique(p[p[:,1] < p[:,1].min()+.05], axis=0)
    centre = foot.mean(0)
    offsets = foot-centre
    offsets = offsets[np.argsort(np.arctan2(offsets[:,2], offsets[:,0]))]
    rim = centre+offsets*1.07
    city.band("steel", rim-[0,6,0], rim)
    city.band("Titanium", rim, centre+offsets)


def hangar(city, p, faces):
    bottom, apex = p[:,1].min(), p[:,1].max()
    eaves = np.unique(p[:,1])[-2]
    roof = p[faces,1].min(1) >= eaves-.1
    a,b,c = p[faces].transpose(1,0,2)
    deck = abs(unit(np.cross(b-a,c-a))[:,1]) > .9
    city.surface("copper",p[faces[roof]],18)
    city.surface("steel",p[faces[deck & ~roof]],14)
    city.surface("bulky",p[faces[~deck & ~roof]],30)
    trim(city,p,faces,"Titanium",.82,7)

    # Interpolate between the four original corners at grade and at the
    # eaves. Both towers share the same passage heights relative to the tip.
    def corners(y):
        v = p[p[:,1]==y]
        lo, hi = v.min(0), v.max(0)
        return np.array([[lo[0],y,lo[2]], [hi[0],y,lo[2]], [hi[0],y,hi[2]], [lo[0],y,hi[2]]])
    base = corners(bottom)
    slope = (corners(eaves)-base)*(apex-bottom)/(eaves-bottom)
    for level in [.08, .315, .426, .543, .68, .797, .922]:
        outline = base+level*slope
        for a,b in zip(outline,np.roll(outline,1,axis=0)):
            city.girder("Graphite",a,b,1.18,1.3)
            if level in (.68,.797):
                city.girder("Ice",a+.16*(b-a),b-.16*(b-a),1.28,.28)
    tip = p[p[:,1].argmax()]
    city.girder("Amber", tip-[0,.7,0], tip+[0,.35,0], 1)


def architecture(city, parts):
    # The southern turret's only window is collapsed to a speck in the
    # export. Restore the three bay windows from its identical neighbour.
    offset = parts[56][2].min(0)-parts[63][2].min(0)
    bays = [(node,kind,p+offset,f) for node,kind,p,f in parts[60:63]]
    parts = parts.copy()
    parts[57] = bays[0]
    parts.extend(bays[1:])
    for index, (node, kind, p, faces) in enumerate(parts[2:], 2):
        # The three finishes of the diamond tower form one shell.
        city.structure = "Diamond" if index in (36,37,38) else f"{index}-{node}"
        lo, hi = p.min(0), p.max(0)
        x, _, z = (lo+hi)/2
        if kind in ("tall","smltowr1"):
            foundation(city,p)
        if kind=="rustbrid":
            city.surface("steel", p[faces], 14)
            if len(faces)==48:
                bridge(city,p)
            else:
                trim(city,p,faces,"Brass",.21,3,.84,deck_lights=True)
        elif kind=="bulky":
            hangar(city,p,faces)
        elif kind=="tall":
            city.surface(kind,p[faces],23)
            trim(city,p,faces,"Titanium",.44,12,.82)
            apex = p[p[:,1].argmax()]
            city.girder("Ice",apex-[0,1,0],apex+[0,.35,0],.7)
        elif kind=="ryan":
            a,b,c = p[faces].transpose(1,0,2)
            deck = abs(unit(np.cross(b-a,c-a))[:,1]) > .72
            city.surface("copper",p[faces[deck]],18)
            city.surface(kind,p[faces[~deck]],28)
            for edge in ((0,1),(1,2),(2,0)):
                pairs = p[faces[~deck][:,edge]]
                ends = pairs[pairs[:,:,1].max(1)<-15]
                if len(ends):
                    walls = np.concatenate((ends,ends[:,::-1]-[0,3,0]),axis=1)
                    city.surface("steel",walls[:,[[0,1,2],[0,2,3]]],12)
            trim(city,p,faces,"Brass",.58,9)
        elif kind=="ruin1":
            city.surface("ivory",p[faces],22)
            trim(city,p,faces,"Brass",.3,8,.85)
            for sx in (-1,1):
                for sz in (-1,1):
                    a = [x+sx*((hi[0]-lo[0])/2-3.4),hi[1]-.8,z+sz*((hi[2]-lo[2])/2-3.4)]
                    city.girder("Graphite",a,np.add(a,[0,.92,0]),1.85)
                    city.girder("Ice",np.add(a,[0,.92,0]),np.add(a,[0,1.18,0]),1.3)
        elif kind=="ruin2":
            city.surface("ivory",p[faces],16)
            radius = (hi[2]-lo[2])/2
            for y in [lo[1]+2.8, hi[1]-3.1]:
                city.ring("Graphite",[x,y,z],radius+.23,1.65)
                city.ring("Brass",[x,y,z],radius+.28,.55)
        elif kind=="smltowr1":
            roof = p[faces,1].min(1)>hi[1]-2
            city.surface(kind,p[faces[~roof]],24)
            city.surface("copper",p[faces[roof]],11)
            city.ring("Brass",[x,hi[1]-1.9,z],6.95,.71,8)
            city.ring("Amber",[x,hi[1]-2.36,z],6.45,.3,8)
        elif kind=="smltowr2":
            glass = abs(p[faces,1].mean(1)-(lo[1]+hi[1])/2)<1.75
            city.surface("flyt1",p[faces[glass]],10)
            city.surface("copper",p[faces[~glass]],10)
            trim(city,p,faces,"Brass",.17,2.3,.75)
        elif index in (58,59):
            city.surface("ivory" if index==58 else "steel",p[faces],16)
            if index==59:
                city.ring("Ice",[x,63.6,z],9.38,.4,32)
                city.ring("Brass",[x,64.1,z],9.25,.32,32)
        else:
            city.surface("ivory" if kind=="flyt2" else kind,p[faces],26)
            trim(city,p,faces,"Titanium",.42,10)


if __name__ == "__main__":
    source = MODELS / "city/the_city.x"
    with TemporaryDirectory() as temp:
        parts = list(source_parts(source, Path(temp)))
    island = City(source, parts)
    landscape(island, parts)
    architecture(island, parts)
    island.save()
