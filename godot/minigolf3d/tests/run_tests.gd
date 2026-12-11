extends SceneTree

## Zaganjalnik Godot testov (brez okna; en okvir = en fizikalni korak):
##   godot --headless --fixed-fps 120 --path . --script res://tests/run_tests.gd [-- ime_testa …]
## Vsaka datoteka tests/*_test.gd je RefCounted z metodami test_*(tree) -> String ("" = uspeh, sicer opis napake).
## Izhodna koda = število neuspešnih testov (tools/godot-export.ps1 ob napaki ne izvozi).

const FILES := ["physics_test.gd", "input_test.gd", "bridge_test.gd", "solutions_test.gd"]


func _init() -> void:
	call_deferred(&"_run")


func _run() -> void:
	var only := OS.get_cmdline_user_args()
	var fails := 0
	var passed := 0
	for f in FILES:
		var script := load("res://tests/" + f) as GDScript
		if script == null:
			print("✘ ni mogoče naložiti %s" % f)
			fails += 1
			continue
		var obj: Object = script.new()
		for m in script.get_script_method_list():
			var name: String = m.name
			if not name.begins_with("test_"):
				continue
			if not only.is_empty() and not only.has(name):
				continue
			var t0 := Time.get_ticks_msec()
			var err: String = await obj.call(name, self)
			_cleanup()
			var ms := Time.get_ticks_msec() - t0
			if err == "":
				passed += 1
				print("✔ %s (%d ms)" % [name, ms])
			else:
				fails += 1
				print("✘ %s: %s" % [name, err])
	print("\n%d uspešnih, %d neuspešnih" % [passed, fails])
	quit(fails)


func _cleanup() -> void:
	for c in root.get_children():
		c.queue_free()
	Engine.time_scale = 1.0
	Engine.physics_ticks_per_second = GolfSession.TPS
