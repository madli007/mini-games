class_name GolfBall
extends RigidBody3D

## Krogla: RigidBody3D (Jolt) z lastnim kotalnim uporom po podlagi.
## Kotalni upor ni del Jolta, zato ga dodamo v _integrate_forces: tangencialna hitrost se zmanjša za
## μ·g·dt, kotna hitrost pa se uskladi s kotaljenjem brez drsenja (ω = n × v / r).

signal wall_bounce(speed: float, normal: Vector3)
signal mill_hit()
signal landed(speed: float)

var tuning: GolfTuning
var hole: GolfHole
var player_index: int = 0
var ice_everywhere: bool = false
var wind: Vector3 = Vector3.ZERO   # pospešek vetra (m/s²)
var active: bool = true

var grounded: bool = false
var ground_normal: Vector3 = Vector3.UP
var surface: String = "grass"
var _last_wall_tick: int = -100
var _was_grounded: bool = true
var _tick: int = 0
var _air_speed: float = 0.0
var _visual: Node3D


func setup(t: GolfTuning, h: GolfHole, color: Color, idx: int) -> void:
	tuning = t
	hole = h
	player_index = idx
	mass = t.ball_mass
	can_sleep = false
	continuous_cd = true
	custom_integrator = false
	contact_monitor = true
	max_contacts_reported = 6
	linear_damp_mode = RigidBody3D.DAMP_MODE_REPLACE
	linear_damp = 0.0
	angular_damp_mode = RigidBody3D.DAMP_MODE_REPLACE
	angular_damp = 0.0
	var mat := PhysicsMaterial.new()
	mat.bounce = 0.0
	mat.friction = t.friction
	physics_material_override = mat
	var cs := CollisionShape3D.new()
	var sph := SphereShape3D.new()
	sph.radius = t.ball_radius
	cs.shape = sph
	add_child(cs)
	_visual = _make_visual(color)
	add_child(_visual)


func _make_visual(color: Color) -> Node3D:
	var mi := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = tuning.ball_radius
	sm.height = tuning.ball_radius * 2.0
	sm.radial_segments = 20
	sm.rings = 10
	mi.mesh = sm
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = 0.35
	m.metallic_specular = 0.6
	mi.material_override = m
	return mi


func set_color(color: Color, alpha: float = 1.0) -> void:
	var mi := _visual as MeshInstance3D
	var m := mi.material_override as StandardMaterial3D
	m.albedo_color = Color(color, alpha)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA if alpha < 0.99 else BaseMaterial3D.TRANSPARENCY_DISABLED


## Neaktivna krogla (drugi igralci): vidna, a brez trkov.
func set_active(on: bool) -> void:
	active = on
	freeze = true
	collision_layer = 1 if on else 0
	collision_mask = 1 if on else 0


func place(p: Vector3) -> void:
	freeze = true
	global_position = p
	linear_velocity = Vector3.ZERO
	angular_velocity = Vector3.ZERO
	grounded = true
	_was_grounded = true


func launch(velocity: Vector3) -> void:
	freeze = false
	linear_velocity = velocity
	# Udarec s palico: krogla se takoj kotali (brez zdrsa, ki bi pojedel 2/7 hitrosti).
	angular_velocity = Vector3.UP.cross(velocity) / tuning.ball_radius
	_last_wall_tick = -100


func speed() -> float:
	return linear_velocity.length()


func _integrate_forces(state: PhysicsDirectBodyState3D) -> void:
	_tick += 1
	var dt := state.step
	var v := state.linear_velocity
	var r := tuning.ball_radius
	var pos := state.transform.origin
	# Tla: žarek navzdol
	var q := PhysicsRayQueryParameters3D.create(pos, pos + Vector3.DOWN * (r + 0.05))
	q.exclude = [get_rid()]
	q.collision_mask = 1
	var hit := state.get_space_state().intersect_ray(q)
	grounded = not hit.is_empty() and (hit.normal as Vector3).y > 0.55
	ground_normal = hit.normal if grounded else Vector3.UP
	surface = "ice" if ice_everywhere else (hole.surface_at(pos) if hole else "grass")
	if grounded:
		if not _was_grounded and _air_speed > 2.0:
			landed.emit(_air_speed)
		var n := ground_normal
		var vn := n * v.dot(n)
		var vt := v - vn
		var sp := vt.length()
		var mu := tuning.roll_grass
		if surface == "sand":
			mu = tuning.roll_sand
		elif surface == "ice":
			mu = tuning.roll_ice
		var g := state.total_gravity.length()
		var dec := (mu * g * n.y + tuning.linear_damp * sp) * dt
		if sp > 0.0:
			vt *= maxf(0.0, sp - dec) / sp
		v = vt + vn
		state.angular_velocity = n.cross(vt) / r
	else:
		_air_speed = v.length()
	if wind != Vector3.ZERO and v.length() > 0.05:
		v += wind * dt
	state.linear_velocity = v
	_was_grounded = grounded
	# Odboji od robov (in kril mlina)
	for i in state.get_contact_count():
		var n2 := state.get_contact_local_normal(i)
		var other := state.get_contact_collider_object(i)
		if other is AnimatableBody3D:
			if _tick - _last_wall_tick > 10:
				mill_hit.emit()
			_last_wall_tick = _tick
			continue
		if absf(n2.y) < 0.5:
			var into := -v.dot(n2)
			if _tick - _last_wall_tick > 10 and state.get_contact_impulse(i).length() > 0.0005:
				wall_bounce.emit(maxf(v.length(), absf(into)), n2)
			_last_wall_tick = _tick
