class_name TestUtil
extends RefCounted

## Pomočniki za teste brez okna (zaženeš z --fixed-fps 120, da en okvir = en fizikalni korak).


## Naloži luknjo v novo sejo pod `root`. Vrne sejo.
static func session_for(root: Node, hole_id: String, players: int = 1, mods: Dictionary = {}) -> GolfSession:
	var s := GolfSession.new()
	s.visuals = false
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
