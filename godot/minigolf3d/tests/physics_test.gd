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
	var p := s.ball().sim.pos
	if p.distance_to(s.hole.tee_position) < 1.0:
		return "krogla se ni premaknila"
	if n > 12 * GolfSession.TPS:
		return "ustavitev je trajala %d korakov" % n
	for i in 120:
		await tree.physics_frame
	if s.ball().sim.pos.distance_to(p) > 0.01:
		return "krogla se je po ustavitvi premaknila"
	return ""


## Na klancu se krogla ne »ustavi« sredi strmine: zdrsne nazaj (luknja 4 ima klanec navzgor).
func test_no_stop_on_ramp(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_04")
	await tree.physics_frame
	for pw: float in [0.42, 0.46, 0.5, 0.54, 0.58]:
		s.prepare_shot(s.hole.tee_position, 0)
		s.shoot(0.0, pw)
		await TestUtil.settle(tree, s)
		if s.ball().sim.ground_normal.y < 0.99 and not s.pdata[0].holed:
			return "moč %.2f: ustavila se je na strmini (normala %.3f)" % [pw, s.ball().sim.ground_normal.y]
	return ""


func _sim(id: String) -> BallSim:
	var h := (load("res://holes/%s.tscn" % id) as PackedScene).instantiate() as GolfHole
	var t := load("res://resources/golf_tuning.tres") as GolfTuning
	h.build_geom(t)
	var b := BallSim.new()
	b.setup(h.geom, t)
	h.free()
	return b


## Počasna krogla pade v luknjo, prehitra jo preskoči (»Prehitro!«).
func test_cup_slow_in_fast_over(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_01")
	await tree.physics_frame
	var c := _cup_shot(s, 2.0)
	var lips: Array = []
	s.game_event.connect(func(kind: String, _d: Dictionary) -> void:
		if kind == "lip":
			lips.append(1))
	s.prepare_shot(c.pos, 0)
	s.shoot(c.angle, 0.85)
	while s.state == "roll" and s.ball().sim.shot_ticks < 40:
		await tree.physics_frame
	if s.state == "sink":
		return "prehitra krogla je padla v luknjo"
	if lips.is_empty():
		return "ni dogodka »lip« (Prehitro!)"
	s.prepare_shot(c.pos, 0)
	s.shoot(c.angle, 0.22)
	await TestUtil.settle(tree, s)
	if not s.pdata[0].holed:
		return "počasna krogla ni padla v luknjo (položaj %s)" % str(s.ball().sim.pos)
	return ""


## Krogla, ki luknjo samo oplazi, se odkloni ob robu (ne potone in ne gre naravnost naprej).
func test_lip_out(_tree: SceneTree) -> String:
	var b := _sim("hole_01")
	var g := b.geom
	var best := 0.0
	for k in 12:
		var off := g.cup_radius * (0.5 + k * 0.045)
		b.place(Vector3(g.cup.x + off, g.height(g.cup.x + off, g.cup.z + 1.0) + b.tuning.ball_radius, g.cup.z + 1.0))
		b.launch(Vector3(0, 0, -3.4))
		for i in 70:
			b.step(0.0)
		if not b.in_cup:
			best = maxf(best, absf(rad_to_deg(atan2(b.vel.x, -b.vel.z))))
	return "" if best > 12.0 else "največji odklon ob robu je le %.1f°" % best


## Odboj od ravnega roba: kot odboja je blizu vpadnemu, hitrost se zmanjša.
func test_wall_bounce_angle(_tree: SceneTree) -> String:
	var b := _sim("hole_02")
	b.place(b.geom.tee - Vector3(0, 0, 2))
	var a := deg_to_rad(45.0)
	b.launch(Vector3(sin(a), 0, -cos(a)) * 5.0)
	for i in 120:
		b.step(0.0)
		if b.vel.x < 0.0:
			break
	var out := rad_to_deg(atan2(-b.vel.x, -b.vel.z))
	if out < 30.0 or out > 50.0:
		return "kot odboja %.1f° pri vpadu 45°" % out
	if b.vel.length() > 4.6 or b.vel.length() < 2.5:
		return "hitrost po odboju %.2f" % b.vel.length()
	return ""


## Krogla ne uide skozi robove: naključni udarci na ravnih luknjah nikoli ne končajo izven steze.
func test_no_tunneling(_tree: SceneTree) -> String:
	var rng := RandomNumberGenerator.new()
	rng.seed = 11
	for id: String in ["hole_01", "hole_02", "hole_03", "hole_05", "hole_06"]:
		var b := _sim(id)
		for i in 25:
			var ang := rng.randf() * 360.0
			var pw := rng.randf_range(0.6, 1.0)
			var r := b.run_shot(b.geom.tee, ang, pw, rng.randi() % 500)
			if r.status in ["out", "water"]:
				return "%s: kot %.1f, moč %.2f → %s na %s" % [id, ang, pw, r.status, str(r.pos)]
			if r.status == "stop" and not b.geom.cells.has(CourseGeom.cell_of(r.pos.x, r.pos.z)):
				return "%s: obstala izven steze %s" % [id, str(r.pos)]
	return ""


## Tla so zvezna čez meje celic (stopnica bi kroglo ustavila ali vrgla v zrak).
func test_floor_continuous(_tree: SceneTree) -> String:
	for n in range(1, 10):
		var g := _sim("hole_%02d" % n).geom
		for k: Vector2i in g.cells:
			for d: Vector2i in [Vector2i(1, 0), Vector2i(0, 1)]:
				if not g.cells.has(k + d):
					continue
				for t: float in [-0.4, 0.0, 0.4]:
					var p := (Vector2(k) + Vector2(d) * 0.5 + Vector2(d.y, d.x) * t) * CourseGeom.CELL
					var gap := absf(g.height_in(g.cells[k], p.x, p.y) - g.height_in(g.cells[k + d], p.x, p.y))
					if gap > 0.002:
						return "luknja %d, celici %s in %s: stopnica %.3f m" % [n, str(k), str(k + d), gap]
	return ""


## Enak začetek = enak izid (reševalec, bot in posnetki se zanašajo na to).
func test_deterministic(_tree: SceneTree) -> String:
	var a := _sim("hole_09").run_shot(_sim("hole_09").geom.tee, 7.0, 0.9, 33)
	var b := _sim("hole_09").run_shot(_sim("hole_09").geom.tee, 7.0, 0.9, 33)
	return "" if a.pos == b.pos and a.ticks == b.ticks else "%s ≠ %s" % [str(a), str(b)]


## Voda: +1 udarec, krogla nazaj na mesto pred udarcem (z mostu na luknji 8).
func test_water_penalty_returns(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_08")
	await tree.physics_frame
	var kinds: Array = []
	s.game_event.connect(func(kind: String, _d: Dictionary) -> void: kinds.append(kind))
	var start := s.ball().sim.pos
	var hit := false
	for a: float in [8.0, -8.0, 9.0, -9.0]:
		s.prepare_shot(start, 0)
		kinds.clear()
		s.shoot(a, 0.8)
		await TestUtil.settle(tree, s)
		if kinds.has("water"):
			hit = true
			break
	if not hit:
		return "noben udarec ni končal v vodi (%s)" % str(kinds)
	var d: Dictionary = s.pdata[0]
	if int(d.strokes) != 2 or int(d.penalties) != 1:
		return "udarci %d, kazni %d (pričakovano 2 in 1)" % [d.strokes, d.penalties]
	if s.ball().sim.pos.distance_to(start) > 0.05:
		return "krogla ni nazaj na mestu pred udarcem: %s" % str(s.ball().sim.pos)
	return ""


## Izven igrišča: kazen in vrnitev (krogla »vržena« čez rob z višine).
func test_out_of_bounds(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_01")
	await tree.physics_frame
	var start := s.ball().sim.pos
	var kinds: Array = []
	s.game_event.connect(func(kind: String, _d: Dictionary) -> void: kinds.append(kind))
	s.shoot(0.0, 0.1)
	s.ball().sim.pos = Vector3(start.x + 40.0, 3.0, start.z)
	await TestUtil.settle(tree, s)
	if not kinds.has("out"):
		return "ni dogodka »out« (%s)" % str(kinds)
	if s.ball().sim.pos.distance_to(start) > 0.05:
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
		s.shoot(180.0, 0.15)   # nazaj v rob ob tee-ju: nikoli v luknjo
		await TestUtil.settle(tree, s)
	if finished.is_empty():
		return "luknja se ni končala (udarci %d)" % s.pdata[0].strokes
	var r: Dictionary = finished[0][0]
	if int(r.strokes) != cap or not bool(r.capped) or bool(r.holed):
		return "izid %s (pričakovano %d udarcev, capped)" % [str(r), cap]
	return ""


## Pretek časa: krogla gre na zadnje varno mesto in udarec se konča.
func test_timeout_safe_spot(tree: SceneTree) -> String:
	var s := TestUtil.session_for(tree.root, "hole_01")
	await tree.physics_frame
	var kinds: Array = []
	s.game_event.connect(func(kind: String, _d: Dictionary) -> void: kinds.append(kind))
	s.shoot(0.0, 0.3)
	# Umetno: krogla »kroži« (vsak korak dobi hitrost), dokler ne poteče čas.
	var n := 0
	while s.state == "roll" and n < 30 * GolfSession.TPS:
		s.ball().sim.vel = Vector3(cos(n * 0.05), 0, sin(n * 0.05)) * 1.5
		await tree.physics_frame
		n += 1
	if not kinds.has("timeout"):
		return "ni preteka časa (stanje %s po %d korakih)" % [s.state, n]
	if n < int(s.tuning.shot_timeout * GolfSession.TPS) - 2:
		return "pretek prezgodaj (%d)" % n
	if not s.hole.is_course_cell(s.ball().sim.pos):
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
