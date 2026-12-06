"""
Generates stylized low-poly UV-mapped GLB models for Paws and Clutter:
  - assets/models/kitten.glb
  - assets/models/human_maya.glb
  - assets/models/human_leo.glb
  - assets/models/sofa.glb
  - assets/models/vase.glb
  - assets/models/treat_jar.glb
  - assets/models/plant_pot.glb
  - assets/models/mug.glb
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector

OUT_DIR = "/workspace/assets/models"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.72, metallic=0.0, emission=None):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = 0.35
    return mat


def add_uv_box_projection(obj, scale=1.0):
    if obj.type != "MESH":
        return
    me = obj.data
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    bm = bmesh.new()
    bm.from_mesh(me)
    uv_layer = bm.loops.layers.uv.verify()
    for face in bm.faces:
        n = face.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in face.loops:
            v = loop.vert.co * scale
            if az >= ax and az >= ay:
                loop[uv_layer].uv = (v.x, v.y)
            elif ax >= ay and ax >= az:
                loop[uv_layer].uv = (v.y, v.z)
            else:
                loop[uv_layer].uv = (v.x, v.z)
    bm.to_mesh(me)
    bm.free()


def create_box(name, size, location, mat, parent=None, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0.0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier="Bevel")
    obj.data.materials.append(mat)
    add_uv_box_projection(obj)
    if parent:
        obj.parent = parent
    return obj


def create_sphere(name, radius, location, scale_xyz, mat, parent=None, segs=12, rings=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale_xyz
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    add_uv_box_projection(obj)
    if parent:
        obj.parent = parent
    return obj


def create_cone(name, r1, r2, depth, location, rot, mat, parent=None, verts=8):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=location, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    add_uv_box_projection(obj)
    if parent:
        obj.parent = parent
    return obj


def create_cyl(name, r, depth, location, rot, mat, parent=None, verts=12):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=location, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    add_uv_box_projection(obj)
    if parent:
        obj.parent = parent
    return obj


def create_empty(name, location, parent=None):
    empty = bpy.data.objects.new(name, None)
    empty.location = location
    bpy.context.collection.objects.link(empty)
    if parent:
        empty.parent = parent
    return empty


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_lights=False,
        export_cameras=False,
        export_yup=True,
    )
    print("Exported", path)


def lerp_color(c1, c2, t):
    t = max(0.0, min(1.0, t))
    return (
        c1[0] + (c2[0] - c1[0]) * t,
        c1[1] + (c2[1] - c1[1]) * t,
        c1[2] + (c2[2] - c1[2]) * t,
    )


def smoothstep(edge0, edge1, x):
    if edge0 == edge1:
        return 0.0
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def make_vcol_mat(name, roughness=0.78, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def paint_vertex_colors(obj, color_fn):
    me = obj.data
    if "Col" in me.color_attributes:
        col_attr = me.color_attributes["Col"]
    else:
        col_attr = me.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="CORNER")
    verts = me.vertices
    for poly in me.polygons:
        for loop_idx in poly.loop_indices:
            v = verts[me.loops[loop_idx].vertex_index].co
            r, g, b = color_fn(v.x, v.y, v.z)
            col_attr.data[loop_idx].color = (r, g, b, 1.0)


def create_subdivided_cyl(name, r, depth, location, rot, mat, parent=None, verts=12, segs_z=8):
    bm = bmesh.new()
    half_d = depth * 0.5
    rings = []
    for i in range(segs_z + 1):
        z = -half_d + depth * (i / segs_z)
        ring = []
        for j in range(verts):
            ang = (j / verts) * math.pi * 2.0
            ring.append(bm.verts.new((math.cos(ang) * r, math.sin(ang) * r, z)))
        rings.append(ring)
    for i in range(segs_z):
        for j in range(verts):
            jn = (j + 1) % verts
            bm.faces.new((rings[i][j], rings[i][jn], rings[i + 1][jn], rings[i + 1][j]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = location
    obj.rotation_euler = rot
    bpy.context.collection.objects.link(obj)
    for p in obj.data.polygons:
        p.use_smooth = True
    obj.data.materials.append(mat)
    add_uv_box_projection(obj)
    if parent:
        obj.parent = parent
    return obj


def build_kitten():
    clear_scene()
    # Blender (x, y, z) with export_yup=True maps: X->X, Z->Y, -Y->Z.
    # So Blender -Y maps to Three.js +Z (forward).

    # Siamese cream-and-chocolate palette (linear RGB for Principled BSDF)
    cream_body_col = (0.93, 0.83, 0.67)      # Warm cream / off-white body fur
    cream_toasted_col = (0.78, 0.64, 0.49)   # Subtle toasted-cream warm shading
    choc_mid_col = (0.26, 0.145, 0.085)      # Warm cocoa transition tone
    choc_dark_col = (0.115, 0.055, 0.030)    # Rich dark chocolate-brown points

    cream_chest = make_mat("CreamChest", (0.96, 0.89, 0.77), roughness=0.78)
    choc_fur = make_mat("ChocolateFur", choc_dark_col, roughness=0.78)
    choc_tail_tip = make_mat("ChocolateTailTip", (0.085, 0.040, 0.022), roughness=0.78)
    ear_pink = make_mat("EarInnerPink", (0.90, 0.50, 0.42), roughness=0.62)
    nose_dark = make_mat("DarkBrownNose", (0.028, 0.012, 0.007), roughness=0.35)
    eye_blue = make_mat(
        "SiameseEyeBlue",
        (0.11, 0.48, 0.90),
        roughness=0.14,
        emission=(0.09, 0.38, 0.76),
    )
    eye_pupil = make_mat("EyePupil", (0.010, 0.013, 0.020), roughness=0.10)
    eye_shine = make_mat("EyeShine", (0.99, 0.99, 0.99), roughness=0.06, emission=(1.0, 1.0, 1.0))
    collar = make_mat("CollarRed", (0.85, 0.23, 0.27), roughness=0.55)
    bell = make_mat("BellGold", (0.98, 0.79, 0.22), roughness=0.28, metallic=0.65)
    vcol_fur = make_vcol_mat("SiameseGradientFur", roughness=0.78)

    root = create_empty("KittenRoot", (0, 0, 0))
    body_pivot = create_empty("BodyPivot", (0, 0, 0.24), parent=root)

    # Plump cozy warm-cream torso with subtle toasted-cream back warmth
    torso = create_sphere("Torso", 0.16, (0, 0.0, 0.0), (0.92, 1.48, 0.88), vcol_fur, parent=body_pivot, segs=18, rings=12)
    for p in torso.data.polygons:
        p.use_smooth = True
    def torso_color(x, y, z):
        # Very subtle warm shading along the upper back/rump, bright warm cream on sides/belly/neck
        back_t = smoothstep(0.02, 0.14, z) * smoothstep(-0.10, 0.18, y) * 0.28
        return lerp_color(cream_body_col, cream_toasted_col, back_t)
    paint_vertex_colors(torso, torso_color)

    chest = create_sphere("Chest", 0.125, (0, -0.15, -0.02), (0.88, 0.85, 0.90), cream_chest, parent=body_pivot, segs=12, rings=8)
    for p in chest.data.polygons:
        p.use_smooth = True

    # Collar + gold bell
    create_cyl("Collar", 0.115, 0.032, (0, -0.17, 0.045), (math.radians(65), 0, 0), collar, parent=body_pivot, verts=12)
    create_sphere("Bell", 0.028, (0, -0.255, -0.015), (1, 1, 1), bell, parent=body_pivot, segs=8, rings=6)

    # Head pivot at neck
    head_pivot = create_empty("HeadPivot", (0, -0.21, 0.11), parent=body_pivot)
    head = create_sphere("Head", 0.155, (0, -0.03, 0.06), (1.08, 0.96, 0.94), vcol_fur, parent=head_pivot, segs=28, rings=20)
    for p in head.data.polygons:
        p.use_smooth = True

    # Smooth airbrushed Siamese face mask on the front of the head (-Y is forward)
    def head_mask_color(x, y, z):
        # Mask centered over nose/muzzle and eyes, tapering softly across cheeks and up onto forehead
        dx = x / 0.110
        dz = (z - 0.008) / 0.108
        dy = max(0.0, (y - (-0.148)) / 0.132)
        dist = math.sqrt(dx * dx + dz * dz + dy * dy)
        # Soft feathering from deep chocolate center -> warm cocoa mid -> warm cream outer head
        m = smoothstep(1.18, 0.40, dist)
        if m < 0.45:
            return lerp_color(cream_body_col, choc_mid_col, m / 0.45)
        return lerp_color(choc_mid_col, choc_dark_col, (m - 0.45) / 0.55)
    paint_vertex_colors(head, head_mask_color)

    # Dark chocolate-brown muzzle puffs blending into face mask
    create_sphere("MuzzleL", 0.052, (-0.042, -0.145, 0.02), (1.0, 0.85, 0.85), choc_fur, parent=head_pivot, segs=10, rings=7)
    create_sphere("MuzzleR", 0.052, (0.042, -0.145, 0.02), (1.0, 0.85, 0.85), choc_fur, parent=head_pivot, segs=10, rings=7)
    # Small dark brown nose
    create_sphere("Nose", 0.022, (0, -0.178, 0.042), (1.1, 0.8, 0.8), nose_dark, parent=head_pivot, segs=8, rings=6)

    # Bright blue Siamese eyes with dark pupils and white catchlights + chocolate outer / pink inner ears
    for side, sx in (("L", -0.067), ("R", 0.067)):
        create_sphere(f"EyeIris{side}", 0.038, (sx, -0.140, 0.077), (0.98, 0.62, 1.12), eye_blue, parent=head_pivot, segs=12, rings=8)
        create_sphere(f"EyePupil{side}", 0.025, (sx * 1.01, -0.154, 0.081), (0.95, 0.52, 1.06), eye_pupil, parent=head_pivot, segs=10, rings=7)
        create_sphere(f"EyeHighlight{side}", 0.011, (sx + 0.010, -0.168, 0.092), (1, 0.7, 1), eye_shine, parent=head_pivot, segs=6, rings=5)
        # Ears: dark chocolate-brown outer ears with soft pink inner ears
        ear_rot = (math.radians(-10), math.radians(-18 if sx < 0 else 18), 0)
        create_cone(f"EarOuter{side}", 0.064, 0.008, 0.130, (sx * 1.45, -0.01, 0.197), ear_rot, choc_fur, parent=head_pivot, verts=8)
        create_cone(f"EarInner{side}", 0.040, 0.004, 0.086, (sx * 1.45, -0.029, 0.192), ear_rot, ear_pink, parent=head_pivot, verts=8)

    # Tail pivot at rear of torso: dark chocolate-brown Siamese tail
    tail_pivot = create_empty("TailPivot", (0, 0.21, 0.04), parent=body_pivot)
    create_cyl("TailBase", 0.032, 0.18, (0, 0.07, 0.05), (math.radians(-50), 0, 0), choc_fur, parent=tail_pivot, verts=10)
    tail_tip = create_empty("TailTipPivot", (0, 0.14, 0.11), parent=tail_pivot)
    create_cyl("TailMid", 0.028, 0.16, (0, 0.04, 0.07), (math.radians(-22), 0, 0), choc_fur, parent=tail_tip, verts=10)
    create_sphere("TailTip", 0.032, (0, 0.06, 0.15), (1, 1, 1), choc_tail_tip, parent=tail_tip, segs=8, rings=6)

    # 4 articulated legs with smooth cream-to-chocolate gradient socks and dark chocolate paws
    leg_specs = [
        ("LegFL", (-0.088, -0.13, -0.04)),
        ("LegFR", (0.088, -0.13, -0.04)),
        ("LegBL", (-0.092, 0.13, -0.03)),
        ("LegBR", (0.092, 0.13, -0.03)),
    ]
    def leg_sock_color(x, y, z):
        # Cylinder local z runs from -0.065 (ankle/paw) to +0.065 (shoulder/hip)
        t = smoothstep(0.048, -0.038, z)
        if t < 0.45:
            return lerp_color(cream_body_col, choc_mid_col, t / 0.45)
        return lerp_color(choc_mid_col, choc_dark_col, (t - 0.45) / 0.55)

    for lname, pos in leg_specs:
        lp = create_empty(lname, pos, parent=body_pivot)
        upper = create_subdivided_cyl(f"{lname}_Upper", 0.038, 0.13, (0, 0, -0.06), (0, 0, 0), vcol_fur, parent=lp, verts=10, segs_z=8)
        paint_vertex_colors(upper, leg_sock_color)
        create_sphere(f"{lname}_Paw", 0.040, (0, -0.012, -0.145), (0.95, 1.18, 0.72), choc_fur, parent=lp, segs=10, rings=7)

    export_glb("kitten.glb")


def build_human(filename, shirt_color, pants_color, hair_color, skin_color, has_apron=False):
    clear_scene()
    shirt = make_mat("Shirt", shirt_color, roughness=0.78)
    pants = make_mat("Pants", pants_color, roughness=0.82)
    hair = make_mat("Hair", hair_color, roughness=0.72)
    skin = make_mat("Skin", skin_color, roughness=0.68)
    shoes = make_mat("Shoes", (0.28, 0.22, 0.19), roughness=0.75)
    eye = make_mat("Eye", (0.12, 0.12, 0.15), roughness=0.3)

    root = create_empty("HumanRoot", (0, 0, 0))
    hip_pivot = create_empty("HipPivot", (0, 0, 0.84), parent=root)

    # Torso
    create_box("Torso", (0.44, 0.24, 0.56), (0, 0, 0.28), shirt, parent=hip_pivot, bevel=0.04)
    if has_apron:
        apron = make_mat("Apron", (0.97, 0.94, 0.87), roughness=0.8)
        create_box("ApronFront", (0.36, 0.04, 0.52), (0, -0.125, 0.14), apron, parent=hip_pivot, bevel=0.015)

    # Head pivot
    head_pivot = create_empty("HeadPivot", (0, 0, 0.58), parent=hip_pivot)
    create_sphere("Head", 0.175, (0, 0, 0.16), (0.95, 0.92, 1.04), skin, parent=head_pivot, segs=12, rings=8)
    create_sphere("HairCap", 0.185, (0, 0.025, 0.20), (1.0, 1.0, 0.95), hair, parent=head_pivot, segs=12, rings=8)
    if has_apron:
        create_sphere("HairBun", 0.095, (0, 0.17, 0.25), (1, 1, 1), hair, parent=head_pivot, segs=8, rings=6)
    for sx in (-0.06, 0.06):
        create_sphere(f"Eye_{sx}", 0.022, (sx, -0.15, 0.165), (1, 0.6, 1), eye, parent=head_pivot, segs=6, rings=5)

    # Arms
    for side, sx in (("ArmL", -0.29), ("ArmR", 0.29)):
        ap = create_empty(side, (sx, 0, 0.50), parent=hip_pivot)
        create_cyl(f"{side}_Sleeve", 0.068, 0.36, (0, 0, -0.18), (0, 0, 0), shirt, parent=ap, verts=8)
        create_sphere(f"{side}_Hand", 0.058, (0, 0, -0.39), (1, 1, 1), skin, parent=ap, segs=8, rings=6)

    # Legs
    for side, sx in (("LegL", -0.12), ("LegR", 0.12)):
        lp = create_empty(side, (sx, 0, 0.0), parent=hip_pivot)
        create_cyl(f"{side}_Pant", 0.088, 0.72, (0, 0, -0.38), (0, 0, 0), pants, parent=lp, verts=8)
        create_box(f"{side}_Shoe", (0.14, 0.24, 0.10), (0, -0.04, -0.78), shoes, parent=lp, bevel=0.02)

    export_glb(filename)


def build_sofa():
    clear_scene()
    fabric = make_mat("SofaFabric", (0.28, 0.56, 0.54), roughness=0.86)
    cushion = make_mat("SofaCushion", (0.35, 0.64, 0.61), roughness=0.88)
    pillow_orange = make_mat("ThrowPillowO", (0.92, 0.53, 0.29), roughness=0.84)
    pillow_mustard = make_mat("ThrowPillowM", (0.94, 0.76, 0.29), roughness=0.84)
    wood = make_mat("SofaWood", (0.48, 0.30, 0.18), roughness=0.65)

    root = create_empty("SofaRoot", (0, 0, 0))
    # Wooden legs (leaving clearance underneath for kitten to sneak/hide? Or 0.22 clearance!)
    for lx in (-1.35, 1.35):
        for ly in (-0.42, 0.42):
            create_cyl(f"Leg_{lx}_{ly}", 0.05, 0.22, (lx, ly, 0.11), (0, 0, 0), wood, parent=root, verts=8)

    # Base frame
    create_box("Base", (3.0, 1.05, 0.24), (0, 0, 0.32), fabric, parent=root, bevel=0.03)
    # 3 plush seat cushions
    for i, cx in enumerate((-0.92, 0.0, 0.92)):
        create_box(f"SeatCushion_{i}", (0.88, 0.94, 0.20), (cx, -0.04, 0.52), cushion, parent=root, bevel=0.04)
    # Backrest
    create_box("Backrest", (3.0, 0.26, 0.72), (0, 0.42, 0.80), fabric, parent=root, bevel=0.04)
    # Armrests
    create_box("ArmL", (0.28, 1.04, 0.56), (-1.42, 0.0, 0.64), fabric, parent=root, bevel=0.04)
    create_box("ArmR", (0.28, 1.04, 0.56), (1.42, 0.0, 0.64), fabric, parent=root, bevel=0.04)
    # Throw pillows
    p1 = create_box("PillowL", (0.38, 0.16, 0.36), (-1.08, 0.16, 0.76), pillow_orange, parent=root, bevel=0.04)
    p1.rotation_euler = (math.radians(-18), 0, math.radians(18))
    p2 = create_box("PillowR", (0.38, 0.16, 0.36), (1.06, 0.16, 0.76), pillow_mustard, parent=root, bevel=0.04)
    p2.rotation_euler = (math.radians(-18), 0, math.radians(-16))

    export_glb("sofa.glb")


def build_vase():
    clear_scene()
    ceramic = make_mat("VaseCeramic", (0.26, 0.62, 0.74), roughness=0.25)
    band = make_mat("VaseBand", (0.96, 0.86, 0.65), roughness=0.35)
    root = create_empty("VaseRoot", (0, 0, 0))
    create_cyl("Base", 0.09, 0.06, (0, 0, 0.03), (0, 0, 0), ceramic, parent=root, verts=12)
    create_sphere("Belly", 0.135, (0, 0, 0.17), (1.0, 1.0, 1.18), ceramic, parent=root, segs=12, rings=8)
    create_cyl("Band", 0.137, 0.045, (0, 0, 0.18), (0, 0, 0), band, parent=root, verts=12)
    create_cyl("Neck", 0.062, 0.14, (0, 0, 0.33), (0, 0, 0), ceramic, parent=root, verts=12)
    create_cyl("Lip", 0.082, 0.032, (0, 0, 0.40), (0, 0, 0), band, parent=root, verts=12)
    export_glb("vase.glb")


def build_treat_jar():
    clear_scene()
    glass = make_mat("JarBody", (0.76, 0.92, 0.95), roughness=0.18)
    treats = make_mat("FishTreats", (0.95, 0.62, 0.24), roughness=0.72)
    lid = make_mat("LidWood", (0.86, 0.35, 0.27), roughness=0.45)
    root = create_empty("JarRoot", (0, 0, 0))
    create_cyl("Glass", 0.125, 0.28, (0, 0, 0.14), (0, 0, 0), glass, parent=root, verts=12)
    create_cyl("InsideTreats", 0.102, 0.19, (0, 0, 0.105), (0, 0, 0), treats, parent=root, verts=10)
    create_cyl("Lid", 0.132, 0.055, (0, 0, 0.295), (0, 0, 0), lid, parent=root, verts=12)
    create_sphere("Knob", 0.035, (0, 0, 0.34), (1, 1, 0.8), lid, parent=root, segs=8, rings=6)
    export_glb("treat_jar.glb")


def build_plant_pot():
    clear_scene()
    terracotta = make_mat("Terracotta", (0.82, 0.42, 0.26), roughness=0.76)
    soil = make_mat("Soil", (0.28, 0.20, 0.14), roughness=0.92)
    leaf1 = make_mat("Leaf1", (0.24, 0.64, 0.30), roughness=0.62)
    leaf2 = make_mat("Leaf2", (0.34, 0.74, 0.36), roughness=0.62)
    root = create_empty("PlantRoot", (0, 0, 0))
    create_cone("Pot", 0.11, 0.15, 0.24, (0, 0, 0.12), (0, 0, 0), terracotta, parent=root, verts=10)
    create_cyl("PotRim", 0.16, 0.04, (0, 0, 0.23), (0, 0, 0), terracotta, parent=root, verts=10)
    create_cyl("Soil", 0.14, 0.03, (0, 0, 0.215), (0, 0, 0), soil, parent=root, verts=10)
    for i in range(6):
        ang = i * (math.pi * 2 / 6)
        lx = math.cos(ang) * 0.09
        ly = math.sin(ang) * 0.09
        lmat = leaf1 if i % 2 == 0 else leaf2
        leaf = create_sphere(f"Leaf_{i}", 0.08, (lx, ly, 0.34), (0.65, 1.35, 0.35), lmat, parent=root, segs=8, rings=5)
        leaf.rotation_euler = (math.radians(32), 0, ang + math.pi / 2)
    create_sphere("CenterLeaf", 0.075, (0, 0, 0.40), (0.7, 0.7, 1.25), leaf2, parent=root, segs=8, rings=5)
    export_glb("plant_pot.glb")


def build_mug():
    clear_scene()
    mug_mat = make_mat("MugCeramic", (0.97, 0.80, 0.26), roughness=0.28)
    coffee = make_mat("Coffee", (0.26, 0.15, 0.09), roughness=0.2)
    root = create_empty("MugRoot", (0, 0, 0))
    create_cyl("Cup", 0.075, 0.15, (0, 0, 0.075), (0, 0, 0), mug_mat, parent=root, verts=12)
    create_cyl("Liquid", 0.065, 0.02, (0, 0, 0.138), (0, 0, 0), coffee, parent=root, verts=10)
    create_box("Handle", (0.045, 0.022, 0.09), (0.085, 0, 0.078), mug_mat, parent=root, bevel=0.008)
    export_glb("mug.glb")


def build_cookie_jar():
    clear_scene()
    ceramic = make_mat("CookieJarCeramic", (0.96, 0.90, 0.78), roughness=0.26)
    stripe = make_mat("CookieJarStripe", (0.84, 0.34, 0.26), roughness=0.32)
    lid_mat = make_mat("CookieJarLid", (0.68, 0.36, 0.22), roughness=0.42)
    cookie_dough = make_mat("CookieDough", (0.78, 0.50, 0.24), roughness=0.72)
    choc_chip = make_mat("ChocChip", (0.18, 0.09, 0.05), roughness=0.45)

    root = create_empty("CookieJarRoot", (0, 0, 0))
    # Plump ceramic cookie jar body
    create_cyl("Base", 0.11, 0.04, (0, 0, 0.02), (0, 0, 0), ceramic, parent=root, verts=14)
    belly = create_sphere("Belly", 0.155, (0, 0, 0.165), (1.0, 1.0, 1.05), ceramic, parent=root, segs=16, rings=10)
    for p in belly.data.polygons:
        p.use_smooth = True
    # Decorative warm-red ceramic band around middle
    create_cyl("Band", 0.157, 0.042, (0, 0, 0.165), (0, 0, 0), stripe, parent=root, verts=16)
    # Collar rim & snugly fitted terracotta lid
    create_cyl("Rim", 0.125, 0.04, (0, 0, 0.305), (0, 0, 0), ceramic, parent=root, verts=14)
    create_cyl("LidBase", 0.138, 0.036, (0, 0, 0.335), (0, 0, 0), lid_mat, parent=root, verts=14)
    create_sphere("LidDome", 0.12, (0, 0, 0.352), (1.0, 1.0, 0.35), lid_mat, parent=root, segs=14, rings=6)
    # Cute chocolate-chip cookie knob on top of lid
    create_cyl("CookieKnob", 0.048, 0.022, (0, 0, 0.402), (0, 0, 0), cookie_dough, parent=root, verts=12)
    for cx, cy in ((-0.018, 0.012), (0.018, 0.015), (0.0, -0.020), (0.022, -0.010)):
        create_sphere(f"KnobChip_{cx:.2f}_{cy:.2f}", 0.008, (cx, cy, 0.413), (1, 1, 0.6), choc_chip, parent=root, segs=6, rings=5)
    # Front cookie emblem medallion (-Y is front)
    create_cyl("EmblemCookie", 0.052, 0.018, (0, -0.152, 0.165), (math.radians(90), 0, 0), cookie_dough, parent=root, verts=12)
    for cx, cz in ((-0.020, 0.015), (0.018, 0.018), (-0.012, -0.018), (0.020, -0.012), (0.0, 0.002)):
        create_sphere(f"EmblemChip_{cx:.2f}_{cz:.2f}", 0.008, (cx, -0.162, 0.165 + cz), (1, 0.6, 1), choc_chip, parent=root, segs=6, rings=5)

    export_glb("cookie_jar.glb")


def build_teapot():
    clear_scene()
    sage = make_mat("TeapotSage", (0.42, 0.68, 0.56), roughness=0.22)
    cream = make_mat("TeapotTrim", (0.97, 0.93, 0.84), roughness=0.28)
    gold = make_mat("TeapotGold", (0.92, 0.72, 0.24), roughness=0.25, metallic=0.55)

    root = create_empty("TeapotRoot", (0, 0, 0))
    # Foot & plump rounded teapot body
    create_cyl("Foot", 0.088, 0.028, (0, 0, 0.014), (0, 0, 0), cream, parent=root, verts=14)
    body = create_sphere("Body", 0.138, (0, 0, 0.13), (1.06, 1.0, 0.84), sage, parent=root, segs=16, rings=10)
    for p in body.data.polygons:
        p.use_smooth = True
    # Cream decorative stripe & lid
    create_cyl("Stripe", 0.144, 0.026, (0, 0, 0.13), (0, 0, 0), cream, parent=root, verts=16)
    create_cyl("LidRim", 0.082, 0.022, (0, 0, 0.238), (0, 0, 0), cream, parent=root, verts=14)
    create_sphere("LidDome", 0.075, (0, 0, 0.252), (1.0, 1.0, 0.48), sage, parent=root, segs=12, rings=6)
    create_sphere("LidFinial", 0.024, (0, 0, 0.295), (1, 1, 1), gold, parent=root, segs=8, rings=6)
    # Angled pouring spout on +X side
    create_cone("SpoutBase", 0.036, 0.022, 0.125, (0.145, 0, 0.145), (0, math.radians(52), 0), sage, parent=root, verts=10)
    create_cyl("SpoutTip", 0.022, 0.032, (0.20, 0, 0.195), (0, math.radians(28), 0), cream, parent=root, verts=10)
    # Curved C-handle on -X side
    create_box("HandleTop", (0.085, 0.024, 0.024), (-0.145, 0, 0.195), cream, parent=root, bevel=0.006)
    create_box("HandleSide", (0.024, 0.024, 0.115), (-0.185, 0, 0.138), cream, parent=root, bevel=0.006)
    create_box("HandleBot", (0.085, 0.024, 0.024), (-0.145, 0, 0.082), cream, parent=root, bevel=0.006)

    export_glb("teapot.glb")


def build_cookie_plate():
    clear_scene()
    porcelain = make_mat("PlatePorcelain", (0.97, 0.95, 0.90), roughness=0.22)
    rim_blue = make_mat("PlateRimBlue", (0.28, 0.50, 0.74), roughness=0.26)
    cookie_dough = make_mat("PlateCookie", (0.80, 0.52, 0.24), roughness=0.74)
    choc_chip = make_mat("PlateChocChip", (0.18, 0.09, 0.05), roughness=0.45)

    root = create_empty("CookiePlateRoot", (0, 0, 0))
    # Porcelain dessert plate with cobalt rim
    create_cone("PlateBase", 0.12, 0.185, 0.028, (0, 0, 0.014), (0, 0, 0), porcelain, parent=root, verts=18)
    create_cyl("PlateRim", 0.188, 0.012, (0, 0, 0.028), (0, 0, 0), rim_blue, parent=root, verts=18)
    create_cyl("PlateInner", 0.162, 0.008, (0, 0, 0.030), (0, 0, 0), porcelain, parent=root, verts=16)

    # 3 golden chocolate-chip cookies stacked playfully on the plate
    cookie_specs = [
        ((-0.055, -0.025, 0.044), (0, 0, 0)),
        ((0.052, 0.020, 0.044), (0, 0, 0.4)),
        ((0.0, -0.005, 0.066), (math.radians(8), math.radians(-6), 0.2)),
    ]
    for idx, (loc, rot) in enumerate(cookie_specs):
        create_cyl(f"Cookie_{idx}", 0.056, 0.020, loc, rot, cookie_dough, parent=root, verts=12)
        for j, (dx, dy) in enumerate(((-0.022, 0.014), (0.020, 0.016), (-0.010, -0.022), (0.024, -0.012))):
            create_sphere(
                f"Chip_{idx}_{j}",
                0.009,
                (loc[0] + dx, loc[1] + dy, loc[2] + 0.011),
                (1, 1, 0.6),
                choc_chip,
                parent=root,
                segs=6,
                rings=4,
            )

    export_glb("cookie_plate.glb")


def build_cat_figurine():
    clear_scene()
    porcelain = make_mat("FigurinePorcelain", (0.98, 0.95, 0.88), roughness=0.16)
    gold = make_mat("FigurineGold", (0.95, 0.75, 0.22), roughness=0.22, metallic=0.6)
    ribbon = make_mat("FigurineRibbon", (0.86, 0.22, 0.24), roughness=0.35)
    eye = make_mat("FigurineEye", (0.10, 0.08, 0.08), roughness=0.15)
    ear_pink = make_mat("FigurineEar", (0.94, 0.56, 0.50), roughness=0.35)

    root = create_empty("CatFigurineRoot", (0, 0, 0))
    # Pedestal cushion base
    create_cyl("Pedestal", 0.095, 0.028, (0, 0, 0.014), (0, 0, 0), ribbon, parent=root, verts=14)
    # Sitting chubby lucky-cat body
    body = create_sphere("Body", 0.088, (0, 0, 0.108), (0.96, 0.90, 1.15), porcelain, parent=root, segs=14, rings=10)
    for p in body.data.polygons:
        p.use_smooth = True
    # Collar ribbon + gold coin charm
    create_cyl("Collar", 0.068, 0.020, (0, 0, 0.178), (0, 0, 0), ribbon, parent=root, verts=12)
    create_cyl("CoinCharm", 0.026, 0.010, (0, -0.074, 0.156), (math.radians(82), 0, 0), gold, parent=root, verts=10)
    # Round head + ears
    head = create_sphere("Head", 0.078, (0, -0.005, 0.242), (1.05, 0.95, 0.92), porcelain, parent=root, segs=14, rings=10)
    for p in head.data.polygons:
        p.use_smooth = True
    for side, sx in (("L", -0.048), ("R", 0.048)):
        rot = (0, math.radians(-16 if sx < 0 else 16), 0)
        create_cone(f"EarOuter_{side}", 0.030, 0.004, 0.062, (sx, 0, 0.315), rot, gold, parent=root, verts=8)
        create_cone(f"EarInner_{side}", 0.018, 0.002, 0.040, (sx, -0.012, 0.312), rot, ear_pink, parent=root, verts=8)
        create_sphere(f"Eye_{side}", 0.012, (sx * 0.62, -0.072, 0.248), (1, 0.6, 1), eye, parent=root, segs=8, rings=6)
    create_sphere("Nose", 0.009, (0, -0.079, 0.232), (1.1, 0.7, 0.8), ear_pink, parent=root, segs=6, rings=5)
    # Raised lucky beckoning paw (right) & resting paw (left)
    create_sphere("PawRaised", 0.028, (0.068, -0.045, 0.215), (0.85, 0.85, 1.35), porcelain, parent=root, segs=8, rings=6)
    create_sphere("PawRest", 0.026, (-0.055, -0.062, 0.095), (0.9, 1.1, 0.8), porcelain, parent=root, segs=8, rings=6)

    export_glb("cat_figurine.glb")


if __name__ == "__main__":
    import sys

    only_new = "--only-new" in sys.argv
    if not only_new:
        build_kitten()
        build_human("human_maya.glb", (0.86, 0.42, 0.36), (0.26, 0.32, 0.46), (0.24, 0.16, 0.12), (0.94, 0.76, 0.64), has_apron=False)
        build_human("human_leo.glb", (0.34, 0.62, 0.52), (0.34, 0.28, 0.24), (0.18, 0.14, 0.12), (0.82, 0.62, 0.49), has_apron=True)
        build_sofa()
        build_vase()
        build_treat_jar()
        build_plant_pot()
        build_mug()
    build_cookie_jar()
    build_teapot()
    build_cookie_plate()
    build_cat_figurine()
    print("All GLB models built successfully!")
