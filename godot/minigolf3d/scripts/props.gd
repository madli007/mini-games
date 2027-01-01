class_name Props
extends RefCounted

## Modeli iz Blenderja (models/*.glb, tools/blender_modeli.py) s skupnim senčilnikom: barva je v ogliščih, zato
## vsi predmeti potrebujejo le dve gradivi (trdno, listje) na odtenek.

static var _meshes: Dictionary = {}
static var _mats: Dictionary = {}
static var _own: Array = []


static func mesh(name: String) -> Mesh:
	if not _meshes.has(name):
		var packed := load("res://models/%s.glb" % name) as PackedScene
		if packed == null:
			push_error("Ni modela %s" % name)
			return null
		var root := packed.instantiate()
		_meshes[name] = _find(root)
		root.free()
	return _meshes[name]


static func _find(n: Node) -> Mesh:
	if n is MeshInstance3D:
		return (n as MeshInstance3D).mesh
	for c in n.get_children():
		var m := _find(c)
		if m != null:
			return m
	return null


static func material(leaves: bool, tint: Color, sway: float = 0.09) -> ShaderMaterial:
	var key := "%s%s%s" % [leaves, tint.to_html(), sway]
	if not _mats.has(key):
		var m := ShaderMaterial.new()
		m.shader = load("res://shaders/predmet.gdshader")
		m.set_shader_parameter("odtenek", tint)
		m.set_shader_parameter("zibanje", sway)
		m.set_shader_parameter("presevanje", 0.16 if leaves else 0.0)
		_mats[key] = m
	return _mats[key]


## Kopija gradiva za en predmet (npr. mlin, ki zbledi sam zase); položaj krogle dobi kot skupna gradiva.
static func own_material(m: Material) -> ShaderMaterial:
	var c := m.duplicate() as ShaderMaterial
	_own.append(weakref(c))
	return c


static func _is_leaves(m: Mesh, i: int) -> bool:
	var sm := m.surface_get_material(i)
	return sm != null and sm.resource_name.contains("listje")


static func instance(name: String, tint := Color.WHITE, sway := 0.09) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var m := mesh(name)
	mi.mesh = m
	for i in m.get_surface_count():
		var l := _is_leaves(m, i)
		mi.set_surface_override_material(i, material(l, tint if l else Color.WHITE, sway))
	return mi


## Veliko enakih predmetov v enem izrisu. `xf`: položaji, `cols`: odtenki posameznih primerkov.
static func many(name: String, xf: Array[Transform3D], cols: PackedColorArray, parent: Node3D, sway := 0.09, shadow := true) -> Array[MultiMeshInstance3D]:
	var out: Array[MultiMeshInstance3D] = []
	var m := mesh(name)
	if m == null or xf.is_empty():
		return out
	for i in m.get_surface_count():
		var leaves := _is_leaves(m, i)
		var part := m
		if m.get_surface_count() > 1:
			var am := ArrayMesh.new()
			am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, m.surface_get_arrays(i))
			part = am
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true
		mm.mesh = part
		mm.instance_count = xf.size()
		for k in xf.size():
			mm.set_instance_transform(k, xf[k])
			mm.set_instance_color(k, cols[k] if leaves else Color.WHITE)
		var mi := MultiMeshInstance3D.new()
		mi.multimesh = mm
		mi.material_override = material(leaves, Color.WHITE, sway)
		if not shadow:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		parent.add_child(mi)
		out.append(mi)
	return out


## Položaj krogle za izrez predmetov med njo in kamero.
static func set_ball(p: Vector3) -> void:
	for m: ShaderMaterial in _mats.values():
		m.set_shader_parameter("krogla_poz", p)
	for w: WeakRef in _own:
		var m := w.get_ref() as ShaderMaterial
		if m != null:
			m.set_shader_parameter("krogla_poz", p)


static func drop_own() -> void:
	_own = _own.filter(func(w: WeakRef) -> bool: return w.get_ref() != null)
