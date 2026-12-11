extends SceneTree

## Uradni ghost (»razvijalec«): odigra referenčne rešitve iz holes/solutions.json in zapiše posnetke
## v games/minigolf3d/dev-ghost.json ({ version, holes: { hole_01: base64 } }), ki ga ovojnica pokaže kot drugi ghost.
##   godot --headless --fixed-fps 120 --path . --script res://tools/make_ghost.gd

const SolveHoles := preload("res://tools/solve_holes.gd")
const OUT := "../../games/minigolf3d/dev-ghost.json"


func _init() -> void:
	call_deferred(&"_run")


func _run() -> void:
	var sol: Dictionary = JSON.parse_string(FileAccess.open("res://holes/solutions.json", FileAccess.READ).get_as_text())
	var idx: Dictionary = JSON.parse_string(FileAccess.open("res://holes/index.json", FileAccess.READ).get_as_text())
	var out := { "version": 1, "holes": {}, "strokes": {} }
	for h in idx.holes:
		var seq: Array = sol.get(h.id, [])
		if seq.is_empty():
			continue
		var s := TestUtil.session_fresh(root, h.id)
		await physics_frame
		var ok: bool = await SolveHoles.replay(self, s, seq, s.mill_phase_ticks())
		# replay vrne ob ugrezanju; počakaj, da se zaključi
		var n := 0
		while s.state == "sink" and n < 200:
			await physics_frame
			n += 1
		if ok:
			out.holes[h.id] = s.ghost_data(0)
			out.strokes[h.id] = int(s.pdata[0].strokes)
			print("%s: %d udarcev, %d B" % [h.id, s.pdata[0].strokes, (out.holes[h.id] as String).length()])
		else:
			print("%s: ponovitev ni uspela" % h.id)
		s.get_parent().queue_free()
		await physics_frame
	var path := ProjectSettings.globalize_path("res://").path_join(OUT).simplify_path()
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(JSON.stringify(out) + "\n")
	f.close()
	print("zapisano: ", path)
	quit(0)
