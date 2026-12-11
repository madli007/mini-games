extends RefCounted

## Fizika in pravila luknje: ustavitev, ujetje v luknjo, kazen, omejitev par + 4, pretek časa.


func _cup_shot(s: GolfSession, dist: float) -> Dictionary:
	# Krogla `dist` metrov pred luknjo na smeri tee → luknja, kot proti luknji.
	var cup := s.hole.cup_position
	var tee := s.hole.tee_position
	var dir := Vector3(cup.x - tee.x, 0, cup.z - tee.z).normalized()
	var pos := Vector3(cup.x, tee.y, cup.z) - dir * dist
	return { "pos": pos, "angle": rad_to_deg(atan2(dir.x, -dir.z)) }


## Na ravnem se krogla ustavi in ostane na mestu; čas ustavitve je kratek.
func test_stop_on_flat(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_01")
	await tree.physics_frame
	s.shoot(0.0, 0.2)
	var n: int = await TestUtil.settle(tree, s)
	if s.state != "aim":
		return "stanje po udarcu: %s" % s.state
	var p := s.ball().global_position
	if p.distance_to(s.hole.tee_position) < 1.0:
		return "krogla se ni premaknila"
	if n > 12 * GolfSession.TPS:
		return "ustavitev je trajala %d korakov" % n
	for i in 120:
		await tree.physics_frame
	if s.ball().global_position.distance_to(p) > 0.01:
		return "krogla se je po ustavitvi premaknila"
	return ""


## Na klancu se krogla ne »ustavi« sredi strmine: zdrsne nazaj na ravno (luknja 4 ima klanec navzgor).
func test_no_stop_on_ramp(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_04")
	await tree.physics_frame
	var stops: Array = []
	s.game_event.connect(func(kind: String, _d: Dictionary) -> void:
		if kind == "stop":
			stops.append(s.ball().global_position))
	# Premalo za vrh klanca: krogla se vzpne in vrne.
	for pw in [0.42, 0.5, 0.58]:
		s.prepare_shot(s.hole.tee_position, 0)
		s.shoot(0.0, pw)
		await TestUtil.settle(tree, s)
		var b := s.ball()
		if b.grounded and b.ground_normal.y < s.tuning.flat_normal_y and not s.pdata[0].holed:
			return "moč %.2f: ustavila se je na strmini (normala %.3f)" % [pw, b.ground_normal.y]
	return ""


## Počasna krogla pade v luknjo, prehitra jo preskoči (»Prehitro!«).
func test_cup_slow_in_fast_over(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_01")
	await tree.physics_frame
	var c := _cup_shot(s, 2.0)
	s.prepare_shot(c.pos, 0)
	s.shoot(c.angle, 0.16)
	await TestUtil.settle(tree, s)
	if not s.pdata[0].holed:
		return "počasna krogla ni padla v luknjo (pozicija %s)" % str(s.ball().global_position)
	s.queue_free()
	await tree.physics_frame
	var s2 := TestUtil.session_for(tree.root, "hole_01")
	await tree.physics_frame
	var lips: Array = []
	s2.game_event.connect(func(kind: String, _d: Dictionary) -> void:
		if kind == "lip":
			lips.append(1))
	s2.prepare_shot(c.pos, 0)
	s2.shoot(c.angle, 0.85)
	await TestUtil.settle(tree, s2)
	if s2.pdata[0].holed:
		return "prehitra krogla je padla v luknjo"
	if lips.is_empty():
		return "ni dogodka »lip« (Prehitro!): najbližje %.3f, konec %s, cup %s" % [s2._min_cup_dist, str(s2.ball().global_position), str(s2.hole.cup_position)]
	return ""


## Voda: +1 udarec, krogla nazaj na mesto pred udarcem (luknja 7 ima ribnik pred skakalnico).
func test_water_penalty_returns(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_07")
	await tree.physics_frame
	var kinds: Array = []
	s.game_event.connect(func(kind: String, _d: Dictionary) -> void: kinds.append(kind))
	var start := s.ball().global_position
	# Ravno, a premalo za skok: pade v ribnik.
	var hit := false
	for pw in [0.85, 0.9, 0.8]:
		s.prepare_shot(start, 0)
		kinds.clear()
		s.shoot(0.0, pw)
		await TestUtil.settle(tree, s)
		if kinds.has("water"):
			hit = true
			break
	if not hit:
		return "nobena moč ni končala v vodi (%s)" % str(kinds)
	var d: Dictionary = s.pdata[0]
	if int(d.strokes) != 2 or int(d.penalties) != 1:
		return "udarci %d, kazni %d (pričakovano 2 in 1)" % [d.strokes, d.penalties]
	if s.ball().global_position.distance_to(start) > 0.05:
		return "krogla ni nazaj na mestu pred udarcem: %s" % str(s.ball().global_position)
	return ""


## Izven igrišča: kazen in vrnitev (krogla »vržena« čez rob z višine).
func test_out_of_bounds(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_01")
	await tree.physics_frame
	var start := s.ball().global_position
	var kinds: Array = []
	s.game_event.connect(func(kind: String, _d: Dictionary) -> void: kinds.append(kind))
	s.shoot(0.0, 0.1)
	s.ball().place(Vector3(start.x + 40.0, 3.0, start.z))
	s.ball().set_active(true)
	await TestUtil.settle(tree, s)
	if not kinds.has("out"):
		return "ni dogodka »out« (%s)" % str(kinds)
	if s.ball().global_position.distance_to(start) > 0.05:
		return "krogla ni vrnjena na tee"
	if int(s.pdata[0].penalties) != 1:
		return "kazen ni zabeležena"
	return ""


## Omejitev: po par + 4 udarcih je luknje konec (capped), rezultat = par + 4.
func test_stroke_cap(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_01")
	await tree.physics_frame
	var finished: Array = []
	s.hole_finished.connect(func(r: Array) -> void: finished.append(r))
	var cap := s.par_cap()
	for i in cap + 2:
		if s.state != "aim":
			break
		s.shoot(180.0, 0.08)   # nazaj v rob ob tee-ju: nikoli v luknjo
		await TestUtil.settle(tree, s)
	if finished.is_empty():
		return "luknja se ni končala (udarci %d)" % s.pdata[0].strokes
	var r: Dictionary = finished[0][0]
	if int(r.strokes) != cap or not bool(r.capped) or bool(r.holed):
		return "izid %s (pričakovano %d udarcev, capped)" % [str(r), cap]
	return ""


## Pretek časa (12 s): krogla gre na zadnje varno mesto in udarec se konča.
func test_timeout_safe_spot(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_01")
	await tree.physics_frame
	var kinds: Array = []
	s.game_event.connect(func(kind: String, _d: Dictionary) -> void: kinds.append(kind))
	s.shoot(0.0, 0.3)
	# Umetno: krogla »kroži« (vsak korak dobi hitrost), dokler ne poteče čas.
	var n := 0
	while s.state == "roll" and n < 20 * GolfSession.TPS:
		s.ball().linear_velocity = Vector3(cos(n * 0.05), 0, sin(n * 0.05)) * 1.5
		await tree.physics_frame
		n += 1
	if not kinds.has("timeout"):
		return "ni preteka časa (stanje %s po %d korakih)" % [s.state, n]
	if n < int(s.tuning.shot_timeout * GolfSession.TPS) - 2:
		return "pretek prezgodaj (%d)" % n
	if not s.hole.is_course_cell(s.ball().global_position):
		return "krogla ni na igrišču"
	return ""


## Izmenično: 3 igralci, vrstni red udarcev krožno, končani so preskočeni.
func test_turn_order(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_01", 3)
	await tree.physics_frame
	var turns: Array = [s.current]
	s.turn_started.connect(func(i: int) -> void: turns.append(i))
	for k in 3:
		s.shoot(0.0, 0.15)
		await TestUtil.settle(tree, s)
	if turns.slice(0, 4) != [0, 1, 2, 0]:
		return "vrstni red %s" % str(turns)
	return ""


## Ghost: 10 vzorcev na sekundo, kodiranje in dekodiranje do 1 cm natančno.
func test_ghost_codec(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_01")
	await tree.physics_frame
	s.shoot(0.0, 0.5)
	var n: int = await TestUtil.settle(tree, s)
	var shots: Array = s.pdata[0].ghost
	var samples: int = (shots[0] as Array).size()
	var expect := n / GolfSession.GHOST_EVERY
	if absi(samples - expect) > 3:
		return "vzorcev %d, pričakovano ≈ %d" % [samples, expect]
	var data := s.ghost_data(0)
	var back := GhostCodec.decode(data, s.hole.tee_position)
	if back.size() != 1 or (back[0] as Array).size() != samples:
		return "dekodirano %d posnetkov" % back.size()
	for i in samples:
		if (back[0][i] as Vector3).distance_to(shots[0][i]) > 0.015:
			return "vzorec %d odstopa" % i
	if data.length() > 4000:
		return "ghost ene luknje je prevelik: %d B" % data.length()
	return ""
