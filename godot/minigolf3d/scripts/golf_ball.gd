class_name GolfBall
extends Node3D

## Krogla v prizoru: izris, senca in sled. Gibanje računa BallSim (`sim`), vozlišče samo sledi njegovemu položaju.

const TRAIL := 26

var tuning: GolfTuning
var hole: GolfHole
var sim := BallSim.new()
var player_index: int = 0
var active: bool = true
var color := Color.WHITE

var _visual: MeshInstance3D
var _shadow: MeshInstance3D
var _trail: MeshInstance3D
var _trail_mesh := ImmediateMesh.new()
var _trail_pts: PackedVector3Array = []
var _prev := Vector3.ZERO
var _prev_basis := Basis()

static var _mesh: SphereMesh
static var _shader: Shader
static var _shadow_mat: ShaderMaterial


func setup(t: GolfTuning, h: GolfHole, c: Color, idx: int) -> void:
	tuning = t
	hole = h
	player_index = idx
	color = c
	sim.setup(h.geom, t)
	if _mesh == null:
		_mesh = SphereMesh.new()
		_mesh.radial_segments = 40
		_mesh.rings = 20
		_shader = load("res://shaders/krogla.gdshader")
		_shadow_mat = ShaderMaterial.new()
		_shadow_mat.shader = load("res://shaders/senca.gdshader")
	_mesh.radius = t.ball_radius
	_mesh.height = t.ball_radius * 2.0
	_visual = MeshInstance3D.new()
	_visual.mesh = _mesh
	var m := ShaderMaterial.new()
	m.shader = _shader
	m.set_shader_parameter("barva", c)
	_visual.material_override = m
	add_child(_visual)
	_shadow = MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2.ONE * t.ball_radius * 3.6
	_shadow.mesh = pm
	_shadow.material_override = _shadow_mat
	_shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_shadow.top_level = true
	add_child(_shadow)
	_trail = MeshInstance3D.new()
	_trail.mesh = _trail_mesh
	_trail.top_level = true
	_trail.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var tm := StandardMaterial3D.new()
	tm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	tm.vertex_color_use_as_albedo = true
	tm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	tm.cull_mode = BaseMaterial3D.CULL_DISABLED
	_trail.material_override = tm
	add_child(_trail)


## Neaktivna krogla (drugi igralci): vidna, a rahlo prosojna v barvi; trkov med kroglami ni.
func set_active(on: bool) -> void:
	active = on


func place(p: Vector3) -> void:
	sim.place(p)
	_trail_pts.clear()
	_trail_mesh.clear_surfaces()
	_prev = p
	_sync()


func launch(velocity: Vector3) -> void:
	_trail_pts.clear()
	sim.launch(velocity)


func speed() -> float:
	return sim.vel.length()


## En fizikalni korak; `t` = čas luknje v sekundah.
func step(t: float) -> void:
	_prev = sim.pos
	_prev_basis = _visual.basis
	sim.step(t)
	var w := sim.spin.length()
	if w > 1e-4:
		_visual.basis = (Basis(sim.spin / w, w * BallSim.DT) * _visual.basis).orthonormalized()
	_sync()
	if sim.shot_ticks % 2 == 0:
		_trail_pts.append(sim.pos)
		if _trail_pts.size() > TRAIL:
			_trail_pts.remove_at(0)


func _sync() -> void:
	if is_inside_tree():
		global_position = sim.pos
	else:
		position = sim.pos


func _process(_d: float) -> void:
	if not visible or hole == null:
		_shadow.visible = false
		_trail_mesh.clear_surfaces()
		return
	# Mehak prehod med fizikalnima korakoma (zasloni nad 120 Hz in upočasnitev ob luknji).
	if sim.vel != Vector3.ZERO:
		global_position = _prev.lerp(sim.pos, Engine.get_physics_interpolation_fraction())
	var g := hole.geom
	var p := global_position
	var on := g.cells.has(CourseGeom.cell_of(p.x, p.z))
	var h := g.height(p.x, p.z) if on else g.lawn_height(p.x, p.z)
	var up := p.y - tuning.ball_radius - h
	_shadow.visible = up > -0.05 and up < 3.0 and Vector2(p.x - g.cup.x, p.z - g.cup.z).length() > g.cup_radius * 0.8
	if _shadow.visible:
		var n := g.normal_at(p.x, p.z) if on else Vector3.UP
		var x := n.cross(Vector3.BACK).normalized()
		var k := 1.0 + up * 0.5
		_shadow.global_transform = Transform3D(Basis(x, n, x.cross(n)).scaled_local(Vector3(k, 1, k)), Vector3(p.x, h, p.z) + n * 0.012)
	_draw_trail()


func _draw_trail() -> void:
	_trail_mesh.clear_surfaces()
	if sim.vel.length() < 0.8:
		if not _trail_pts.is_empty():
			_trail_pts.remove_at(0)
	if _trail_pts.size() < 3:
		return
	_trail_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	var n := _trail_pts.size()
	for i in n:
		var a := _trail_pts[i]
		var d := (_trail_pts[mini(i + 1, n - 1)] - _trail_pts[maxi(i - 1, 0)])
		var side := d.cross(Vector3.UP).normalized() * tuning.ball_radius * 0.8 * float(i) / n
		_trail_mesh.surface_set_color(Color(color.lerp(Color.WHITE, 0.6), 0.38 * float(i) / n))
		_trail_mesh.surface_add_vertex(a - side)
		_trail_mesh.surface_set_color(Color(color.lerp(Color.WHITE, 0.6), 0.38 * float(i) / n))
		_trail_mesh.surface_add_vertex(a + side)
	_trail_mesh.surface_end()
