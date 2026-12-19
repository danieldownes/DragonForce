"""Refine the original Draconian for flight without altering the archival GLB."""

from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, zoom

from convert_models import (GLB, MODELS, ROOT, TEXTURES, animate, dragon_skin,
                            import_scene, traverse, unit)


def controls(mesh, world, joints):
    """Columns are bind-space XYZ followed by the full vector of skin weights."""
    xyz = np.asarray(mesh.vertices).reshape(-1, 3) @ world[:3, :3].T + world[:3, 3]
    weights = np.zeros((len(xyz), len(joints)))
    for bone in mesh.bones:
        weights[np.asarray(bone.weight_vertex_ids), joints[bone.name]] = bone.weights
    return (np.column_stack((xyz, weights)), np.array(mesh.texcoords[0]).reshape(-1, 2),
            np.array(mesh.indices, int).reshape(-1, 3))


def repair(body, head, legs, joints):
    # These are control points in the archived dragon.x, before UV welding.
    torso, _, back = body
    skull, head_uv, snout = head
    feet, uv, thighs = legs
    if (len(torso), len(skull), len(feet)) != (524, 544, 220):
        raise ValueError("The dragon.x control mesh has changed")

    # Eight overlapping triangles lie flat along the spine, inside the body.
    back = back[~(back < 3).all(axis=1)]
    # The left nostril and the palate share an edge through the snout.
    # Give the nostril the same depth as the one on the other side.
    skull[157, :3] = skull[283, :3]
    skull[157, 0] = .52 - skull[283, 0]
    skull[56, :3] = [.26, 12.4, 40.7]

    # Each fang has four identical tip vertices and a collapsed end ring.
    # Sink the open roots into the gums and bind each whole tooth to one jaw.
    caps = []
    for i in range(284, len(skull), 13):
        fang = skull[i:i+13]
        upper = fang[0, 1] > 8
        fang[:, 3:] = 0
        fang[:, 3 + joints["Bone-head" if upper else "Bone-jaw"]] = 1
        # Shorten the back pair for clearance when the mouth closes.
        if upper and fang[0, 2] < 30:
            fang[:, 1] = 10.3 + (fang[:, 1] - 10.3) * .34
            fang[:, 0] = .3 + (fang[:, 0] - .3) * .78
        if upper and 35 < fang[0, 2] < 40:
            fang[8:, 1] += .86
        fang[[0, 3, 5, 7], 1] += .48 if upper else -.3
        # Sample the ivory section of the atlas right up to the gum line.
        head_uv[i:i+13, 0] = .17 + .45 * (head_uv[i:i+13, 0] - .17)
        head_uv[i:i+13, 1] = np.linspace(.21, .323, 3)[[0,1,1,0,1,0,1,0,2,2,2,2,2]]
        caps.extend([[i, i+5, i+3], [i, i+7, i+5]])
    snout = np.vstack((snout, caps))
    # Keep the eyes and brows on the skull when the jaw closes.
    rigid = (skull[:, 2] > 23) & (skull[:, 1] > 12)
    skull[rigid, 3:] = 0
    skull[rigid, 3 + joints["Bone-head"]] = 1

    # Replace the six flat membrane panels separately. Split each long inner
    # thigh edge at the missing hip vertex, matching both position and weights.
    thighs = thighs[(thighs < 166).all(axis=1)]
    feet, uv = feet[:166], uv[:166]
    # The forefoot bones turn almost 180 degrees relative to the shins in
    # Anim-1, collapsing the ankles under linear blending. Anchor the instep
    # on the shin and use the rear toe chain for the heel and opposing claw.
    for side, shin, heel, claw in [(-1, "Bone-right_shin", "Bone03", "Bone04"),
                                   (1, "Bone-right_shin01", "Bone07", "Bone05")]:
        mask = (feet[:, 0]*side > 0) & (feet[:, 1] < -77)
        z = feet[mask, 2]
        rear = np.clip((-z - 76) / 12, 0, 1)
        curl = np.clip((-z - 90) / 10, 0, 1) * .52
        feet[mask, 3:] = 0
        feet[mask, 3+joints[shin]] = 1 - rear
        feet[mask, 3+joints[heel]] = rear - curl
        feet[mask, 3+joints[claw]] = curl
        feet[mask, 1] -= 6 * np.clip((z + 64) / 18, 0, 1)**2
    for tip in (16, 82, 99, 165):
        knuckle = feet[tip-3:tip, :3]
        knuckle += .45 * (knuckle - knuckle.mean(0))
    for a, b, c, hip in [(45, 44, 39, 51), (128, 127, 123, 217)]:
        row, = np.flatnonzero((thighs == a).any(1) & (thighs == b).any(1))
        tip = len(feet)
        feet = np.vstack((feet, torso[hip]))
        blend = np.linalg.norm(torso[hip, :3] - feet[a, :3]) / np.linalg.norm(feet[b, :3] - feet[a, :3])
        uv = np.vstack((uv, uv[a] + blend * (uv[b] - uv[a])))
        thighs[row] = [c, a, tip]
        thighs = np.vstack((thighs, [c, tip, b]))

    # Weld the physical surface across texture seams, keeping UVs per corner.
    data = np.vstack((torso, skull, feet))
    _, first, ids = np.unique(data[:, :3].round(5), axis=0, return_index=True, return_inverse=True)
    faces = np.vstack((back, snout + len(torso), thighs + len(torso) + len(skull)))
    corners = np.vstack((body[1], head[1], uv))[faces]
    material = np.repeat(np.arange(3), [len(back), len(snout), len(thighs)])
    faces = ids.ravel()[faces]
    keep = (np.diff(np.sort(faces, axis=1), axis=1) != 0).all(axis=1)
    return data[first], faces[keep], corners[keep], material[keep]


def refine(data, faces, uv, material):
    """One partial Loop subdivision. Keep pointed horns, claws and fangs sharp."""
    pairs = faces[:, [[0, 1], [1, 2], [2, 0]]].reshape(-1, 2)
    edges, index, count = np.unique(np.sort(pairs, axis=1), axis=0, return_inverse=True,
                                    return_counts=True)
    if (count != 2).any():
        raise ValueError("Unsealed surface in dragon")
    index = index.ravel()
    opposite = faces[:, [2, 0, 1]].ravel()
    middle = data[edges].mean(1)
    # Relax primarily across each edge. Keep the long, narrow details full.
    far = np.zeros_like(middle)
    np.add.at(far, index, data[opposite] * .5)
    diff = far - middle
    length = np.linalg.norm(data[edges[:, 0], :3] - data[edges[:, 1], :3], axis=1)
    limit = .15 * length / np.maximum(1e-6, np.linalg.norm(diff[:, :3], axis=1))
    middle += diff * np.minimum(.19, limit)[:, None]

    neighbours = np.zeros_like(data)
    np.add.at(neighbours, pairs[:, 0], data[pairs[:, 1]])
    degree = np.bincount(pairs[:, 0], minlength=len(data))
    shift = neighbours / np.maximum(degree[:, None], 1) - data
    shortest = np.full(len(data), np.inf)
    np.minimum.at(shortest, edges.ravel(), np.repeat(length, 2))
    scale = .18 * shortest / np.maximum(1e-6, np.linalg.norm(shift[:, :3], axis=1))
    scale[degree <= 3] = 0
    scale[(degree == 4) & (data[:, 2] > 24)] = 0
    updated = data + np.minimum(.25, scale)[:, None] * shift
    abc = np.column_stack((faces, index.reshape(-1, 3) + len(data)))
    tex = np.concatenate((uv, (uv + np.roll(uv, -1, axis=1)) / 2), axis=1)
    split = [[0, 3, 5], [3, 1, 4], [5, 4, 2], [3, 4, 5]]
    return (np.vstack((updated, middle)), abc[:, split].reshape(-1, 3),
            tex[:, split].reshape(-1, 3, 2), material.repeat(4))


def normals(xyz, faces):
    a, b, c = xyz[faces].transpose(1, 0, 2)
    normal = unit(np.cross(b-a, c-a))
    sums = np.zeros_like(xyz)
    for col in faces.T:
        np.add.at(sums, col, normal)
    return unit(sums)


def tangents(pos, normal, uv, faces):
    """Build a tangent frame per UV chart, including mirrored texture islands."""
    a, b, c = pos[faces].transpose(1, 0, 2)
    st, u, v = uv[faces].transpose(1, 0, 2)
    (du, dv), (eu, ev) = (u-st).T, (v-st).T
    det = du*ev - dv*eu
    inv = np.divide(1, det, out=np.zeros_like(det), where=np.abs(det) > 1e-10)
    def accumulate(x, y):
        delta = (b-a)*(x*inv)[:, None] - (c-a)*(y*inv)[:, None]
        total = np.zeros_like(pos)
        for col in faces.T:
            np.add.at(total, col, delta)
        return total
    t = accumulate(ev, dv)
    t -= normal * np.sum(t*normal, axis=1, keepdims=True)
    # The old atlas has some zero-width islands on the claws.
    bad = np.linalg.norm(t, axis=1) < 1e-8
    axis = np.eye(3)[np.argmin(np.abs(normal[bad]), axis=1)]
    t[bad] = np.cross(normal[bad], axis)
    t = unit(t)
    sign = np.sum(np.cross(normal, t)*accumulate(-eu, -du), axis=1)
    return np.column_stack((t, np.where(sign < 0, -1, 1)))


def primitive(glb, material, data, normal, uv, faces, color=None):
    # Duplicate UV seams only after subdivision, keeping skin weights identical.
    keys, idx = np.unique(np.column_stack((faces.ravel(), uv.reshape(-1, 2))),
                          axis=0, return_inverse=True)
    v = keys[:, 0].astype(int)
    weights = data[v, 3:]
    top = np.argsort(-weights, axis=1, kind="stable")[:, :4]
    weights = np.take_along_axis(weights, top, axis=1)
    weights /= weights.sum(1, keepdims=True)
    top[weights == 0] = 0
    attr = {
        "POSITION": glb.accessor(data[v, :3], "VEC3", target=34962, bounds=True),
        "NORMAL": glb.accessor(normal[v], "VEC3", target=34962),
        "TEXCOORD_0": glb.accessor(keys[:, 1:], "VEC2", target=34962),
        "JOINTS_0": glb.accessor(top, "VEC4", "u1", 34962),
        "WEIGHTS_0": glb.accessor(weights, "VEC4", target=34962),
    }
    if "normalTexture" in glb.doc["materials"][material]:
        frame = tangents(data[v, :3], normal[v], keys[:, 1:], idx.reshape(-1, 3))
        attr["TANGENT"] = glb.accessor(frame, "VEC4", target=34962)
    if color is not None:
        tint = np.round(np.clip(color[v], 0, 1)*255)
        attr["COLOR_0"] = glb.accessor(np.column_stack((tint, np.full(len(v), 255))),
                                       "VEC4", "u1", target=34962)
        glb.doc["accessors"][attr["COLOR_0"]]["normalized"] = True
    return dict(material=material, attributes=attr,
                indices=glb.accessor(idx.ravel(), "SCALAR", "<u2", 34963))


def grid(rows, cols):
    a = np.arange(rows*cols).reshape(rows, cols)[:-1, :-1, None]
    return (a + [0, 1, cols, 1, cols+1, cols]).reshape(-1, 3)


def wings(torso, joints):
    """Fit the six sails to the animated fingers, right out to the ivory spurs."""
    panels = []
    for sign, starts, arm in [
        (1, [332, 364, 396], [278, 271, 255, 239, 24, 38]),
        (-1, [492, 460, 428], [115, 108, 92, 75, 24, 38]),
    ]:
        # Mean position and skinning of each five-point knuckle ring
        fingers = [torso[i+6:i+31].reshape(5, 5, -1).mean(1) for i in starts]
        wrist = np.mean([torso[i:i+6].mean(0) for i in starts], axis=0)
        for j in range(3):
            left = fingers[j]
            if j < 2:
                right = fingers[j+1]
            else:
                # The inner sail curves around the elbow into the flank.
                right = torso[arm[:5]].copy()
                right[-1] = torso[arm[-1]]
                right[-1, 1] -= 13
                # A broad blend with both thigh bones crowds the wing joints
                # out of the four available slots and kinks the trailing edge.
                right[-1, 3:] = 0
                right[-1, 3+joints["Bone-pelvis"]] = 1
            s = np.linspace(0, 1, 17)[None, :]
            r = np.linspace(.045, 1, 21)[:, None]
            arch = np.sin(np.pi*s)
            radius = r * (1 - (.085 if j < 2 else .035) * arch * r**3)
            def sample(curve):
                path = np.vstack((wrist, curve))
                return PchipInterpolator(np.arange(6), path)(radius * 5)
            points = sample(left) * (1-s[..., None]) + sample(right) * s[..., None]
            points[:, :, 1] += arch * r * (4.8 - 2*r + .48*np.sin(6*np.pi*s))
            if j == 2:
                points[:, :, 1] -= 7 * arch * r**2
                points[:, :, 2] += 7 * arch * r**2
            uv = np.stack(np.broadcast_arrays(s, r), axis=-1)
            faces = grid(*points.shape[:2])
            if sign < 0:
                faces = faces[:, ::-1]
            panels.append((points.reshape(-1, points.shape[-1]), uv.reshape(-1, 2), faces))
    offsets = np.cumsum([0] + [len(panel[0]) for panel in panels])
    return (np.vstack([p for p, _, _ in panels]), np.vstack([t for _, t, _ in panels]),
            np.vstack([f + i for i, (_, _, f) in zip(offsets, panels)]))


def texture(glb, name, values):
    """Encode a procedural material channel inside the GLB."""
    with BytesIO() as out:
        Image.fromarray(np.uint8(np.clip(values * 255 + .5, 0, 255))).save(out, "PNG")
        image = glb.add("images", dict(name=name, mimeType="image/png",
                                      bufferView=glb.view(out.getvalue())))
    return {"index": glb.add("textures", {"source": image})}


def normal_map(glb, name, height):
    dy, dx = np.gradient(height)
    vec = np.stack((-dx, -dy, np.ones_like(dx)), axis=2)
    vec /= np.linalg.norm(vec, axis=2, keepdims=True)
    # Quantisation keeps the mostly flat regions cheap to store.
    return texture(glb, name, np.round(vec * 16) / 32 + .5)


def relief(glb, material, atlas, rng):
    # The original PNG remains the albedo. Use its painted grooves as a
    # height signal so bevels follow the artist's individual scales.
    with Image.open(TEXTURES / "dragon" / atlas) as source:
        light = np.asarray(source, dtype=float)[:, :, :3].mean(2) / 255
    field = zoom(gaussian_filter(light, .85), 2)
    h = np.tanh((field - .26) * 5) * 1.65 + field
    # Fine pebbled hide between the plates, and growth rings on the horns.
    grain = zoom(rng.normal(size=(256, 256)), 4)
    y, x = np.mgrid[:1024, :1024] / 1024
    h += .17 * grain + .055 * zoom(rng.normal(size=(512, 512)), 2)
    if atlas == "HEAD4.png":
        rings = 2*np.pi*(x * 41 + .35*np.sin(27*y) + .04*grain)
        h += (y < .23) * (x > .46) * (.48*np.sin(rings) - .19*np.sin(2*rings))
    material["normalTexture"] = normal_map(glb, atlas.split(".")[0] + " relief", h)
    material["pbrMetallicRoughness"]["roughnessFactor"] = .57
    return light


def sculpt(data, faces, uv, material, luma):
    """Raise individual scales and curl the talons on the subdivided skin."""
    xyz = data[:, :3]
    normal = normals(xyz, faces)
    x, y, z = xyz.T
    # Average the painted heights at chart borders to avoid splitting seams.
    shade = np.zeros(len(data))
    count = np.zeros(len(data))
    for i, image in enumerate(luma):
        mask = material == i
        u, v = np.floor(uv[mask] * image.shape[0]).astype(int).transpose(2, 0, 1)
        values = image[v % len(image), u % len(image)]
        np.add.at(shade, faces[mask], values)
        np.add.at(count, faces[mask], 1)
    shade /= count
    hide = np.clip((22-z)/18, 0, 1) * np.clip((28-np.abs(x))/12, 0, 1)
    hide *= np.clip((y+57)/18, 0, 1) * np.clip((z+230)/95, 0, 1)
    height = hide * .57 * np.tanh((shade-.38)*6) * np.clip(normal[:, 1]+.85, .1, 1)
    # Follow the dorsal midline with a tapered row of overlapping scutes.
    width = np.interp(z, [-253, -135, -65, -10, 15], [.1, 3, 7, 5, .1])
    ridge = np.exp(-(x/width)**2) * np.clip(normal[:, 1], 0, 1) * hide
    scute = .5 + .5*np.cos((z - .7*np.abs(x)) * .44)
    height += ridge * (1.15 + 1.5*scute)
    front = (y < -72) & (z > -55)
    t = np.clip((z[front]+55)/9, 0, 1)
    xyz[front, 1] += 2.1 * np.sin(np.pi*t)
    xyz[front, 2] += 1.9 * np.sin(np.pi*t)
    xyz += height[:, None] * normal
    # Shade recesses and keep the armoured dorsal scales cooler than the belly.
    shade = np.clip(shade*2.7, 0, 1)
    color = (.75 + .25*shade[:, None]) * np.ones((1, 3))
    color -= (hide*np.clip(normal[:, 1]+.5, 0, 1))[:, None] * [.17, .015, .04]
    color += (ridge*scute)[:, None] * [.18, .05, .02]
    return color


def sail_material(glb, rng):
    # Across the membrane, then out towards the trailing edge. The ribs fan
    # out with the geometry, so the grain runs in the direction of tension.
    y, x = np.mgrid[:512, :512] / 511
    def noise(h, w):
        return zoom(rng.normal(size=(h, w)), (512/h, 512/w))
    marbling = noise(10, 18) + .44*noise(32, 32) + .18*noise(96, 96)
    fibres = noise(6, 192) + .28*noise(24, 384)
    fold = np.sin(x*36 + y*1.3 + .26*marbling)
    ridges = np.sin(x*81 - y*2 + .32*marbling)
    veins = np.zeros_like(x)
    for i in range(1, 12):
        path = (i + .2*np.sin(y*5 + i*3)) / 12 + .004*marbling
        width = .001 + .003*(1-y)
        veins += np.exp(-((x-path)/width)**2)
        for k in range(3):
            offset = y - .2 - k*.24 - .07*np.sin(i)
            twig = path + (-1)**k * .19*offset + .003*marbling
            veins += np.exp(-((x-twig)/.0015)**2 - (offset/.17)**2) * (offset > 0)
    edge = np.minimum(np.minimum(x, 1-x), 1-y)
    rim = np.exp(-edge*33)
    welt = np.exp(-((edge-.016)/.006)**2)
    shade = (.89 + .065*marbling + .035*fibres + .035*fold + .014*ridges
             - .19*veins - .48*rim + .16*welt - .4*np.exp(-y*6))
    red = np.array([.716, .267, .208]) * shade[..., None]
    red += (marbling*.018 + .11*y)[..., None] * [.34, .59, .47]
    height = .29*fibres + .86*veins + .92*welt + 1.2*fold + .4*ridges
    pbr = dict(baseColorTexture=texture(glb, "Sinew", red), roughnessFactor=.69, metallicFactor=0)
    return glb.add("materials", dict(name="Wing membranes", doubleSided=True,
                   pbrMetallicRoughness=pbr, normalTexture=normal_map(glb, "Veins", height)))


def eyes(glb, joints):
    # Convex eye surfaces sit under the original brows, with a narrow vertical pupil.
    v, u = np.mgrid[-1:1:128j, -1:1:256j]
    radius = np.hypot(u * 2.35, v)
    angle = np.arctan2(v, u*2.35)
    iris = np.clip(7*(.94-radius), 0, 1)
    iris *= np.clip((np.abs(u)*8 + v*v - .82)*9, 0, 1)
    iris *= .95 + .10*np.sin(52*angle + radius*8)
    amber = np.stack((1.35-.23*radius, .87-.55*radius, .08-.06*radius), axis=2)
    base = np.array([.29, .041, .012])*np.maximum(0, 1-u*u-v*v)[..., None]
    paint = base * (radius > .87)[..., None] + iris[..., None]*amber
    paint += np.exp(-((u+.14)**2*430+(v+.38)**2*120))[..., None]
    tex = texture(glb, "Amber irises", paint)
    mat = glb.add("materials", dict(name="Eyes", emissiveTexture=tex, emissiveFactor=[1, .75, .42],
                  pbrMetallicRoughness=dict(baseColorTexture=tex, metallicFactor=0, roughnessFactor=.22)))
    v, u = np.mgrid[-1:1:11j, -1:1:19j]
    uv = np.column_stack((u.ravel(), v.ravel())) * .5 + .5
    shape = 1 - u*u - v*v
    data = np.zeros((2*len(uv), 3+len(joints)))
    data[:, 3+joints["Bone-head"]] = 1
    for k, side in enumerate((1, -1)):
        xyz = np.stack((.245 + side*(2.11 + .69*shape - .1*u),
                        15.24 - .79*v - .33*u, 30.48 + 2.58*u), axis=2)
        data[k*len(uv):(k+1)*len(uv), :3] = xyz.reshape(-1, 3)
    faces = grid(*u.shape)
    faces = np.vstack((faces, faces[:, ::-1] + len(uv)))
    return primitive(glb, mat, data, normals(data[:, :3], faces),
                     np.tile(uv, (2, 1))[faces], faces)



def build(scene, source):
    glb = GLB(source)
    glb.doc["asset"]["generator"] = "Dragon Force Draconian"
    joints = dragon_skin(glb, scene)
    world, = [w for node, w in traverse(scene.root_node) if node.mesh_indices]
    body, head, legs = [controls(m, world, joints) for m in scene.meshes]
    surface = repair(body, head, legs, joints)
    data, faces, uv, material = refine(*refine(*surface))
    parts = []
    rng = np.random.default_rng(2004)
    materials = []
    luma = []
    for mesh, atlas, name in zip(scene.meshes, ["BODY.png", "HEAD4.png", "LEGS.png"],
                                 ["Scales", "Horns and jaw", "Talons"], strict=True):
        mat = glb.material(scene, mesh.material_index, True)
        materials.append(mat)
        finish = glb.doc["materials"][mat]
        finish["name"] = name
        luma.append(relief(glb, finish, atlas, rng))
    color = sculpt(data, faces, uv, material, luma)
    normal = normals(data[:, :3], faces)
    for index, mat in enumerate(materials):
        mask = material == index
        parts.append(primitive(glb, mat, data, normal, uv[mask], faces[mask], color))

    membrane, tex, triangles = wings(body[0], joints)
    parts.append(primitive(glb, sail_material(glb, rng), membrane,
                           normals(membrane[:, :3], triangles), tex[triangles], triangles))
    parts.append(eyes(glb, joints))
    mesh = glb.add("meshes", dict(name="Draconian", primitives=parts))
    node = glb.add("nodes", dict(name="Dragon", mesh=mesh, skin=0))
    glb.doc["scenes"][0]["nodes"].append(node)
    animate(glb, scene.animations[0])
    glb.save(ROOT / "assets/dragons/draconian.glb")


if __name__ == "__main__":
    source = MODELS / "dragon/dragon.x"
    with TemporaryDirectory() as temp:
        build(import_scene(source, Path(temp)), source)
