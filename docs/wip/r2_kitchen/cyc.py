import bpy,time
print(bpy.app.version, [d for d in bpy.context.preferences.addons.keys()])
bpy.context.scene.render.engine='CYCLES'; print(bpy.context.scene.render.engine)
