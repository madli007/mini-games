class_name AimInput
extends Control

## Vnos za udarec.
##  • Dotik / miška: fračo — primeš kjerkoli, povlečeš nazaj, spustiš. Smer je nasprotna vlečenju, moč je dolžina
##    (polna pri `max_drag_ratio` krajše stranice zaslona). Spust blizu začetka = preklic.
##  • Dva prsta / desni klik / Q, E: vrtenje kamere; razmik prstov / kolešček: približanje. Tab: pogled od zgoraj.
##  • Tipkovnica: ←/→ smer (Shift = fino), preslednica drži in spusti za moč, Esc prekliče.
## Posnemani kliki iz dotika (device == DEVICE_ID_EMULATION) se ignorirajo in nikoli ne zaklenejo kazalca.

signal shot(angle_deg: float, power: float)
signal aim_changed(active: bool, angle_deg: float, power: float)
signal map_toggled()
signal recenter()

@export var max_drag_ratio: float = 0.4
@export var cancel_ratio: float = 0.05
@export var key_turn_speed: float = 70.0
@export var touch_orbit_scale: float = 0.35

var camera_rig: GolfCamera
var enabled: bool = false

var aiming: bool = false
var aim_source: String = ""     # "touch" | "mouse" | "key"
var drag_start: Vector2 = Vector2.ZERO
var drag_now: Vector2 = Vector2.ZERO
var key_power_t: float = 0.0
var last_shot: Dictionary = {}
var _fingers: Dictionary = {}   # index -> position
var _orbit_mouse: bool = false
var _pinch_prev: float = 0.0
var _pinch_d: float = 0.0


func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


func max_drag() -> float:
	var s := get_viewport_rect().size
	return minf(s.x, s.y) * max_drag_ratio


func current_power() -> float:
	if aim_source == "key":
		return pingpong(key_power_t / 1.3, 1.0)
	return clampf((drag_now - drag_start).length() / max_drag(), 0.0, 1.0)


func current_angle() -> float:
	if camera_rig == null:
		return 0.0
	if aim_source == "key" or not aiming:
		return camera_rig.yaw_deg
	var d := drag_now - drag_start
	if d.length() < 1.0:
		return camera_rig.yaw_deg
	var flat := -camera_rig.screen_to_flat(d)
	return rad_to_deg(atan2(flat.x, -flat.z))


func cancel() -> void:
	if aiming:
		aiming = false
		aim_source = ""
		aim_changed.emit(false, 0.0, 0.0)
		queue_redraw()


func _unhandled_input(event: InputEvent) -> void:
	_handle(event)


## Javno, da ga lahko kličejo testi (Viewport.push_input gre prek _unhandled_input).
func _handle(event: InputEvent) -> void:
	if camera_rig != null and camera_rig.flying() and (event is InputEventScreenTouch or event is InputEventMouseButton or event is InputEventKey):
		camera_rig.skip_fly()
	if event is InputEventScreenTouch:
		var t := event as InputEventScreenTouch
		if t.pressed:
			_fingers[t.index] = t.position
			if _fingers.size() == 1 and enabled:
				_begin("touch", t.position)
			elif _fingers.size() >= 2:
				cancel()
				_pinch_prev = _avg_x()
				_pinch_d = _spread()
		else:
			_fingers.erase(t.index)
			if aim_source == "touch" and _fingers.is_empty():
				_release()
		get_viewport().set_input_as_handled()
		return
	if event is InputEventScreenDrag:
		var dr := event as InputEventScreenDrag
		_fingers[dr.index] = dr.position
		if _fingers.size() >= 2 and camera_rig:
			var ax := _avg_x()
			camera_rig.rotate_yaw((ax - _pinch_prev) * touch_orbit_scale)
			_pinch_prev = ax
			var sd := _spread()
			if _pinch_d > 20.0 and sd > 20.0:
				camera_rig.zoom_by(_pinch_d / sd)
			_pinch_d = sd
		elif aim_source == "touch":
			drag_now = dr.position
			_emit_aim()
		get_viewport().set_input_as_handled()
		return
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.device == InputEvent.DEVICE_ID_EMULATION:
			return  # dotik že obdelan zgoraj
		if mb.button_index == MOUSE_BUTTON_LEFT:
			if mb.pressed and enabled and not aiming:
				_begin("mouse", mb.position)
			elif not mb.pressed and aim_source == "mouse":
				_release()
		elif mb.button_index == MOUSE_BUTTON_WHEEL_UP and mb.pressed and camera_rig:
			camera_rig.zoom_by(0.9)
		elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN and mb.pressed and camera_rig:
			camera_rig.zoom_by(1.11)
		elif mb.button_index == MOUSE_BUTTON_RIGHT:
			_orbit_mouse = mb.pressed
			if mb.pressed:
				cancel()
		get_viewport().set_input_as_handled()
		return
	if event is InputEventMouseMotion:
		var mm := event as InputEventMouseMotion
		if mm.device == InputEvent.DEVICE_ID_EMULATION:
			return
		if _orbit_mouse and camera_rig:
			camera_rig.rotate_yaw(mm.relative.x * 0.3)
		elif aim_source == "mouse":
			drag_now = mm.position
			_emit_aim()
		return
	if event is InputEventKey:
		var k := event as InputEventKey
		if k.echo:
			return
		match k.keycode:
			KEY_SPACE:
				if k.pressed and enabled and not aiming:
					aiming = true
					aim_source = "key"
					key_power_t = 0.0
					_emit_aim()
				elif not k.pressed and aim_source == "key":
					_release()
				get_viewport().set_input_as_handled()
			KEY_ESCAPE:
				if k.pressed and aiming:
					cancel()
					get_viewport().set_input_as_handled()
			KEY_TAB:
				if k.pressed:
					map_toggled.emit()
					get_viewport().set_input_as_handled()
			KEY_C:
				if k.pressed:
					recenter.emit()


func _avg_x() -> float:
	var s := 0.0
	for p: Vector2 in _fingers.values():
		s += p.x
	return s / maxf(1.0, _fingers.size())


func _spread() -> float:
	var v: Array = _fingers.values()
	return (v[0] as Vector2).distance_to(v[1]) if v.size() >= 2 else 0.0


func _begin(source: String, pos: Vector2) -> void:
	aiming = true
	aim_source = source
	drag_start = pos
	drag_now = pos
	_emit_aim()


func _release() -> void:
	var power := current_power()
	var angle := current_angle()
	var src := aim_source
	aiming = false
	aim_source = ""
	queue_redraw()
	aim_changed.emit(false, angle, power)
	var min_p := cancel_ratio if src != "key" else 0.02
	if power < min_p or not enabled:
		return
	last_shot = { "angle": angle, "power": power, "source": src }
	shot.emit(angle, power)


func _emit_aim() -> void:
	aim_changed.emit(true, current_angle(), current_power())
	queue_redraw()


func _process(delta: float) -> void:
	if camera_rig == null:
		return
	var turn := 0.0
	if Input.is_key_pressed(KEY_LEFT):
		turn -= 1.0
	if Input.is_key_pressed(KEY_RIGHT):
		turn += 1.0
	if Input.is_key_pressed(KEY_Q):
		turn -= 1.0
	if Input.is_key_pressed(KEY_E):
		turn += 1.0
	if turn != 0.0:
		var fine := 0.2 if Input.is_key_pressed(KEY_SHIFT) else 1.0
		camera_rig.rotate_yaw(turn * key_turn_speed * fine * delta)
		if aiming:
			_emit_aim()
	if aim_source == "key":
		key_power_t += delta
		_emit_aim()


func _draw() -> void:
	if not aiming or aim_source == "key":
		return
	var p := current_power()
	var col := Color(1, 1, 1, 0.85).lerp(Color(1.0, 0.35, 0.2, 0.95), p)
	draw_circle(drag_start, 10.0, Color(1, 1, 1, 0.5))
	draw_arc(drag_start, max_drag(), 0.0, TAU, 64, Color(1, 1, 1, 0.18), 2.0)
	draw_line(drag_start, drag_now, col, 5.0)
	draw_circle(drag_now, 14.0, col)
