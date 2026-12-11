class_name GolfCamera
extends Node3D

## Kamera za kroglo: pred udarcem jo vrtiš (dva prsta, desni klik, Q/E, ←/→), med kotaljenjem mehko sledi.
## Pogled od zgoraj (🗺️ / Tab) pokaže celo luknjo.

@export var distance: float = 6.5
@export var pitch_deg: float = 30.0
@export var follow_speed: float = 5.0

var yaw_deg: float = 0.0
var target: Vector3 = Vector3.ZERO
var top_view: bool = false
var top_bounds: AABB = AABB()
var camera: Camera3D
var _cur_target: Vector3 = Vector3.ZERO
var _cur_yaw: float = 0.0
var _blend_top: float = 0.0
var _snapped: bool = false


func _ready() -> void:
	camera = Camera3D.new()
	camera.fov = 60.0
	camera.near = 0.05
	camera.far = 400.0
	add_child(camera)
	camera.current = true


func snap(to: Vector3, yaw: float) -> void:
	target = to
	_cur_target = to
	yaw_deg = yaw
	_cur_yaw = yaw
	_snapped = true
	_apply()


func rotate_yaw(deg: float) -> void:
	yaw_deg = wrapf(yaw_deg + deg, -180.0, 180.0)


func forward_flat() -> Vector3:
	var a := deg_to_rad(_cur_yaw)
	return Vector3(sin(a), 0, -cos(a))


func right_flat() -> Vector3:
	var a := deg_to_rad(_cur_yaw)
	return Vector3(cos(a), 0, sin(a))


func _process(delta: float) -> void:
	var k := 1.0 - exp(-follow_speed * delta)
	_cur_target = _cur_target.lerp(target, k)
	_cur_yaw = _cur_yaw + wrapf(yaw_deg - _cur_yaw, -180.0, 180.0) * (1.0 - exp(-10.0 * delta))
	_blend_top = move_toward(_blend_top, 1.0 if top_view else 0.0, delta * 3.0)
	_apply()


func _apply() -> void:
	if camera == null:
		return
	var vp := get_viewport().get_visible_rect().size if is_inside_tree() else Vector2(16, 9)
	var portrait := vp.y > vp.x
	var dist := distance * (1.25 if portrait else 1.0)
	var pitch := deg_to_rad(pitch_deg + (8.0 if portrait else 0.0))
	var a := deg_to_rad(_cur_yaw)
	var back := Vector3(-sin(a), 0, cos(a))
	var look_at_pt := _cur_target + Vector3(sin(a), 0, -cos(a)) * (2.2 if portrait else 1.2)
	var pos := _cur_target + back * cos(pitch) * dist + Vector3.UP * (sin(pitch) * dist + 0.4)
	var xf_follow := Transform3D(Basis(), pos).looking_at(look_at_pt, Vector3.UP)
	if _blend_top <= 0.001 or top_bounds.size == Vector3.ZERO:
		camera.global_transform = xf_follow
		return
	# Od zgoraj: dovolj visoko, da se vidi cela luknja (ob upoštevanju razmerja zaslona).
	var c := top_bounds.get_center()
	var half_w := top_bounds.size.x * 0.5 + 2.0
	var half_d := top_bounds.size.z * 0.5 + 2.0
	var aspect := vp.x / maxf(1.0, vp.y)
	var vfov := deg_to_rad(camera.fov)
	var hfov := 2.0 * atan(tan(vfov * 0.5) * aspect)
	var h := maxf(half_d / tan(vfov * 0.5), half_w / tan(hfov * 0.5))
	var top_pos := c + Vector3(0, h, 0.001)
	var xf_top := Transform3D(Basis(), top_pos).looking_at(c, Vector3.FORWARD)
	var e := _blend_top * _blend_top * (3.0 - 2.0 * _blend_top)
	camera.global_transform = xf_follow.interpolate_with(xf_top, e)


## Točka zaslona → smer v ravnini (za fračo).
func screen_to_flat(v: Vector2) -> Vector3:
	var b := camera.global_basis
	var r := Vector3(b.x.x, 0, b.x.z)
	var u := Vector3(b.y.x, 0, b.y.z)
	if u.length() < 0.2:
		u = Vector3(-b.z.x, 0, -b.z.z)
	return r.normalized() * v.x + u.normalized() * (-v.y)
