# Renders the back and front layers from an open .blend. Never saves the .blend.
# Usage: blender -b file.blend --python render_layers.py -- <outdir> <samples> <percent>
import bpy, sys, os, time
out, samples, percent = sys.argv[sys.argv.index('--')+1:][:3]
s = bpy.context.scene
s.cycles.samples = int(samples)
s.render.resolution_percentage = int(percent)
s.render.image_settings.file_format = 'PNG'
s.render.image_settings.color_mode = 'RGBA'
prefs = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = t
        prefs.get_devices()
        if any(d.type == t for d in prefs.devices):
            for d in prefs.devices: d.use = d.type == t
            break
    except Exception as e: print('device', t, e)
s.cycles.device = 'GPU'
print('###DEVICE', prefs.compute_device_type, [d.name for d in prefs.devices if d.use])
def render(name):
    t = time.time()
    s.render.filepath = os.path.join(out, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('###RENDERED', name, round(time.time() - t), 's')
# Painted backdrop behind the arch: self-lit and camera-only, so it doesn't light the set
W, H = 23.7, 23.7 * 900 / 1600
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 23, -0.15 + H / 2), rotation=(1.5708, 0, 0))
backdrop = bpy.context.object
backdrop.scale = (W, H, 1)
bmat = bpy.data.materials.new('backdrop')
bmat.use_nodes = True
bn = bmat.node_tree
bn.nodes.clear()
tex = bn.nodes.new('ShaderNodeTexImage')
tex.image = bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'artwork', '3891.png'))
em = bn.nodes.new('ShaderNodeEmission')
# Darker and warmer, as if the backdrop were lit by the stage
tint = bn.nodes.new('ShaderNodeVectorMath')
tint.operation = 'MULTIPLY'
tint.inputs[1].default_value = (0.8, 0.42, 0.28)
bn.links.new(tex.outputs[0], tint.inputs[0])
bn.links.new(tint.outputs[0], em.inputs[0])
bn.links.new(em.outputs[0], bn.nodes.new('ShaderNodeOutputMaterial').inputs[0])
backdrop.data.materials.append(bmat)
for v in ('visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_volume_scatter', 'visible_shadow'):
    setattr(backdrop, v, False)
# Black surroundings, as in the reference render
s.world.node_tree.nodes['Background'].inputs[1].default_value = 0
s.render.film_transparent = False
render('back')
# Holdout at the puppets' line: only camera rays see it, so the lighting is unchanged
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 9.365, 20), rotation=(1.5708, 0, 0))
plane = bpy.context.object
plane.scale = (400, 400, 1)
mat = bpy.data.materials.new('puppet_line_holdout')
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
nt.links.new(nt.nodes.new('ShaderNodeHoldout').outputs[0], nt.nodes.new('ShaderNodeOutputMaterial').inputs[0])
plane.data.materials.append(mat)
for v in ('visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_volume_scatter', 'visible_shadow'):
    setattr(plane, v, False)
s.render.film_transparent = True
render('front')
