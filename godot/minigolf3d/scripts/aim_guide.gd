class_name AimGuide
extends Node3D

## Pomoč pri merjenju: palica ob krogli (odmik = moč), puščica in pikčasta napoved poti do malo čez prvi odboj.
## Napoved računa ista fizika kot igra (BallSim), zato upošteva tudi pobočja in podlago; mlinov in drsnikov ne.

const MAX_LEN := 7.5
const PO_ODBOJU := 1.3

var assist: bool = true
var _imm := ImmediateMesh.new()
var _line: MeshInstance3D
var _putter: MeshInstance3D
var _sim := BallSim.new()
var _swing := -1.0                 # < 0 = miruje
var _angle := 0.0
var _power := 0.0
var _ball_pos := Vector3.ZERO
var _want: GolfBall = null


func _ready() -> void:
	_line = MeshInstance3D.new()
	_line.mesh = _imm
	var lm := StandardMaterial3D.new()
	lm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	lm.vertex_color_use_as_albedo = true
	lm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	lm.cull_mode = BaseMaterial3D.CULL_DISABLED
	_line.material_override = lm
	_line.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_line)
	_putter = Props.instance("palica")
	# Palica ne sme izginiti zaradi izreza med kamero in kroglo.
	var m := Props.material(false, Color.WHITE).duplicate() as ShaderMaterial
	_putter.set_surface_override_material(0, m)
	_putter.visible = false
	add_child(_putter)


func hide_guide() -> void:
	_want = null
	_imm.clear_surfaces()
	if _swing < 0.0:
		_putter.visible = false


## Zamah ob udarcu.
func swing() -> void:
	_imm.clear_surfaces()
	_want = null
	_putter.visible = true
	_swing = 0.0


func show_guide(ball: GolfBall, angle_deg: float, power: float) -> void:
	_want = ball
	_angle = angle_deg
	_power = power
	_ball_pos = ball.sim.pos
	_swing = -1.0


func _process(delta: float) -> void:
	if _swing >= 0.0:
		_swing += delta / maxf(0.2, Engine.time_scale)
		var back := 0.25 + _power * 1.1
		var k := _swing / 0.1
		_place_putter(lerpf(back, -0.25, k * k) if k < 1.0 else -0.25 - 0.55 * _power * (1.0 - exp(-(k - 1.0) * 0.9)))
		if _swing > 0.55:
			_swing = -1.0
			_putter.visible = false
		return
	if _want == null:
		return
	_putter.visible = true
	_place_putter(0.2 + _power * 1.1)
	_draw_path()
	_want = null        # nova napoved šele, ko se merjenje spremeni


func _place_putter(back: float) -> void:
	var a := deg_to_rad(_angle)
	var dir := Vector3(sin(a), 0, -cos(a))
	var lift := back * back * 0.16
	_putter.global_transform = Transform3D(Basis(Vector3.UP, -a) * Basis(Vector3.RIGHT, -back * 0.3), _ball_pos - dir * back + Vector3.UP * (lift - 0.13))


func _draw_path() -> void:
	_imm.clear_surfaces()
	var ball := _want
	var col := Color(1, 1, 1).lerp(Color(1.0, 0.42, 0.18), _power)
	var r := ball.tuning.ball_radius
	var pts := PackedVector3Array([_ball_pos])
	if assist and _power > 0.01:
		_sim.setup(ball.hole.geom, ball.tuning)
		_sim.gravity = ball.sim.gravity
		_sim.wind = ball.sim.wind
		_sim.ice_everywhere = ball.sim.ice_everywhere
		_sim.with_movers = false
		_sim.place(_ball_pos)
		_sim.launch(BallSim.shot_velocity(_angle, _power, ball.tuning))
		var left := MAX_LEN
		var bounced := false
		for i in 240:
			var p0 := _sim.pos
			_sim.step(0.0)
			var d := p0.distance_to(_sim.pos)
			left -= d
			if pts[-1].distance_to(_sim.pos) > 0.06:
				pts.append(_sim.pos)
			for ev: Array in _sim.events:
				if ev[0] in ["rob", "blok", "odbijac", "mlin"] and not bounced:
					bounced = true
					left = minf(left, PO_ODBOJU)
					pts.append(_sim.pos)
			if left < 0.0 or _sim.in_cup or _sim.slow_ticks > 3:
				break
	else:
		var a := deg_to_rad(_angle)
		pts.append(_ball_pos + Vector3(sin(a), 0, -cos(a)) * (0.5 + _power * 1.6))
	_imm.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	# Pike na enakih razmikih
	var total := 0.0
	for i in pts.size() - 1:
		total += pts[i].distance_to(pts[i + 1])
	var step := 0.3
	var next := 0.32
	var acc := 0.0
	for i in pts.size() - 1:
		var seg := pts[i].distance_to(pts[i + 1])
		while seg > 0.0 and next <= acc + seg:
			var p := pts[i].lerp(pts[i + 1], (next - acc) / seg)
			var k := next / maxf(total, 0.01)
			_dot(p + Vector3.UP * (0.02 - r), 0.062 * (1.0 - 0.45 * k), Color(col, 0.95 * (1.0 - 0.7 * k)))
			next += step
		acc += seg
	_dot(pts[-1] + Vector3.UP * (0.02 - r), 0.01, Color(col, 0.0))
	_imm.surface_end()


func _dot(p: Vector3, s: float, c: Color) -> void:
	for i in 10:
		for a: float in [-1.0, i * TAU / 10.0, (i + 1) * TAU / 10.0]:
			_imm.surface_set_color(c)
			_imm.surface_add_vertex(p if a < 0.0 else p + Vector3(cos(a), 0, sin(a)) * s)
