extends SceneTree

## Razvojno orodje: čas sličice po sklopih izrisa (kaj je drago). Zagon z oknom:
##   godot --path . --resolution 1280x720 --disable-vsync --script res://tools/perf.gd -- hole_06

func _init() -> void:
	call_deferred(&"_run")


func _ms(label: String) -> void:
	for i in 12:
		await process_frame
	var t0 := Time.get_ticks_usec()
	var n := 0
	while Time.get_ticks_usec() - t0 < 1000000:
		await process_frame
		n += 1
	print("%-26s %6.2f ms  trikotnikov %d  izrisov %d" % [label, (Time.get_ticks_usec() - t0) / 1000.0 / n,
		RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)])


func _run() -> void:
	var ids := OS.get_cmdline_user_args()
	var main := (load("res://scenes/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	await process_frame
	main.start_hole({ "holeId": ids[0], "players": [{ "name": "A" }] })
	main.rig._fly_t = 1.0
	Engine.max_fps = 0
	var b: CourseBuilder = main.session.hole.builder
	await _ms("visoka")
	main.okolje.sun.shadow_enabled = false
	await _ms("brez senc")
	root.msaa_3d = Viewport.MSAA_DISABLED
	await _ms("… brez MSAA")
	for t in b._tufts:
		t.visible = false
	await _ms("… brez travic")
	for c in b.get_children():
		if c is MultiMeshInstance3D:
			c.visible = false
	await _ms("… brez okrasa")
	main.session.hole.builder.visible = false
	await _ms("… brez steze")
	main.process_mode = Node.PROCESS_MODE_DISABLED
	await _ms("… brez logike")
	quit(0)
