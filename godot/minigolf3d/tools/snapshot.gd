extends SceneTree

## Razvojno orodje: posname luknjo od zgoraj in poševno (PNG v .godot/snap_<id>_*.png).
## Zagon z oknom (ne --headless):  godot --path . --script res://tools/snapshot.gd -- hole_01 [hole_02 …]

func _init() -> void:
	call_deferred(&"_run")


func _run() -> void:
	var ids := OS.get_cmdline_user_args()
	var main_scene := load("res://scenes/main.tscn") as PackedScene
	var main := main_scene.instantiate()
	root.add_child(main)
	await process_frame
	for id in ids:
		var num := 1
		for i in main.holes.size():
			if main.holes[i].id == id:
				num = i + 1
		main.start_hole({ "hole": num, "players": [{ "name": "A" }, { "name": "B" }] })
		for i in 30:
			await process_frame
		main.rig.top_view = true
		for i in 90:
			await process_frame
		_save("res://.godot/snap_%s_top.png" % id)
		main.rig.top_view = false
		for i in 90:
			await process_frame
		_save("res://.godot/snap_%s_tee.png" % id)
	quit(0)


## Zajem iz okna v Compatibility je dvojno sRGB — popravimo za pregled.
func _save(path: String) -> void:
	var img: Image = root.get_texture().get_image()
	img.srgb_to_linear()
	img.save_png(path)
