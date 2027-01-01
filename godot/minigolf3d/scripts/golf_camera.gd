class_name GolfCamera
extends Node3D

## Kamera za kroglo: pred udarcem jo vrtiš in približaš (dva prsta, desni klik, kolešček, Q/E, ←/→), med kotaljenjem
## mehko sledi. Na začetku luknje kratek prelet od zastavice do tee-ja, pogled od zgoraj (🗺️ / Tab) pokaže celo luknjo.

const FLY_TIME := 2.6

@export var distance: float = 5.4
@export var pitch_deg: float = 22.0
@export var follow_speed: float = 7.0

var yaw_deg: float = 0.0
var target: Vector3 = Vector3.ZERO
var zoom: float = 1.0
var top_view: bool = false
var top_bounds: AABB = AABB()
var geom: CourseGeom
var camera: Camera3D
var _cur_target: Vector3 = Vector3.ZERO
var _cur_yaw: float = 0.0
var _cur_zoom: float = 1.0
var _blend_top: float = 0.0
var _fly_t: float = 1.0
var _fly_path: PackedVector3Array = []


func _ready() -> void:
	camera = Camera3D.new()
	camera.fov = 52.0
	camera.near = 0.08
	camera.far = 320.0
	add_child(camera)
	camera.current = true


func snap(to: Vector3, yaw: float) -> void:
	target = to
	_cur_target = to
	yaw_deg = yaw
	_cur_yaw = yaw
	_fly_t = 1.0
	_apply()


## Prelet vzdolž poti od luknje do tee-ja (točke v smeri tee → luknja).
func fly(path: PackedVector3Array) -> void:
	_fly_path = path
	_fly_t = 0.0
	_apply()


func skip_fly() -> void:
	if _fly_t < 0.75:
		_fly_t = 0.75


func flying() -> bool:
	return _fly_t < 1.0


func rotate_yaw(deg: float) -> void:
	yaw_deg = wrapf(yaw_deg + deg, -180.0, 180.0)


func zoom_by(k: float) -> void:
	zoom = clampf(zoom * k, 0.6, 2.0)


func _process(delta: float) -> void:
	var real := delta / maxf(0.2, Engine.time_scale)
	_cur_target = _cur_target.lerp(target, 1.0 - exp(-follow_speed * real))
	_cur_yaw = _cur_yaw + wrapf(yaw_deg - _cur_yaw, -180.0, 180.0) * (1.0 - exp(-9.0 * real))
	_cur_zoom = lerpf(_cur_zoom, zoom, 1.0 - exp(-10.0 * real))
	_blend_top = move_toward(_blend_top, 1.0 if top_view else 0.0, real * 2.6)
	if _fly_t < 1.0:
		_fly_t = minf(1.0, _fly_t + minf(real, 0.05) / FLY_TIME)
	_apply()


func _along(t: float) -> Vector3:
	var total := 0.0
	for i in _fly_path.size() - 1:
		total += _fly_path[i].distance_to(_fly_path[i + 1])
	var left := t * total
	for i in _fly_path.size() - 1:
		var l := _fly_path[i].distance_to(_fly_path[i + 1])
		if left <= l and l > 0.0:
			return _fly_path[i].lerp(_fly_path[i + 1], left / l)
		left -= l
	return _fly_path[-1]


func _apply() -> void:
	if camera == null:
		return
	var vp := get_viewport().get_visible_rect().size if is_inside_tree() else Vector2(16, 9)
	var portrait := vp.y > vp.x
	var dist := distance * (1.3 if portrait else 1.0) * _cur_zoom
	var pitch := deg_to_rad(pitch_deg + (7.0 if portrait else 0.0) + (_cur_zoom - 1.0) * 14.0)
	var a := deg_to_rad(_cur_yaw)
	var fwd := Vector3(sin(a), 0, -cos(a))
	var look_at_pt := _cur_target + fwd * (2.6 if portrait else 3.4) + Vector3.UP * 0.25
	var pos := _cur_target - fwd * cos(pitch) * dist + Vector3.UP * (sin(pitch) * dist + 0.3)
	if geom != null:
		pos.y = maxf(pos.y, geom.lawn_height(pos.x, pos.z) + 0.5)
	var xf := Transform3D(Basis(), pos).looking_at(look_at_pt, Vector3.UP)
	if _fly_t < 1.0 and _fly_path.size() > 1:
		# Kamera drsi nad stezo nazaj proti tee-ju in gleda proti luknji.
		var t := _fly_t / 0.75
		var s := 1.0 - smoothstep(0.0, 1.0, minf(t, 1.0))
		var cup := _fly_path[-1]
		var p := _along(s * 0.82) + Vector3.UP * (2.6 + 1.2 * sin(s * PI))
		var away := p - cup
		away.y = 0.0
		p += away.normalized() * 3.0
		var look := cup.lerp(look_at_pt, smoothstep(0.35, 1.0, minf(t, 1.0)))
		var fly_xf := Transform3D(Basis(), p).looking_at(look, Vector3.UP)
		xf = fly_xf.interpolate_with(xf, smoothstep(0.0, 1.0, clampf((_fly_t - 0.6) / 0.4, 0.0, 1.0)))
	if _blend_top <= 0.001 or top_bounds.size == Vector3.ZERO:
		camera.global_transform = xf
		return
	# Od zgoraj: dovolj visoko, da se vidi cela luknja (ob upoštevanju razmerja zaslona).
	var c := top_bounds.get_center()
	c.y = 0.3
	var half_w := top_bounds.size.x * 0.5 + 1.5
	var half_d := top_bounds.size.z * 0.5 + 2.5
	var aspect := vp.x / maxf(1.0, vp.y)
	var vfov := deg_to_rad(camera.fov)
	var hfov := 2.0 * atan(tan(vfov * 0.5) * aspect)
	var hh := maxf(half_d / tan(vfov * 0.5), half_w / tan(hfov * 0.5))
	var xf_top := Transform3D(Basis(), c + Vector3(0, hh, hh * 0.16)).looking_at(c, Vector3.FORWARD)
	camera.global_transform = xf.interpolate_with(xf_top, smoothstep(0.0, 1.0, _blend_top))


## Točka zaslona → smer v ravnini (za fračo).
func screen_to_flat(v: Vector2) -> Vector3:
	var b := camera.global_basis
	var r := Vector3(b.x.x, 0, b.x.z)
	var u := Vector3(b.y.x, 0, b.y.z)
	if u.length() < 0.2:
		u = Vector3(-b.z.x, 0, -b.z.z)
	return r.normalized() * v.x + u.normalized() * (-v.y)
