class_name AimGuide
extends Node3D

## Puščica moči ob krogli in kratka črta smeri do prvega odboja (pomoč pri merjenju, izklop v nastavitvah).

var assist: bool = true
var _arrow: MeshInstance3D
var _line: MeshInstance3D
var _imm: ImmediateMesh
var _arrow_mat: StandardMaterial3D


func _ready() -> void:
	_arrow = MeshInstance3D.new()
	var pm := PrismMesh.new()
	pm.size = Vector3(0.36, 1.0, 0.06)
	_arrow.mesh = pm
	_arrow_mat = StandardMaterial3D.new()
	_arrow_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_arrow_mat.albedo_color = Color(1, 1, 1, 0.9)
	_arrow_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_arrow.material_override = _arrow_mat
	_arrow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_arrow)
	_imm = ImmediateMesh.new()
	_line = MeshInstance3D.new()
	_line.mesh = _imm
	var lm := StandardMaterial3D.new()
	lm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	lm.vertex_color_use_as_albedo = true
	lm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_line.material_override = lm
	_line.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_line)
	hide_guide()


func hide_guide() -> void:
	_arrow.visible = false
	_imm.clear_surfaces()


## Pokaže puščico (dolžina ~ moč) in črto do prvega odboja (sferni žarek).
func show_guide(ball: GolfBall, angle_deg: float, power: float) -> void:
	var a := deg_to_rad(angle_deg)
	var dir := Vector3(sin(a), 0, -cos(a))
	var p := ball.global_position
	var r := ball.tuning.ball_radius
	var len := 0.4 + power * 2.2
	_arrow.visible = true
	_arrow_mat.albedo_color = Color(1, 1, 1, 0.9).lerp(Color(1.0, 0.3, 0.15, 0.95), power)
	# PrismMesh kaže v +y; zavrtimo, da leži v ravnini in kaže v smer udarca.
	var basis := Basis.looking_at(dir, Vector3.UP) * Basis(Vector3.RIGHT, -PI * 0.5)
	_arrow.global_transform = Transform3D(basis.scaled(Vector3(1, len, 1)), p + dir * (r + len * 0.5) + Vector3.UP * (-r * 0.6))
	_imm.clear_surfaces()
	if not assist:
		return
	var space := get_world_3d().direct_space_state
	var shape := SphereShape3D.new()
	shape.radius = r * 0.95
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = shape
	q.transform = Transform3D(Basis(), p + Vector3.UP * 0.02)
	q.motion = dir * 9.0
	q.exclude = [ball.get_rid()]
	q.collision_mask = 1
	var res := space.cast_motion(q)
	var frac := 1.0 if res.is_empty() else res[0]
	var end := p + dir * 9.0 * frac
	_imm.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	var side := dir.cross(Vector3.UP).normalized() * 0.035
	var segs := 14
	for i in segs:
		if i % 2 == 1:
			continue
		var t0 := float(i) / segs
		var t1 := float(i + 1) / segs
		var a0 := p.lerp(end, t0) + Vector3.UP * (-r * 0.85)
		var a1 := p.lerp(end, t1) + Vector3.UP * (-r * 0.85)
		var c := Color(1, 1, 1, 0.75 * (1.0 - t0 * 0.6))
		_imm.surface_set_color(c)
		_imm.surface_add_vertex(a0 - side)
		_imm.surface_add_vertex(a0 + side)
		_imm.surface_add_vertex(a1 + side)
		_imm.surface_add_vertex(a0 - side)
		_imm.surface_add_vertex(a1 + side)
		_imm.surface_add_vertex(a1 - side)
	_imm.surface_end()
