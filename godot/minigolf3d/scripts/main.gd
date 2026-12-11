extends Node3D

## Glavni prizor Minigolfa 3D v Godotu. Godot dela samo igro na luknji; vse ostalo (meniji, lestvice, hub)
## je v HTML ovojnici games/minigolf3d/. Ukazi prihajajo prek mostu (GolfBridge).

const HOLE_INDEX := "res://holes/index.json"
const SOLUTIONS := "res://holes/solutions.json"

var bridge: GolfBridge
var session: GolfSession
var rig: GolfCamera
var aim: AimInput
var guide: AimGuide
var audio: GolfAudio
var commentary := Commentary.new()
var holes: Array = []
var solutions: Dictionary = {}

var hud_layer: CanvasLayer
var hud_title: Label
var hud_sub: Label
var hud_msg: Label
var hud_power: Label
var hud_wind: Label
var _msg_t: float = 0.0

var env: WorldEnvironment
var sun: DirectionalLight3D
var quality: String = "high"
var aim_assist: bool = true
var hole_id: String = ""
var bot: bool = false
var _bot_queue: Array = []
var _bot_wait: float = 0.0
var _ghosts: Array = []            # [{ node, shots, t }]
var _confetti: CPUParticles3D
var _slowmo: bool = false
var _players_info: Array = []
var _holed_count: int = 0
var _started_at: int = 0


func _ready() -> void:
	_load_data()
	_build_world()
	bridge = GolfBridge.new()
	bridge.name = "Bridge"
	bridge.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(bridge)
	bridge.command.connect(_on_command)
	session = GolfSession.new()
	session.name = "Session"
	add_child(session)
	session.turn_started.connect(_on_turn)
	session.shot_taken.connect(_on_shot)
	session.player_holed.connect(_on_holed)
	session.hole_finished.connect(_on_hole_finished)
	session.game_event.connect(_on_event)
	rig = GolfCamera.new()
	rig.name = "CameraRig"
	add_child(rig)
	guide = AimGuide.new()
	guide.name = "AimGuide"
	add_child(guide)
	audio = GolfAudio.new()
	audio.name = "Audio"
	add_child(audio)
	_build_hud()
	aim.camera_rig = rig
	aim.shot.connect(_on_aim_shot)
	aim.aim_changed.connect(_on_aim_changed)
	aim.map_toggled.connect(toggle_map)
	aim.recenter.connect(_recenter)
	_apply_dpi()
	get_viewport().size_changed.connect(_apply_dpi)
	apply_quality("low" if _is_mobile() else "high")
	bridge.send("ready", { "version": GolfBridge.VERSION, "holes": holes.size(), "engine": Engine.get_version_info().string })
	# Razvoj brez brskalnika: --hole N na ukazni vrstici odpre luknjo.
	if not OS.has_feature("web"):
		var args := OS.get_cmdline_user_args()
		var idx := args.find("--hole")
		if idx >= 0 and idx + 1 < args.size():
			start_hole({ "hole": int(args[idx + 1]), "players": [{ "name": "Razvoj" }], "bot": args.has("--bot") })


func _is_mobile() -> bool:
	return OS.has_feature("web_android") or OS.has_feature("web_ios") or OS.has_feature("mobile")


func _load_data() -> void:
	var f := FileAccess.open(HOLE_INDEX, FileAccess.READ)
	if f:
		var parsed = JSON.parse_string(f.get_as_text())
		if typeof(parsed) == TYPE_DICTIONARY:
			holes = parsed.get("holes", [])
	var g := FileAccess.open(SOLUTIONS, FileAccess.READ)
	if g:
		var parsed2 = JSON.parse_string(g.get_as_text())
		if typeof(parsed2) == TYPE_DICTIONARY:
			solutions = parsed2


func _build_world() -> void:
	env = WorldEnvironment.new()
	var e := Environment.new()
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = Color(0.35, 0.62, 0.92)
	sm.sky_horizon_color = Color(0.78, 0.88, 0.96)
	sm.ground_horizon_color = Color(0.7, 0.82, 0.7)
	sm.ground_bottom_color = Color(0.4, 0.6, 0.35)
	sm.sun_angle_max = 20.0
	sky.sky_material = sm
	e.background_mode = Environment.BG_SKY
	e.sky = sky
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.62, 0.7, 0.8)
	e.ambient_light_energy = 0.5
	e.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	e.fog_enabled = false
	e.fog_light_color = Color(0.78, 0.87, 0.95)
	e.fog_density = 0.006
	e.fog_sky_affect = 0.0
	env.environment = e
	add_child(env)
	sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-52, -35, 0)
	sun.light_energy = 0.95
	sun.shadow_bias = 0.06
	sun.shadow_normal_bias = 1.6
	sun.light_color = Color(1.0, 0.97, 0.9)
	sun.shadow_enabled = true
	sun.shadow_blur = 1.5
	sun.directional_shadow_max_distance = 40.0
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	add_child(sun)
	_confetti = CPUParticles3D.new()
	_confetti.emitting = false
	_confetti.one_shot = true
	_confetti.amount = 140
	_confetti.lifetime = 2.4
	_confetti.explosiveness = 0.95
	_confetti.direction = Vector3.UP
	_confetti.spread = 50.0
	_confetti.initial_velocity_min = 5.0
	_confetti.initial_velocity_max = 10.0
	_confetti.gravity = Vector3(0, -7, 0)
	_confetti.angular_velocity_min = -400
	_confetti.angular_velocity_max = 400
	_confetti.scale_amount_min = 0.6
	_confetti.scale_amount_max = 1.2
	var qm := QuadMesh.new()
	qm.size = Vector2(0.12, 0.07)
	var cm := StandardMaterial3D.new()
	cm.vertex_color_use_as_albedo = true
	cm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	cm.cull_mode = BaseMaterial3D.CULL_DISABLED
	qm.material = cm
	_confetti.mesh = qm
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.25, 0.5, 0.75, 1.0])
	grad.colors = PackedColorArray([Color(1, 0.3, 0.3), Color(1, 0.85, 0.2), Color(0.3, 0.85, 0.4), Color(0.3, 0.6, 1), Color(0.9, 0.4, 0.9)])
	_confetti.color_initial_ramp = grad
	add_child(_confetti)


func _build_hud() -> void:
	hud_layer = CanvasLayer.new()
	hud_layer.name = "HUD"
	add_child(hud_layer)
	aim = AimInput.new()
	aim.name = "AimInput"
	hud_layer.add_child(aim)
	var top := VBoxContainer.new()
	top.name = "Top"
	top.set_anchors_preset(Control.PRESET_CENTER_TOP)
	top.position = Vector2(-220, 10)
	top.size = Vector2(440, 80)
	top.alignment = BoxContainer.ALIGNMENT_BEGIN
	top.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud_layer.add_child(top)
	hud_title = _label(24, Color.WHITE)
	top.add_child(hud_title)
	hud_sub = _label(17, Color(1, 1, 0.85))
	top.add_child(hud_sub)
	hud_msg = _label(30, Color(1, 0.95, 0.6))
	hud_msg.set_anchors_preset(Control.PRESET_CENTER)
	hud_msg.position = Vector2(-300, -120)
	hud_msg.size = Vector2(600, 60)
	hud_msg.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hud_msg.modulate.a = 0.0
	hud_layer.add_child(hud_msg)
	hud_power = _label(22, Color.WHITE)
	hud_power.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	_center_offsets(hud_power, 300.0, -120.0, -80.0)   # nad gumbi ovojnice
	hud_power.visible = false
	hud_layer.add_child(hud_power)
	hud_wind = _label(17, Color(0.85, 0.95, 1))
	hud_wind.set_anchors_preset(Control.PRESET_TOP_LEFT)
	hud_wind.position = Vector2(12, 66)
	hud_wind.size = Vector2(260, 30)
	hud_wind.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	hud_layer.add_child(hud_wind)


func _label(size: int, col: Color) -> Label:
	var l := Label.new()
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.add_theme_color_override("font_outline_color", Color(0.05, 0.12, 0.08, 0.9))
	l.add_theme_constant_override("outline_size", 7)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l


func _apply_dpi() -> void:
	var scale := 1.0
	if OS.has_feature("web"):
		scale = clampf(DisplayServer.screen_get_scale(), 1.0, 3.0)
	get_window().content_scale_factor = scale
	_apply_3d_scale()
	_layout_hud()


## Sidrišče na sredini (anchor 0,5): širina w okoli sredine, navpično od top do bottom (odmiki od sidrišča).
func _center_offsets(c: Control, w: float, top: float, bottom: float) -> void:
	c.offset_left = -w * 0.5
	c.offset_right = w * 0.5
	c.offset_top = top
	c.offset_bottom = bottom


## Ozek zaslon (telefon pokonci): manjše pisave in napisi znotraj širine.
func _layout_hud() -> void:
	if hud_layer == null:
		return
	var w := get_viewport().get_visible_rect().size.x
	var narrow := w < 420.0
	var top := hud_layer.get_node("Top") as Control
	var tw := minf(440.0, w - 16.0)
	_center_offsets(top, tw, 10.0, 90.0)
	hud_title.add_theme_font_size_override("font_size", 18 if narrow else 24)
	hud_sub.add_theme_font_size_override("font_size", 14 if narrow else 17)
	var mw := minf(600.0, w - 24.0)
	_center_offsets(hud_msg, mw, -150.0, -60.0)
	hud_msg.add_theme_font_size_override("font_size", 22 if narrow else 30)
	hud_power.add_theme_font_size_override("font_size", 18 if narrow else 22)


func _apply_3d_scale() -> void:
	var dpr := get_window().content_scale_factor
	var vp := get_viewport()
	if quality == "low":
		vp.scaling_3d_scale = clampf(1.15 / dpr, 0.35, 0.85)
	else:
		vp.scaling_3d_scale = clampf(2.0 / dpr, 0.5, 1.0)


func apply_quality(q: String) -> void:
	quality = "low" if q == "low" else "high"
	var vp := get_viewport()
	sun.shadow_enabled = quality == "high"
	vp.msaa_3d = Viewport.MSAA_2X if quality == "high" else Viewport.MSAA_DISABLED
	env.environment.fog_enabled = quality == "high"
	_apply_3d_scale()


# ------------------------------------------------------------------ ukazi iz JS

func _on_command(type: String, data: Dictionary) -> void:
	match type:
		"startHole":
			start_hole(data)
		"pause":
			set_paused(true)
		"resume":
			set_paused(false)
		"setSettings":
			if data.has("quality"):
				apply_quality(str(data.quality))
			if data.has("sound"):
				audio.enabled = bool(data.sound)
			if data.has("aimAssist"):
				aim_assist = bool(data.aimAssist)
				guide.assist = aim_assist
		"map":
			toggle_map()
		"undo":
			if session.undo_shot():
				_say("Ponovi udarec")
		"recenter":
			_recenter()
		_:
			bridge.send("error", { "message": "neznan ukaz %s" % type })


func set_paused(p: bool) -> void:
	session.paused = p
	get_tree().paused = false
	aim.enabled = not p and session.can_shoot() and not bot
	if p:
		aim.cancel()
		Engine.max_fps = 10
	else:
		Engine.max_fps = 0
	_set_slowmo(false)


func start_hole(data: Dictionary) -> void:
	var num := int(data.get("hole", 1))
	var entry: Dictionary = {}
	if data.has("holeId"):
		for h in holes:
			if h.id == data.holeId:
				entry = h
	if entry.is_empty() and num >= 1 and num <= holes.size():
		entry = holes[num - 1]
	if entry.is_empty():
		bridge.send("error", { "message": "ni luknje %s" % str(data.get("holeId", num)) })
		return
	hole_id = entry.id
	var scene := load("res://holes/%s.tscn" % entry.id) as PackedScene
	if scene == null:
		bridge.send("error", { "message": "ne morem naložiti %s" % entry.id })
		return
	_players_info = data.get("players", [{ "name": "Igralec" }])
	var mods: Dictionary = data.get("mods", {}) if typeof(data.get("mods")) == TYPE_DICTIONARY else {}
	commentary = Commentary.new(int(data.get("seed", 0)))
	bot = bool(data.get("bot", false))
	_bot_queue = (solutions.get(hole_id, []) as Array).duplicate(true) if bot else []
	_holed_count = 0
	_set_slowmo(false)
	set_paused(false)
	session.load_hole(scene, num, _players_info, mods)
	rig.top_bounds = session.hole.bounds
	rig.top_view = false
	rig.snap(session.ball().global_position, session.hole.tee_yaw)
	_spawn_ghosts(data.get("ghosts", []))
	var w := ""
	if mods.has("wind") and mods.wind != null:
		w = "Veter " + _arrow_for(float(mods.wind))
	hud_wind.text = w
	_update_hud()
	_started_at = Time.get_ticks_msec()


func _arrow_for(deg: float) -> String:
	var arrows := ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"]
	var rel := wrapf(deg - rig.yaw_deg, 0.0, 360.0)
	return arrows[int(round(rel / 45.0)) % 8]


func toggle_map() -> void:
	rig.top_view = not rig.top_view
	aim.cancel()


func _recenter() -> void:
	if session.hole == null:
		return
	rig.yaw_deg = session.yaw_to_cup(session.ball().global_position)


# ------------------------------------------------------------------ dogodki igre

func _on_turn(player: int) -> void:
	aim.enabled = not bot and not session.paused
	var b := session.ball()
	rig.target = b.global_position
	if session.pdata[player].strokes == 0 and player == 0 and session.tick < 2:
		rig.yaw_deg = session.hole.tee_yaw
	_update_hud()
	if _players_info.size() > 1:
		_say("Na vrsti: %s" % _player_name(player), 1.6)


func _on_aim_shot(angle: float, power: float) -> void:
	if session.shoot(angle, power):
		guide.hide_guide()


func _on_aim_changed(active: bool, angle: float, power: float) -> void:
	if not active or not session.can_shoot():
		guide.hide_guide()
		hud_power.visible = false
		return
	guide.assist = aim_assist
	guide.show_guide(session.ball(), angle, power)
	hud_power.visible = true
	hud_power.text = "Moč %d %%" % int(round(power * 100.0))


func _on_shot(player: int, strokes: int) -> void:
	aim.enabled = false
	aim.cancel()
	hud_power.visible = false
	audio.putt(session.ball().speed() / session.tuning.max_shot_speed)
	bridge.send("shot", { "player": player, "strokes": strokes, "hole": session.hole_number })
	_update_hud()


func _on_holed(res: Dictionary) -> void:
	_holed_count += 1
	_set_slowmo(false)
	var name := Commentary.score_name(int(res.strokes), int(res.par))
	if res.ace:
		audio.play("ace")
		_confetti.global_position = session.hole.cup_position + Vector3.UP * 0.3
		_confetti.restart()
		_say(commentary.pick("ace"), 3.2)
	elif res.capped:
		_say(commentary.pick("capped"), 2.4)
	else:
		var diff := int(res.strokes) - int(res.par)
		audio.play("birdie" if diff < 0 else "par", -4.0)
		var kind := "birdie" if diff < 0 else ("par" if diff == 0 else ("bogey" if diff == 1 else "bad"))
		var line := commentary.pick("bounces") if int(res.wallBounces) >= 3 else commentary.pick(kind)
		_say("%s · %s" % [name, line], 2.6)
	var done := GolfBridge.hole_done_data(res)
	done["name"] = _player_name(int(res.player))
	done["holeId"] = hole_id
	bridge.send("holeDone", done)
	if int(res.player) == 0 and session.record_ghost:
		var g := session.ghost_data(0)
		bridge.send("ghostFrame", { "hole": session.hole_number, "holeId": hole_id, "player": 0, "data": g, "bytes": g.length() })


func _on_hole_finished(_results: Array) -> void:
	aim.enabled = false
	bridge.send("holeComplete", { "hole": session.hole_number, "holeId": hole_id })


func _on_event(kind: String, data: Dictionary) -> void:
	match kind:
		"bounce":
			audio.bounce(float(data.speed), str(data.surface))
		"mill":
			audio.play("mill", -6.0)
			_say(commentary.pick("mill"))
		"mill_pass":
			_say(commentary.pick("mill_pass"))
		"water":
			audio.play("splash", -2.0)
			_say(commentary.pick("water") + "  +1", 2.4)
		"out":
			audio.play("soft2", -6.0)
			_say(commentary.pick("out") + "  +1", 2.4)
		"lip":
			_say(commentary.pick("lip"), 1.5)
		"near":
			_say(commentary.pick("near"), 1.6)
		"sand":
			_say(commentary.pick("sand"), 1.4)
		"timeout":
			_say(commentary.pick("timeout"), 2.0)
		"sink":
			audio.play("cup", -2.0)
		"land":
			audio.play("grass", -8.0)
		"capped":
			pass


func _say(text: String, dur: float = 1.8) -> void:
	if text.is_empty():
		return
	hud_msg.text = text
	_msg_t = dur
	hud_msg.modulate.a = 1.0


func _player_name(i: int) -> String:
	if i < _players_info.size() and typeof(_players_info[i]) == TYPE_DICTIONARY:
		return str(_players_info[i].get("name", "Igralec %d" % (i + 1)))
	return "Igralec %d" % (i + 1)


func _update_hud() -> void:
	if session.hole == null or session.pdata.is_empty():
		return
	var d: Dictionary = session.pdata[session.current]
	var shot_no := int(d.strokes) + (0 if session.state == "roll" else 1)
	shot_no = mini(shot_no, session.par_cap()) if not session.practice else shot_no
	hud_title.text = "Luknja %d · Par %d · Udarec %d" % [session.hole_number, session.hole.par, maxi(1, shot_no)]
	var sub := ""
	if _players_info.size() > 1:
		sub = _player_name(session.current)
	if session.practice:
		sub = (sub + " · " if sub != "" else "") + "Vadba"
	hud_sub.text = sub


# ------------------------------------------------------------------ ghost

func _spawn_ghosts(list) -> void:
	for g in _ghosts:
		(g.node as Node).queue_free()
	_ghosts.clear()
	if typeof(list) != TYPE_ARRAY:
		return
	for item in list:
		if typeof(item) != TYPE_DICTIONARY:
			continue
		var shots := GhostCodec.decode(str(item.get("data", "")), session.hole.tee_position)
		if shots.is_empty():
			continue
		var mi := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = session.tuning.ball_radius
		sm.height = sm.radius * 2.0
		mi.mesh = sm
		var m := StandardMaterial3D.new()
		var col := Color.html(str(item.get("color", "#ffffff")))
		m.albedo_color = Color(col, 0.42)
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mi.material_override = m
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mi)
		var lbl := Label3D.new()
		lbl.text = str(item.get("label", "ghost"))
		lbl.pixel_size = 0.006
		lbl.font_size = 48
		lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		lbl.modulate = Color(1, 1, 1, 0.75)
		lbl.position = Vector3(0, 0.45, 0)
		mi.add_child(lbl)
		mi.global_position = shots[0][0]
		_ghosts.append({ "node": mi, "shots": shots, "t": 0.0 })


func _update_ghosts(delta: float) -> void:
	# Udarci ghosta gredo zaporedoma s premorom 1,2 s; 10 vzorcev na sekundo.
	for g in _ghosts:
		g.t += delta
		var t: float = g.t
		var pos: Vector3 = (g.node as Node3D).global_position
		var done := true
		for frames: Array in g.shots:
			var dur := (frames.size() - 1) * 0.1
			if t <= 1.2:
				pos = frames[0]
				done = false
				break
			t -= 1.2
			if t <= dur:
				var f := t / 0.1
				var i := int(f)
				pos = (frames[i] as Vector3).lerp(frames[mini(i + 1, frames.size() - 1)], f - i)
				done = false
				break
			t -= dur
			pos = frames[-1]
		(g.node as Node3D).global_position = pos
		(g.node as Node3D).visible = not done or g.t < 30.0


# ------------------------------------------------------------------ zanka

func _process(delta: float) -> void:
	if _msg_t > 0.0:
		_msg_t -= delta / maxf(0.2, Engine.time_scale)
		if _msg_t < 0.4:
			hud_msg.modulate.a = maxf(0.0, _msg_t / 0.4)
	if session.hole == null:
		return
	var b := session.ball()
	if b != null and session.state in ["roll", "sink", "aim", "penalty"]:
		rig.target = b.global_position
	if session.state == "roll":
		_update_hud()
		_check_slowmo(b)
	elif _slowmo:
		_set_slowmo(false)
	if not session.paused:
		_update_ghosts(delta)


func _physics_process(delta: float) -> void:
	if bot and session.hole != null and session.state == "aim" and not session.paused:
		_bot_step(delta)


func _check_slowmo(b: GolfBall) -> void:
	var cup := session.hole.cup_position
	var to := cup - b.global_position
	to.y = 0
	var near := to.length() < 1.6 and b.speed() < session.tuning.capture_speed * 1.5 and b.linear_velocity.dot(to) > 0.0
	_set_slowmo(near)


func _set_slowmo(on: bool) -> void:
	if on == _slowmo:
		return
	_slowmo = on
	var k := 0.4 if on else 1.0
	Engine.time_scale = k
	Engine.physics_ticks_per_second = int(round(GolfSession.TPS * k))


func _bot_step(delta: float) -> void:
	_bot_wait += delta
	if _bot_wait < 0.7:
		return
	if _bot_queue.is_empty():
		# Ni (več) rešitve: udari proti luknji.
		_bot_wait = 0.0
		var dist := (session.hole.cup_position - session.ball().global_position).length()
		session.shoot(session.yaw_to_cup(session.ball().global_position), clampf(0.1 + dist / 40.0, 0.12, 0.7))
		return
	var step: Dictionary = _bot_queue[0]
	var cycle := session.mill_phase_ticks()
	if cycle > 0 and step.has("phase") and session.tick % cycle != int(step.phase):
		return
	_bot_queue.pop_front()
	_bot_wait = 0.0
	rig.yaw_deg = float(step.angle)
	session.shoot(float(step.angle), float(step.power))
