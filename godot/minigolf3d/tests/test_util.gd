class_name TestUtil
extends RefCounted

## Pomočniki za teste brez okna (zaženeš z --fixed-fps 120, da en okvir = en fizikalni korak).


## Naloži luknjo v novo sejo pod `root`. Vrne sejo.
static func session_for(root: Node, hole_id: String, players: int = 1, mods: Dictionary = {}) -> GolfSession:
	var s := GolfSession.new()
	root.add_child(s)
	var list: Array = []
	for i in players:
		list.append({ "name": "P%d" % (i + 1) })
	s.load_hole(load("res://holes/%s.tscn" % hole_id) as PackedScene, 1, list, mods)
	return s


## Počaka, da se udarec razreši (krogla miruje, je v luknji ali je bila kazen). Vrne število korakov.
static func settle(tree: SceneTree, s: GolfSession, max_ticks: int = 3000) -> int:
	var n := 0
	while n < max_ticks:
		await tree.physics_frame
		n += 1
		if s.state != "roll" and s.state != "sink" and s.state != "penalty":
			return n
	return n


## Seja v lastnem fizikalnem svetu (SubViewport z own_world_3d), kot v reševalcu. Jolt ni bitno ponovljiv, če so bila v
## istem prostoru prej druga telesa, zato rešitve in uradni ghost ponavljamo vedno v svežem svetu. Pobriši s s.get_parent().queue_free().
static func session_fresh(root: Node, hole_id: String) -> GolfSession:
	var vp := SubViewport.new()
	vp.own_world_3d = true
	vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
	root.add_child(vp)
	return session_for(vp, hole_id)
