# glbtex.py : glb 안의 바탕색 텍스처를 PNG로 꺼낸다.  blender -b -P glbtex.py -- in.glb out.png
import bpy, sys
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
im = max(bpy.data.images, key=lambda i: i.size[0] * i.size[1])
im.filepath_raw = a[1]; im.file_format = 'PNG'; im.save()
print('TEXOUT', im.size[0], im.size[1])
