"""
Export the exploded-window animation for the homepage "Take the window apart" section.

Run (Blender 4.2+ / 5.x):
  blender -b Aluminum_Window_Exploded_View.blend --python tools/export_exploded_window.py -- public/models/exploded

Outputs:
  window-exploded.glb   every visible part of the window (frame, glass, gaskets, hardware) as its own node, named
                        "<family>__<nnn>", with ONE animation: the artist's explode (scene frames 30 -> 60, sampled on
                        every frame). Frames 60-90 of the file are a hold and 90-120 the same move reversed, so the page
                        scrubs this one clip forwards and backwards instead.

The materials of the file (node trees with drivers and proximity highlights) are replaced by one plain material per
"role" (rx_profile, rx_alu ...). The page gives each role its finish (colour / metalness / roughness), as in "Inside the
frame". The .blend is never saved: everything here changes the in-memory copy only.
"""
import bpy, os, sys

OUT = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "public/models/exploded"
os.makedirs(OUT, exist_ok=True)

SCENE = "WEBSITE MASTER"
F_ASSEMBLED, F_EXPLODED = 30, 60

sc = bpy.data.scenes[SCENE]
wm = bpy.context.window_manager
if wm.windows:
    wm.windows[0].scene = sc
vl = sc.view_layers[0]

# ------------------------------------------------------------------ which parts, and which family each belongs to
visible = [
    o for o in sc.objects
    if o.type == "MESH" and o.visible_get(view_layer=vl) and not o.hide_render and not o.name.startswith("STUDIO")
]

PREFIX_FAMILY = {
    "Frame and sash": "frame",
    "Friction stay": "stay",
    "Drainage parts - VERIFY": "valve",
    "Handles and locks": "handle",
    "Corner alignment": "alignment",
    "Frame and sash raiser": "raiser",
    "Corner cleats": "cleats",
    "Safety linkage - VERIFY": "safety",
    "Gaskets": "gasket",
}
# parts with no "<group> | " prefix in the file, by what they are called there
LOOSE_FAMILY = (
    ("NRV valve", "valve"),
    ("Receiver", "receiver"),
    ("Reciever", "receiver"),
    ("B18.3.5M", "receiver"),  # the socket screws that hold the receiver
    ("Sash Part", "fitting"),  # black metal part + M5 screws + caps on the hinge side: not one of the nine showcase parts
    ("Frame part", "fitting"),
    ("IS 7485", "fitting"),
    ("cap", "fitting"),
)


def family_of(o):
    pre = o.name.split(" | ")[0] if " | " in o.name else ""
    if pre in PREFIX_FAMILY:
        return PREFIX_FAMILY[pre]
    for key, fam in LOOSE_FAMILY:
        if key in o.name:
            return fam
    return "fitting"


def role_of(matname, fam):
    n = matname.lower()
    if "glass" in n:
        return "glass"
    if "frame control" in n or "sash control" in n:
        return "profile"
    if "seal" in n or "rubber" in n:
        return "rubber"
    if "wire" in n or "steel" in n or n == "mat_0":
        return "steel"
    if "worn_black" in n or "black metal" in n or "locks" in n:
        return "black"
    if "plastic" in n:
        return "plastic"
    if "powder" in n:
        return "powder"
    return "alu"


role_mats = {}


def role_material(role):
    if role not in role_mats:
        m = bpy.data.materials.new(f"rx_{role}")
        m.use_nodes = True
        role_mats[role] = m
    return role_mats[role]


fams = {}
for o in visible:
    fam = family_of(o)
    names = [s.material.name for s in o.material_slots if s.material] or ["alu"]
    roles = list(dict.fromkeys(role_of(n, fam) for n in names))
    o.data.materials.clear()
    for r in roles:
        o.data.materials.append(role_material(r))
    fams.setdefault(fam, []).append(o)

# readable, unique node names (the page groups parts by the text before "__")
n = {}
for o in visible:
    fam = family_of(o)
    n[fam] = n.get(fam, 0) + 1
    o["_fam"] = fam
for fam, objs in fams.items():
    for i, o in enumerate(objs, start=1):
        o.name = f"{fam}__{i:03d}"

sc.frame_set(F_ASSEMBLED)
allv = [o for objs in fams.values() for o in objs]

# ------------------------------------------------------------------ export
# the parts hang under an animated parent empty: export it (and anything above it) too, or the parts would lose its transform
chain = []
for o in allv:
    p = o.parent
    while p and p not in chain:
        chain.append(p)
        p = p.parent

bpy.ops.object.select_all(action="DESELECT")
for o in allv + chain:
    o.hide_set(False)
    o.select_set(True)
vl.objects.active = allv[0]

sc.frame_start, sc.frame_end = F_ASSEMBLED, F_EXPLODED
path = os.path.join(OUT, "window-exploded.glb")
bpy.ops.export_scene.gltf(
    filepath=path,
    export_format="GLB",
    use_selection=True,
    use_active_scene=True,
    export_apply=True,
    export_yup=True,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False,
    export_extras=False,
    export_texcoords=False,
    export_tangents=False,
    export_vertex_color="NONE",
    export_animations=True,
    export_animation_mode="ACTIVE_ACTIONS",
    export_frame_range=True,
    export_force_sampling=True,
    export_frame_step=1,
    export_optimize_animation_size=False,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=7,
    export_draco_position_quantization=18,
    export_draco_normal_quantization=14,
)
print(f"[export] window-exploded.glb: {len(allv)} parts + {len(chain)} parents, {os.path.getsize(path)/1024:.0f} KB")
print("[export] families:", {k: len(v) for k, v in fams.items()})
