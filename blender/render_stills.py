"""Stills for the workshop and first-guitar sections. Run after build_guitar.py."""
import bpy, math, os
from mathutils import Vector
sc = bpy.data.scenes["Fretwell"]; bpy.context.window.scene = sc
try: sc.render.engine = 'CYCLES'
except TypeError as e: print(e)
sc.cycles.samples = 80; sc.cycles.use_denoising = True
try: sc.cycles.device = 'GPU'
except Exception as e: print(e)
def area(n, loc, e, s):
    l = bpy.data.lights.new(n, 'AREA'); l.energy = e; l.size = s; o = bpy.data.objects.new(n, l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, -1))-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
area("Key", (-7, -9, 6), 1150, 3); area("Fill", (9, -7, 0), 260, 6); area("Rim", (5, 8, 5), 500, 4)
me = bpy.data.meshes.new("wallplane"); me.from_pydata([(-40, 2.2, -40), (40, 2.2, -40), (40, 2.2, 40), (-40, 2.2, 40)], [], [[0, 1, 2, 3]])
wp = bpy.data.objects.new("wallplane", me); sc.collection.objects.link(wp)
m = bpy.data.materials.new("FW_wall"); m.use_nodes = True
b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value = (.80, .50, .19, 1); b.inputs["Roughness"].default_value = .9
me.materials.append(m)
sc.view_settings.view_transform = 'Standard'
cam = bpy.data.cameras.new("C"); co = bpy.data.objects.new("C", cam); sc.collection.objects.link(co); sc.camera = co
def shot(name, loc, tgt, lens, f, roll):
    co.location = loc; co.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); co.rotation_euler.rotate_axis('Z', roll)
    cam.lens = lens; cam.dof.use_dof = True; cam.dof.focus_distance = (Vector(tgt)-Vector(loc)).length; cam.dof.aperture_fstop = f
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1260, 1440, 100
    sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = os.path.join(ROOT, "blender", "renders", name+".png")
    bpy.ops.render.render(write_still=True, scene=sc.name)
shot("bridge", (-2.6, -4.2, -5.2), (.12, -.05, -2.75), 60, .42, .25)
shot("headstock", (2.4, -5.0, 3.1), (0, .1, 4.2), 72, .42, -.2)
