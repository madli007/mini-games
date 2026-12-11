extends RefCounted

## Vnos: fračo z dotikom (Viewport.push_input), posnemani kliki miške ne zakleneta kazalca, tipkovnica.


func _main(tree: SceneTree) -> Node:
	var main: Node = (load("res://scenes/main.tscn") as PackedScene).instantiate()
	tree.root.add_child(main)
	await tree.process_frame
	main.bridge.receive(JSON.stringify(GolfBridge.make("startHole", { "hole": 1, "holeId": "hole_01", "players": [{ "name": "T" }], "mods": {} })))
	for i in 5:
		await tree.physics_frame
	return main


func _touch(vp: Viewport, pos: Vector2, pressed: bool, index: int = 0) -> void:
	var e := InputEventScreenTouch.new()
	e.index = index
	e.position = pos
	e.pressed = pressed
	vp.push_input(e, true)


func _drag(vp: Viewport, pos: Vector2, rel: Vector2, index: int = 0) -> void:
	var e := InputEventScreenDrag.new()
	e.index = index
	e.position = pos
	e.relative = rel
	vp.push_input(e, true)


## Povleci nazaj (navzdol po zaslonu) → udarec naprej v smeri kamere; moč sorazmerna dolžini.
func test_touch_slingshot(tree: SceneTree) -> String:
	var main: Node = await _main(tree)
	var vp := tree.root
	var size := vp.get_visible_rect().size
	var c := size * 0.5
	var full: float = main.aim.max_drag()
	var yaw: float = main.rig.yaw_deg
	_touch(vp, c, true)
	for k in 6:
		_drag(vp, c + Vector2(0, full * 0.5 * (k + 1) / 6.0), Vector2(0, full * 0.5 / 6.0))
		await tree.process_frame
	if not main.aim.aiming:
		return "merjenje se ni začelo"
	_touch(vp, c + Vector2(0, full * 0.5), false)
	await tree.physics_frame
	var shot: Dictionary = main.aim.last_shot
	if shot.is_empty() or shot.source != "touch":
		return "ni udarca z dotikom (%s)" % str(shot)
	if absf(float(shot.power) - 0.5) > 0.03:
		return "moč %.3f (pričakovano 0.5)" % shot.power
	if absf(wrapf(float(shot.angle) - yaw, -180.0, 180.0)) > 2.0:
		return "smer %.1f°, kamera %.1f°" % [shot.angle, yaw]
	if int(main.session.pdata[0].strokes) != 1:
		return "udarec ni štet"
	return ""


## Povlek nazaj na začetek (pod mejo) = preklic; dva prsta vrtita kamero in prekličeta merjenje.
func test_touch_cancel_and_orbit(tree: SceneTree) -> String:
	var main: Node = await _main(tree)
	var vp := tree.root
	var c := vp.get_visible_rect().size * 0.5
	var full: float = main.aim.max_drag()
	_touch(vp, c, true)
	_drag(vp, c + Vector2(0, full * 0.4), Vector2(0, full * 0.4))
	_drag(vp, c + Vector2(0, full * 0.01), Vector2(0, -full * 0.39))
	_touch(vp, c + Vector2(0, full * 0.01), false)
	await tree.physics_frame
	if int(main.session.pdata[0].strokes) != 0:
		return "kratek povlek ni preklical udarca (%s)" % str(main.aim.last_shot)
	var yaw0: float = main.rig.yaw_deg
	_touch(vp, c, true, 0)
	_touch(vp, c + Vector2(10, 0), true, 1)
	if main.aim.aiming:
		return "drugi prst ni preklical merjenja"
	_drag(vp, c + Vector2(80, 0), Vector2(80, 0), 0)
	_drag(vp, c + Vector2(180, 0), Vector2(80, 0), 1)
	_touch(vp, c + Vector2(80, 0), false, 0)
	_touch(vp, c + Vector2(180, 0), false, 1)
	await tree.physics_frame
	if absf(main.rig.yaw_deg - yaw0) < 1.0:
		return "dva prsta nista zavrtela kamere"
	if int(main.session.pdata[0].strokes) != 0:
		return "vrtenje je sprožilo udarec"
	return ""


## Posnemani kliki (DEVICE_ID_EMULATION, iz dotika) se ne štejejo dvakrat in ne zaklenejo kazalca.
func test_emulated_mouse_ignored(tree: SceneTree) -> String:
	var main: Node = await _main(tree)
	var vp := tree.root
	var c := vp.get_visible_rect().size * 0.5
	var mb := InputEventMouseButton.new()
	mb.device = InputEvent.DEVICE_ID_EMULATION
	mb.button_index = MOUSE_BUTTON_LEFT
	mb.position = c
	mb.pressed = true
	vp.push_input(mb, true)
	if main.aim.aiming:
		return "posnemani klik je začel merjenje"
	var mb2 := mb.duplicate() as InputEventMouseButton
	mb2.pressed = false
	vp.push_input(mb2, true)
	if Input.mouse_mode != Input.MOUSE_MODE_VISIBLE:
		return "kazalec je zaklenjen (%d)" % Input.mouse_mode
	# Prava miška pa deluje.
	var real := InputEventMouseButton.new()
	real.button_index = MOUSE_BUTTON_LEFT
	real.position = c
	real.pressed = true
	vp.push_input(real, true)
	if not main.aim.aiming or main.aim.aim_source != "mouse":
		return "prava miška ne začne merjenja"
	main.aim.cancel()
	return ""


## Tipkovnica: preslednica drži in spusti → udarec v smeri kamere; Esc prekliče.
func test_keyboard_power(tree: SceneTree) -> String:
	var main: Node = await _main(tree)
	var vp := tree.root
	var k := InputEventKey.new()
	k.keycode = KEY_SPACE
	k.pressed = true
	vp.push_input(k)
	var esc := InputEventKey.new()
	esc.keycode = KEY_ESCAPE
	esc.pressed = true
	vp.push_input(esc)
	if main.aim.aiming:
		return "Esc ni preklical"
	vp.push_input(k)
	for i in 30:
		await tree.process_frame
	var up := k.duplicate() as InputEventKey
	up.pressed = false
	vp.push_input(up)
	await tree.physics_frame
	if main.aim.last_shot.get("source", "") != "key":
		return "ni udarca s tipkovnico"
	if int(main.session.pdata[0].strokes) != 1:
		return "udarec ni štet"
	return ""
