# Blender + MPFB ile uygulamanın insan modelini üretir.
# Çalıştırma: /Applications/Blender.app/Contents/MacOS/Blender -b --python tools/insan_uret.py
import bpy, bmesh, os, json
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
macro = TargetService.get_default_macro_info_dict()
macro.update(gender=1.0, age=0.5, muscle=0.96, weight=0.44, proportions=0.75, height=0.55)
macro['race'] = {'asian': 0.0, 'caucasian': 1.0, 'african': 0.0}
h = HumanService.create_human(mask_helpers=True, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=True, scale=0.1, macro_detail_dict=macro)
bpy.context.view_layer.objects.active = h; h.select_set(True)
if h.data.shape_keys: bpy.ops.object.shape_key_remove(all=True, apply_mix=True)  # iskeletten önce: kemikler son biçime otursun
HumanService.add_builtin_rig(h, 'game_engine')
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]

# Göz, kaş ve saç (MakeHuman CC0 varlık paketi; yol MH_ASSETS ile verilir).
ASSETS = os.environ.get('MH_ASSETS', '')
extra = []
for kind, rel, name in (('Eyes', 'eyes/low-poly/low-poly.mhclo', 'goz'), ('Eyebrows', 'eyebrows/eyebrow001/eyebrow001.mhclo', 'kas'), ('Hair', 'hair/%s/%s.mhclo' % ((os.environ.get('MH_HAIR', 'short02'),) * 2), 'sac')):
    f = os.path.join(ASSETS, rel)
    if not os.path.exists(f): print('YOK', f); continue
    o = HumanService.add_mhclo_asset(f, h, asset_type=kind, subdiv_levels=0, material_type='MAKESKIN', set_up_rigging=True, interpolate_weights=True, import_subrig=False, import_weights=True)
    for m in list(o.modifiers):
        if m.type in ('SUBSURF', 'MASK'): o.modifiers.remove(m)
    o.data.materials.clear(); o.data.materials.append(bpy.data.materials.new(name)); o.name = name
    for pl in o.data.polygons: pl.use_smooth = True
    extra.append(o)

# Şekil anahtarlarını sabitle, yardımcı geometriyi sil.
bpy.context.view_layer.objects.active = h
for m in list(h.modifiers):
    if m.type == 'MASK': h.modifiers.remove(m)
if h.data.shape_keys: bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
drop = {h.vertex_groups[n].index for n in ('HelperGeometry', 'JointCubes') if n in h.vertex_groups}
bm = bmesh.new(); bm.from_mesh(h.data); dl = bm.verts.layers.deform.active
bmesh.ops.delete(bm, geom=[v for v in bm.verts if any(g in drop for g in v[dl].keys())], context='VERTS')
bm.to_mesh(h.data); bm.free()
for g in [g for g in h.vertex_groups if g.name.startswith(('joint-', 'helper-'))]: h.vertex_groups.remove(g)
for n in ('HelperGeometry', 'JointCubes', 'Left', 'Mid', 'Right', 'body', 'nippleTip', 'nipple', 'lips', 'fingernails', 'toenails', 'ears', 'scalp', 'genitals'):
    if n in h.vertex_groups: h.vertex_groups.remove(h.vertex_groups[n])

# Dönüşümleri uygula: örgü ve iskelet aynı uzayda, ayaklar yerde olsun.
import mathutils
bpy.context.view_layer.update()
print('LOC', tuple(h.location), tuple(arm.location), tuple(h.scale), tuple(arm.scale))
print('MW', [round(x, 3) for x in h.matrix_world.translation], [round(x, 3) for x in arm.matrix_world.translation], h.parent and h.parent.name)
mw = h.matrix_world.copy(); h.parent = None; h.data.transform(mw); h.matrix_world = mathutils.Matrix.Identity(4)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.context.view_layer.update()
for m in h.modifiers:
    if m.type == 'ARMATURE': m.object = arm
if not any(m.type == 'ARMATURE' for m in h.modifiers): h.modifiers.new('Armature', 'ARMATURE').object = arm
h.parent = arm

# Şort bölgesi: köşe rengiyle koyu boyanır.
bones = {b.name: arm.matrix_world @ b.head_local for b in arm.data.bones}
zs = [(h.matrix_world @ v.co).z for v in h.data.vertices]
crotch = bones['thigh_l'].z; top = bones['spine_01'].z + 0.2 * (bones['spine_02'].z - bones['spine_01'].z); low = crotch - 0.22 * (crotch - bones['calf_l'].z)
col = h.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
for i, v in enumerate(h.data.vertices):
    w = h.matrix_world @ v.co
    short = low < w.z < top and abs(w.x) < 0.32 * (max(zs) - min(zs))
    col.data[i].color = (0.13, 0.15, 0.2, 1) if short else (1, 1, 1, 1)
for p in h.data.polygons: p.use_smooth = True
h.data.materials.clear()
mat = bpy.data.materials.new('govde'); mat.use_nodes = True
bsdf = mat.node_tree.nodes['Principled BSDF']; bsdf.inputs['Roughness'].default_value = 0.62
h.data.materials.append(mat)

print('VERTS', len(h.data.vertices), 'ZMIN', min(zs), 'ZMAX', max(zs))
bpy.ops.object.select_all(action='DESELECT'); h.select_set(True); arm.select_set(True)
for o in extra: o.select_set(True)
h.name = 'govde'
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'insan.glb'), export_format='GLB', use_selection=True, export_yup=True, export_skins=True, export_animations=False,
    export_apply=False, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_normals=True, export_texcoords=True, export_materials='EXPORT', export_draco_mesh_compression_enable=False)
print('OK', os.path.getsize(os.path.join(OUT, 'insan.glb')))
