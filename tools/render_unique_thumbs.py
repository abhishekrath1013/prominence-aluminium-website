"""
The four round pictures in the homepage's "Unique solutions" rows (path traced with Cycles).

Run (Blender 5.x):
  blender -b --factory-startup --python tools/render_unique_thumbs.py -- <out-dir> [name ...]
  node tools/compose_unique_thumbs.mjs <out-dir>

Everything is modelled here, so no .blend is needed. The page crops each square to a circle.
Outputs: profiles.png, hinge.png, coating.png, shades.png
"""
import bpy, math, os, random, sys
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(args[0])
ONLY = args[1:]
os.makedirs(OUT, exist_ok=True)


def lin(h):
    def f(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(int(h[1:3], 16)), f(int(h[3:5], 16)), f(int(h[5:7], 16)), 1)


# ------------------------------------------------------------------ materials
def make(name, colour, metal=0.0, rough=0.5, grain=None, rough_var=0.0, brushed=None, spec=0.5):
    """grain = (size, depth) of a fine bump; brushed = stretch of the grain along one axis"""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(colour)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = spec
    geo = nt.nodes.new("ShaderNodeNewGeometry")

    def noise(scale, stretch=(1, 1, 1)):
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = stretch
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = scale
        nz.inputs["Detail"].default_value = 3.0
        nt.links.new(geo.outputs["Position"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
        return nz

    if grain:
        size, depth = grain
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Distance"].default_value = depth
        bump.inputs["Strength"].default_value = 1.0
        nt.links.new(noise(1 / size, brushed or (1, 1, 1)).outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    if rough_var:
        rg = nt.nodes.new("ShaderNodeMapRange")
        rg.inputs["From Min"].default_value, rg.inputs["From Max"].default_value = 0.3, 0.7
        rg.inputs["To Min"].default_value, rg.inputs["To Max"].default_value = rough - rough_var, rough + rough_var
        nt.links.new(noise(2.2, brushed or (1, 1, 1)).outputs["Fac"], rg.inputs["Value"])
        nt.links.new(rg.outputs["Result"], b.inputs["Roughness"])
    return m


def water():
    m = make("water", "#ffffff", rough=0.03)
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Transmission Weight"].default_value = 1.0
    b.inputs["IOR"].default_value = 1.33
    return m


# ------------------------------------------------------------------ geometry
def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def prism(name, loops, depth, mat, bevel=0.012, y=0.0, parent=None):
    """Extrudes a drawing in the XZ plane (outline first, then holes) from y to y + depth."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    for pts in loops:
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for i, (x, z) in enumerate(pts):
            sp.points[i].co = (x, z, 0, 1)
        sp.use_cyclic_u = True
    cu.extrude = max(depth / 2 - bevel, 0.001)
    cu.bevel_depth = bevel
    cu.bevel_resolution = 1
    cu.offset = -bevel
    cu.materials.append(mat)
    o = link(bpy.data.objects.new(name, cu))
    o.rotation_euler = (math.pi / 2, 0, 0)
    o.location = (0, y + depth / 2, 0)
    o.parent = parent
    return o


def rect(x0, z0, x1, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def box(name, x0, x1, y0, y1, z0, z1, mat, bevel=0.012, parent=None):
    return prism(name, [rect(x0, z0, x1, z1)], y1 - y0, mat, bevel, y0, parent)


def cylinder(name, r, h, at, mat, axis="Z", bevel=0.02, parent=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=h, location=at)
    o = bpy.context.object
    o.name = name
    if axis == "Y":
        o.rotation_euler = (math.pi / 2, 0, 0)
    o.data.materials.append(mat)
    mod = o.modifiers.new("bevel", "BEVEL")
    mod.width, mod.segments = bevel, 3
    for p in o.data.polygons:
        p.use_smooth = abs(p.normal.z) < 0.9
    o.parent = parent
    return o


def screw(at, r, mat, dark, parent=None):
    cylinder("screw", r, 0.05, at, mat, "Y", 0.015, parent)
    x, y, z = at
    for w, h in ((r * 1.1, r * 0.22), (r * 0.22, r * 1.1)):
        box("slot", x - w / 2, x + w / 2, y - 0.032, y - 0.022, z - h / 2, z + h / 2, dark, 0.002, parent)


# ------------------------------------------------------------------ stage
def reset(exposure=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            if any(d.type == kind for d in prefs.devices):
                for d in prefs.devices:
                    d.use = d.type == kind
                sc.cycles.device = "GPU"
                break
        except TypeError:
            pass
    sc.cycles.samples = 192
    sc.cycles.use_denoising = True
    sc.render.resolution_x = sc.render.resolution_y = 720
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.exposure = exposure
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = lin("#4a453f")
    bg.inputs["Strength"].default_value = 0.9


def look(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()


def area(at, target, power, size, colour="#ffffff"):
    l = bpy.data.lights.new("a", "AREA")
    l.energy, l.size = power, size
    l.color = lin(colour)[:3]
    o = link(bpy.data.objects.new("a", l))
    o.location = at
    look(o, target)
    return o


def camera(at, target, lens):
    c = bpy.data.cameras.new("c")
    c.lens = lens
    o = link(bpy.data.objects.new("c", c))
    o.location = at
    look(o, target)
    bpy.context.scene.camera = o


def orbit(target, dist, yaw, pitch):
    """camera position: yaw 0 looks along +Y, positive yaw moves it to the right; pitch is height"""
    y, p = math.radians(yaw), math.radians(pitch)
    t = Vector(target)
    return t + Vector((math.sin(y) * math.cos(p), -math.cos(y) * math.cos(p), math.sin(p))) * dist


def backdrop(y, colour="#35302c"):
    box("back", -30, 30, y, y + 0.2, -30, 30, make("backdrop", colour, rough=0.9, spec=0.2), 0.001)


# ------------------------------------------------------------------ 01  extruded sections
def profiles():
    reset(0.35)
    alu = make("anodised", "#c2bfba", 1.0, 0.4, grain=(0.012, 0.0012), brushed=(1, 0.04, 1), rough_var=0.06)

    def section(name, outline, holes, at, length):
        x, y, z = at
        o = prism(name, [outline] + [rect(*h) for h in holes], length, alu, 0.012, y)
        o.location.x, o.location.z = x, z

    # bottom left: outer frame section, with a nib and a glazing step
    section(
        "frame",
        [(0, 0), (1.72, 0), (1.72, 1.5), (1.5, 1.5), (1.5, 1.38), (0.74, 1.38), (0.74, 1.06), (0, 1.06),
         (0, 0.66), (-0.24, 0.66), (-0.24, 0.52), (0, 0.52)],
        [(0.08, 0.08, 0.64, 0.44), (0.72, 0.08, 1.64, 0.44), (0.08, 0.52, 0.64, 0.98), (0.72, 0.52, 1.14, 1.3),
         (1.22, 0.52, 1.64, 0.9), (1.22, 0.98, 1.64, 1.3)],
        (-1.78, 0.0, 0.0), 3.1,
    )
    # bottom right: sash section
    section(
        "sash",
        [(0, 0), (0.5, 0), (0.5, 0.12), (0.62, 0.12), (0.62, 0), (1.62, 0), (1.62, 1.02), (1.36, 1.02),
         (1.36, 1.5), (1.22, 1.5), (1.22, 1.36), (0.2, 1.36), (0.2, 1.5), (0, 1.5)],
        [(0.08, 0.08, 0.42, 0.56), (0.08, 0.64, 0.62, 1.28), (0.7, 0.2, 1.12, 0.94), (1.2, 0.2, 1.54, 0.52),
         (1.2, 0.6, 1.54, 0.94), (0.7, 1.02, 1.14, 1.28), (0.5, 0.2, 0.62, 0.56)],
        (0.04, 0.12, 0.0), 3.0,
    )
    # middle and top: slimmer sections laid on them
    section(
        "mullion",
        [(0, 0), (1.66, 0), (1.66, 0.74), (1.3, 0.74), (1.3, 0.86), (1.18, 0.86), (1.18, 0.74), (0, 0.74)],
        [(0.08, 0.08, 0.44, 0.66), (0.52, 0.08, 1.12, 0.66), (1.2, 0.08, 1.58, 0.36), (1.2, 0.44, 1.58, 0.66)],
        (-1.1, 0.35, 1.52), 2.7,
    )
    section(
        "bead",
        [(0, 0), (1.3, 0), (1.3, 0.9), (0.98, 0.9), (0.98, 1.2), (0.86, 1.2), (0.86, 1.08), (0.14, 1.08),
         (0.14, 1.2), (0, 1.2)],
        [(0.08, 0.08, 0.5, 0.52), (0.58, 0.08, 1.22, 0.52), (0.08, 0.6, 0.5, 1.0), (0.58, 0.6, 0.9, 1.0),
         (0.98, 0.6, 1.22, 0.82)],
        (-0.96, 0.75, 2.4), 2.4,
    )
    floor = make("floor", "#35302c", rough=0.34)
    box("floor", -30, 30, -20, 12, -0.3, -0.02, floor, 0.001)
    backdrop(9)
    area((-5, -6, 5), (0, 0, 1.4), 520, 3.5)
    area((6.5, 0.5, 3.5), (0, 1, 1.4), 300, 3.0, "#fff1e2")
    area((0, 3, 8), (0, 1, 1), 260, 4.0)
    area((-1.5, -9, 1.0), (0, 0, 1.4), 90, 6.0)
    target = (0.1, 1.0, 1.72)
    camera(orbit(target, 17.5, 29, 15), target, 124)


# ------------------------------------------------------------------ 02  hinge on an opening sash
def hinge():
    reset(0.5)
    coat = make("anthracite", "#5b6068", 0.35, 0.46, grain=(0.014, 0.002), rough_var=0.05)
    coat_dark = make("anthracite_dark", "#3a3e44", 0.35, 0.5, grain=(0.014, 0.002))
    rubber = make("epdm", "#0d0d0e", rough=0.62)
    steel = make("stainless", "#d3ccc0", 1.0, 0.3, grain=(0.01, 0.0008), brushed=(1, 1, 0.03), rough_var=0.07)
    silver = make("track", "#aaa6a0", 1.0, 0.42)
    glass = make("pane", "#20262a", 0.0, 0.04, spec=0.9)

    # sash: top rail and hanging stile, mitred at the corner
    prism("rail", [[(-6, 1.7), (1.0, 1.7), (-0.12, 0.58), (-6, 0.58)]], 0.62, coat, 0.022)
    prism("stile", [[(1.0, 1.7), (1.0, -6), (-0.12, -6), (-0.12, 0.58)]], 0.62, coat, 0.022)
    # raised outer lip, with its own mitre
    prism("rail_lip", [[(-6, 1.7), (1.0, 1.7), (0.74, 1.44), (-6, 1.44)]], 0.09, coat, 0.018, y=-0.07)
    prism("stile_lip", [[(1.0, 1.7), (1.0, -6), (0.74, -6), (0.74, 1.44)]], 0.09, coat, 0.018, y=-0.07)
    # silver gear groove along the top edge
    box("gear", -6, 0.9, 0.2, 0.34, 1.69, 1.75, silver, 0.012)
    # glazing bead, gasket, glass
    prism("bead", [[(-6, 0.58), (-0.12, 0.58), (-0.12, -6), (-0.36, -6), (-0.36, 0.34), (-6, 0.34)]], 0.3, coat_dark, 0.016, y=0.16)
    prism("gasket", [[(-6, 0.35), (-0.35, 0.35), (-0.35, -6), (-0.47, -6), (-0.47, 0.23), (-6, 0.23)]], 0.12, rubber, 0.025, y=0.25)
    box("pane", -6, -0.4, 0.34, 0.38, -6, 0.3, glass, 0.002)

    # outer frame beside the hanging edge
    box("jamb_gap", 1.0, 1.2, 0.34, 0.5, -6, 2.05, rubber)
    box("jamb_a", 1.16, 1.62, 0.02, 0.7, -6, 2.05, coat, 0.025)
    box("jamb_groove", 1.62, 1.76, 0.26, 0.7, -6, 2.05, rubber)
    box("jamb_b", 1.74, 2.5, 0.12, 0.7, -6, 2.05, coat_dark, 0.025)
    box("jamb_c", 2.5, 6, 0.3, 0.7, -6, 2.05, coat, 0.025)

    # three-knuckle butt hinge with its leaf screwed to the frame
    x, y = 1.08, -0.17
    for z, h in ((0.5, 0.56), (-0.16, 0.68), (-0.82, 0.56)):
        cylinder("knuckle", 0.17, h, (x, y, z), steel, "Z", 0.03)
        cylinder("washer", 0.15, 0.05, (x, y, z - h / 2 - 0.025), coat_dark, "Z", 0.008)
    cylinder("cap", 0.1, 0.09, (x, y, 0.82), steel, "Z", 0.04)
    cylinder("cap", 0.1, 0.09, (x, y, -1.16), steel, "Z", 0.04)
    box("leaf", 1.2, 1.54, -0.05, 0.03, -1.0, 0.62, steel, 0.02)
    dark = make("slot", "#26231f", 0.8, 0.5)
    for z in (0.4, -0.78):
        screw((1.4, -0.06, z), 0.085, steel, dark)

    backdrop(2.6, "#2c2825")
    area((-5, -5.5, 4.5), (0, 0, 0.3), 430, 3.0)
    area((5.5, -3.5, 1.5), (1, 0, -0.2), 190, 1.2, "#ffeedd")
    area((-1, -1.5, 6), (0, 0.2, 1.4), 150, 3.0)
    area((-7, -3, -1), (-1, 0, 0), 120, 5.0, "#dfe8f0")
    target = (0.7, 0.2, 0.03)
    camera(orbit(target, 14.5, -27, 17), target, 140)


# ------------------------------------------------------------------ 03  coated corner in the rain
def coating():
    reset(0.25)
    bronze = make("bronze", "#836652", 0.72, 0.4, grain=(0.016, 0.0026), rough_var=0.06)
    rubber = make("epdm", "#0e0c0b", rough=0.6)
    glass = make("pane", "#262d30", 0.0, 0.05, spec=0.9)
    wet = water()

    # bottom-left corner: outer face, stepped-back bead, gasket and glass
    prism("stile", [[(-1.7, -1.7), (-0.42, -0.42), (-0.42, 6), (-1.7, 6)]], 0.55, bronze, 0.035)
    prism("rail", [[(-1.7, -1.7), (6, -1.7), (6, -0.42), (-0.42, -0.42)]], 0.55, bronze, 0.035)
    prism("bead", [[(-0.42, -0.42), (6, -0.42), (6, -0.1), (-0.1, -0.1), (-0.1, 6), (-0.42, 6)]], 0.32, bronze, 0.03, y=0.24)
    prism("gasket", [[(-0.11, -0.11), (6, -0.11), (6, 0.03), (0.03, 0.03), (0.03, 6), (-0.11, 6)]], 0.16, rubber, 0.03, y=0.34)
    box("pane", 0.0, 6, 0.46, 0.5, 0.0, 6, glass, 0.002)
    # the frame below: a shadow gap, then the sill section
    box("gap", -1.7, 6, 0.1, 0.5, -1.86, -1.68, rubber)
    box("sill", -1.7, 6, 0.04, 0.55, -2.7, -1.84, bronze, 0.035)

    # raindrops: flat domes, a few large and many small
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1.0)
    proto = bpy.context.object
    mesh = proto.data
    mesh.materials.append(wet)
    for p in mesh.polygons:
        p.use_smooth = True
    bpy.data.objects.remove(proto)
    rnd = random.Random(7)
    placed = []

    def drops(count, x0, x1, z0, z1, y, rmin, rmax, inside=lambda x, z: True):
        made, tries = 0, 0
        while made < count and tries < count * 60:
            tries += 1
            x, z = rnd.uniform(x0, x1), rnd.uniform(z0, z1)
            r = rmin + (rmax - rmin) * rnd.random() ** 2.6
            if not inside(x, z) or any((x - a) ** 2 + (z - b) ** 2 < (r + c + 0.02) ** 2 and y == d for a, b, c, d in placed):
                continue
            placed.append((x, z, r, y))
            o = link(bpy.data.objects.new("drop", mesh))
            o.location = (x, y - r * 0.12, z)
            o.scale = (r * rnd.uniform(0.85, 1.05), r * 0.52, r * rnd.uniform(1.0, 1.3))
            made += 1

    # the mitre runs along x = z, so each part of the L is kept clear of the edges
    drops(70, -1.58, -0.55, -1.4, 2.2, 0.0, 0.016, 0.085, lambda x, z: x < min(-0.5, z - 0.08))
    drops(60, -1.4, 2.4, -1.58, -0.55, 0.0, 0.016, 0.08, lambda x, z: z < min(-0.5, x - 0.08))
    drops(150, 0.12, 2.4, 0.12, 2.4, 0.46, 0.01, 0.05)

    backdrop(2.6, "#2c2622")
    area((-5.5, -4, 4), (-0.6, 0, -0.4), 420, 2.2, "#fff0de")
    area((5, -5, 2.5), (0, 0, 0), 110, 4.0)
    area((2.5, -1.2, 3.5), (0.8, 0.5, 0.8), 70, 1.5, "#dce8f2")
    area((0, -7, -2), (-0.5, 0, -0.8), 80, 5.0)
    target = (-0.28, 0.2, -0.38)
    camera(orbit(target, 14.5, 19, 15), target, 108)


# ------------------------------------------------------------------ 04  shade fan
def shades():
    reset(0.42)
    steel = make("rivet", "#d8d2c8", 1.0, 0.26)

    def rounded(w, z0, z1, r, steps=6):
        pts = []
        for cx, cz, a0 in ((w / 2 - r, z1 - r, 0), (-w / 2 + r, z1 - r, 90), (-w / 2 + r, z0 + r, 180), (w / 2 - r, z0 + r, 270)):
            for i in range(steps + 1):
                a = math.radians(a0 + 90 * i / steps)
                pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
        return pts

    # front to back; the angle is clockwise from upright
    fan = [("#4a4c50", -7), ("#8c6a49", 11), ("#f6ecd8", 27), ("#ad4f35", 42), ("#3f5244", 57), ("#4e6580", 72)]
    for i, (colour, deg) in enumerate(fan):
        mat = make(f"shade{i}", colour, 0.15, 0.52, grain=(0.016, 0.0022))
        o = prism(f"slat{i}", [rounded(0.98, -0.34, 3.35, 0.14)], 0.055, mat, 0.012, y=i * 0.065)
        o.rotation_euler = (math.pi / 2, math.radians(deg), 0)
    cylinder("rivet_washer", 0.17, 0.04, (0, -0.012, 0), steel, "Y", 0.012)
    cylinder("rivet_head", 0.11, 0.09, (0, -0.05, 0), steel, "Y", 0.045)

    backdrop(0.72, "#38332f")
    area((-5, -5, 5), (1, 0, 1.4), 420, 3.0)
    area((6, -4, 0), (1, 0, 1), 140, 3.5, "#fff1e4")
    area((0, -8, 1), (1, 0, 1), 70, 6.0)
    target = (1.14, 0.2, 1.38)
    camera(orbit(target, 17.0, 6, -7), target, 110)


SCENES = {"profiles": profiles, "hinge": hinge, "coating": coating, "shades": shades}
for name, build in SCENES.items():
    if ONLY and name not in ONLY:
        continue
    build()
    bpy.context.scene.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    print("rendered", name)
