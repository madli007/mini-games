class_name GolfMill
extends Node3D

## Mlin v prizoru: stavba in vrteča se krila (modela iz Blenderja). Kot kril da CourseGeom iz časa luknje,
## zato se slika ujema s trki v BallSim.

var geom: CourseGeom
var data: CourseGeom.Mill
var _blades: Node3D
var _mats: Array[ShaderMaterial] = []
var _vis := 1.0


func setup(g: CourseGeom, m: CourseGeom.Mill) -> void:
	geom = g
	data = m
	position = m.pos
	rotation.y = m.yaw
	var body := Props.instance("mlin")
	add_child(body)
	_blades = Props.instance("mlin_krila")
	_blades.position = Vector3(0, CourseGeom.MILL_HUB_Y, CourseGeom.MILL_HUB_Z)
	add_child(_blades)
	for mi: MeshInstance3D in [body, _blades]:
		for i in mi.mesh.get_surface_count():
			var mat := Props.own_material(mi.get_surface_override_material(i))
			mi.set_surface_override_material(i, mat)
			_mats.append(mat)


func _process(delta: float) -> void:
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var d := to_local(cam.global_position)
	var near := absf(d.x) < 3.6 and absf(d.z) < 3.4
	_vis = move_toward(_vis, 0.0 if near else 1.0, delta * 4.0)
	for m in _mats:
		m.set_shader_parameter("vidnost", _vis)


func set_time(t: float) -> void:
	_blades.rotation.z = geom.mill_angle(data, t)
