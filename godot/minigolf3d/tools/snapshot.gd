extends SceneTree

## Razvojno orodje: posname luknje (PNG v .godot/snap_<id>_<pogled>.png): tee z merjenjem, od zgoraj in pogled na luknjo.
## Zagon z oknom (ne --headless):
##   godot --path . --resolution 1280x720 --script res://tools/snapshot.gd -- [--low] hole_01 [hole_02 …]

func _init() -> void:
	call_deferred(&"_run")


func _run() -> void:
	var ids := Array(OS.get_cmdline_user_args())
	var main := (load("res://scenes/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	await process_frame
	if ids.has("--low"):
		ids.erase("--low")
		main.apply_quality("low")
	for id: String in ids:
		var num := 1
		for i in main.holes.size():
			if main.holes[i].id == id:
				num = i + 1
		main.start_hole({ "hole": num, "players": [{ "name": "A" }] })
		main.rig._fly_t = 1.0
		var h: GolfHole = main.session.hole
		await _wait(8)
		main._on_aim_changed(true, h.yaw_ahead(h.geom.tee), 0.5)
		await _wait(4)
		_save("res://.godot/snap_%s_tee.png" % id)
		main._on_aim_changed(false, 0.0, 0.0)
		main.rig.top_view = true
		main.rig._blend_top = 1.0
		await _wait(4)
		_save("res://.godot/snap_%s_top.png" % id)
		main.rig.top_view = false
		main.rig._blend_top = 0.0
		var pts := h.route_points()
		var back := (pts[-2] - pts[-1]).normalized() * 4.0
		var p := h.geom.cup + back
		p.y = h.geom.height(p.x, p.z) + 0.14
		main.session.balls[0].place(p)
		main.rig.snap(p, h.yaw_ahead(p) + 24.0)
		await _wait(8)
		_save("res://.godot/snap_%s_cup.png" % id)
	print("FPS ", Engine.get_frames_per_second(), " trikotnikov ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), " izrisov ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	quit(0)


func _wait(n: int) -> void:
	for i in n:
		await process_frame


func _save(path: String) -> void:
	(root.get_texture().get_image() as Image).save_png(path)
