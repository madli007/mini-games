extends RefCounted

## Vsaka luknja je rešljiva v ≤ par udarcih (holes/solutions.json, tools/solve_holes.gd) in vsaj ena ima as.

const SolveHoles := preload("res://tools/solve_holes.gd")


func test_holes_solvable(tree: SceneTree) -> String:
	var f := FileAccess.open("res://holes/solutions.json", FileAccess.READ)
	if f == null:
		return "ni holes/solutions.json"
	var sol: Dictionary = JSON.parse_string(f.get_as_text())
	var idx: Dictionary = JSON.parse_string(FileAccess.open("res://holes/index.json", FileAccess.READ).get_as_text())
	var aces := 0
	var errs: Array = []
	for h in idx.holes:
		var seq: Array = sol.get(h.id, [])
		if seq.is_empty():
			errs.append("%s: ni rešitve" % h.id)
			continue
		if seq.size() > int(h.par):
			errs.append("%s: %d udarcev > par %d" % [h.id, seq.size(), h.par])
		var s := TestUtil.session_fresh(tree.root, h.id)
		await tree.physics_frame
		var ok: bool = await SolveHoles.replay(tree, s, seq, s.mill_phase_ticks())
		if not ok:
			errs.append("%s: ponovitev ne pride v luknjo (udarci %d)" % [h.id, s.pdata[0].strokes])
		elif int(s.pdata[0].strokes) == 1:
			aces += 1
		s.get_parent().queue_free()
		await tree.physics_frame
	if aces == 0:
		errs.append("nobena luknja nima rešitve z asom")
	return "; ".join(errs)
