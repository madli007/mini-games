extends RefCounted

## Most: verzija sporočil, oblika shot / holeDone / ghostFrame / holeComplete (enako preverja tests/minigolf3d.js v JS).


func test_bridge_rejects_wrong_version(tree: SceneTree) -> String:
	var b := GolfBridge.new()
	tree.root.add_child(b)
	var got: Array = []
	b.command.connect(func(t: String, d: Dictionary) -> void: got.append([t, d]))
	b.receive(JSON.stringify({ "v": GolfBridge.VERSION + 1, "type": "pause", "data": {} }))
	b.receive("{ni json")
	b.receive(JSON.stringify(GolfBridge.make("pause")))
	if got.size() != 1 or got[0][0] != "pause":
		return "sprejeto: %s" % str(got)
	var errs := b.sent.filter(func(m: Dictionary) -> bool: return m.type == "error")
	if errs.size() != 2:
		return "napake: %s" % str(b.sent)
	return ""


func test_bridge_message_shapes(tree: SceneTree) -> String:
	var main: Node = (load("res://scenes/main.tscn") as PackedScene).instantiate()
	tree.root.add_child(main)
	await tree.process_frame
	var br: GolfBridge = main.bridge
	if br.sent.is_empty() or br.sent[0].type != "ready" or int(br.sent[0].data.version) != GolfBridge.VERSION:
		return "prvo sporočilo ni ready"
	br.receive(JSON.stringify(GolfBridge.make("startHole", { "hole": 1, "holeId": "hole_01", "players": [{ "name": "A" }], "mods": {}, "bot": true })))
	var n := 0
	while n < 60 * GolfSession.TPS:
		await tree.physics_frame
		n += 1
		if br.sent.any(func(m: Dictionary) -> bool: return m.type == "holeComplete"):
			break
	var by := {}
	for m in br.sent:
		if int(m.v) != GolfBridge.VERSION:
			return "sporočilo brez verzije: %s" % str(m)
		by[m.type] = m.data
	for t in ["shot", "holeDone", "ghostFrame", "holeComplete"]:
		if not by.has(t):
			return "manjka %s (poslano: %s)" % [t, str(by.keys())]
	for k in ["player", "strokes", "hole"]:
		if not by.shot.has(k):
			return "shot.%s" % k
	for k in ["player", "hole", "holeId", "par", "strokes", "penalties", "ace", "wallBounces", "capped", "mill", "name"]:
		if not by.holeDone.has(k):
			return "holeDone.%s" % k
	if by.holeDone.holeId != "hole_01" or int(by.holeDone.strokes) < 1:
		return "holeDone %s" % str(by.holeDone)
	for k in ["present", "passed", "firstTry"]:
		if not (by.holeDone.mill as Dictionary).has(k):
			return "holeDone.mill.%s" % k
	if typeof(by.ghostFrame.data) != TYPE_STRING or int(by.ghostFrame.bytes) != (by.ghostFrame.data as String).length():
		return "ghostFrame.data"
	if int(by.ghostFrame.bytes) > 4000:
		return "ghost prevelik: %d" % by.ghostFrame.bytes
	if by.holeComplete.holeId != "hole_01":
		return "holeComplete"
	# JSON round-trip (kot gre v JS)
	var parsed = JSON.parse_string(JSON.stringify(GolfBridge.make("holeDone", by.holeDone)))
	if typeof(parsed) != TYPE_DICTIONARY or parsed.data.holeId != "hole_01":
		return "JSON"
	return ""
