extends SceneTree

## Reševalec lukenj: poišče referenčno rešitev (seznam { angle, power[, phase] }), ki pride v luknjo v ≤ par udarcih.
## Mrežno iskanje (grobo, nato fino) v vzporednih fizikalnih svetovih (SubViewport z lastnim World3D),
## z iskanjem v snopu (beam) po udarcih. Na koncu rešitev preveri s celotno ponovitvijo od tee-ja.
##
## Zagon (brez okna, en okvir = en fizikalni korak):
##   godot --headless --fixed-fps 120 --path . --script res://tools/solve_holes.gd -- hole_03 [hole_04 …]
## Izid: .godot/solution_<id>.json; tools/godot-export.ps1 -Solve jih združi v holes/solutions.json.

const WORKERS := 32
const BEAM := 5
const MAX_TICKS := 1700

var _workers: Array = []   # [{ vp, s, busy, job, ticks }]


func _init() -> void:
	call_deferred(&"_run")


func _run() -> void:
	var ids := OS.get_cmdline_user_args()
	for id in ids:
		var t0 := Time.get_ticks_msec()
		var sol: Dictionary = await _solve(id)
		var f := FileAccess.open("res://.godot/solution_%s.json" % id, FileAccess.WRITE)
		f.store_string(JSON.stringify(sol, "  "))
		f.close()
		print("REŠITEV %s: %s (%.1f s)" % [id, JSON.stringify(sol), (Time.get_ticks_msec() - t0) / 1000.0])
		_free_workers()
	quit(0)


func _make_workers(id: String) -> void:
	var scene := load("res://holes/%s.tscn" % id) as PackedScene
	for i in WORKERS:
		var vp := SubViewport.new()
		vp.own_world_3d = true
		vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
		vp.size = Vector2i(8, 8)
		root.add_child(vp)
		var s := GolfSession.new()
		s.record_ghost = false
		vp.add_child(s)
		s.load_hole(scene, 1, [{ "name": "bot" }])
		_workers.append({ "vp": vp, "s": s, "busy": false, "job": null, "ticks": 0 })


func _free_workers() -> void:
	for w in _workers:
		(w.vp as Node).queue_free()
	_workers.clear()


## Oceni seznam udarcev [{pos, tick, angle, power, strokes}] in vrne izide v istem vrstnem redu.
func _evaluate(jobs: Array) -> Array:
	var results: Array = []
	results.resize(jobs.size())
	var next := 0
	var pending := 0
	while next < jobs.size() or pending > 0:
		for w in _workers:
			if not w.busy and next < jobs.size():
				var j: Dictionary = jobs[next]
				var s: GolfSession = w.s
				s.prepare_shot(j.pos, j.tick, j.get("strokes", 0))
				s.shoot(j.angle, j.power)
				w.busy = true
				w.job = next
				w.ticks = 0
				next += 1
				pending += 1
		await physics_frame
		for w in _workers:
			if not w.busy:
				continue
			w.ticks += 1
			var s: GolfSession = w.s
			var st := s.state
			if st == "roll" or st == "sink" or st == "penalty":
				if w.ticks < MAX_TICKS:
					continue
			var d: Dictionary = s.pdata[0]
			var pen := int(d.penalties) > 0 or st == "roll"
			results[w.job] = {
				"holed": bool(d.holed), "pos": s.balls[0].global_position, "penalty": pen,
				"bounces": int(d.last_bounces),
			}
			w.busy = false
			pending -= 1
	return results


func _route_dist(h: GolfHole, p: Vector3) -> float:
	# Preostanek poti: projekcija na lomljenko od tee do luknje (preskočimo kote, ki so dlje od 1,2 ploščice).
	var pts := h.route_points()
	var best := 1e9
	var acc := 0.0
	var lens: Array = []
	for i in range(pts.size() - 1):
		lens.append(Vector2(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z).length())
	var total := 0.0
	for l in lens:
		total += l
	var p2 := Vector2(p.x, p.z)
	for i in range(pts.size() - 1):
		var a := Vector2(pts[i].x, pts[i].z)
		var b := Vector2(pts[i + 1].x, pts[i + 1].z)
		var ab := b - a
		var t := clampf((p2 - a).dot(ab) / maxf(1e-6, ab.length_squared()), 0.0, 1.0)
		var q := a + ab * t
		var off := p2.distance_to(q)
		var remain: float = total - acc - float(lens[i]) * t
		var score: float = remain + off * 2.0
		if off < h.tuning.world_scale * 0.75:
			best = minf(best, score)
		acc += float(lens[i])
	if best > 1e8:
		best = p2.distance_to(Vector2(h.cup_position.x, h.cup_position.z)) * 3.0
	return best


func _solve(id: String) -> Dictionary:
	_make_workers(id)
	var s0: GolfSession = _workers[0].s
	var h := s0.hole
	var par := h.par
	var cycle := s0.mill_phase_ticks()
	var phases: Array = [0]
	if cycle > 0:
		phases = []
		for k in 4:
			phases.append(int(k * cycle / 4.0))
	# Snop: [{ pos, seq }]
	var beam: Array = [{ "pos": h.tee_position, "seq": [] }]
	var fallback: Dictionary = {}   # najboljša preverjena rešitev, če nobena ni dovolj robustna
	for stroke in par:
		var cands: Array = []   # { seq, pos, dist, holed }
		for node in beam:
			var jobs: Array = []
			for ph in phases:
				for ai in 90:
					var ang := -180.0 + ai * 4.0
					for pi in 15:
						var pw := 0.08 + pi * 0.064
						jobs.append({ "pos": node.pos, "tick": ph, "angle": ang, "power": pw, "strokes": stroke })
			var res := await _evaluate(jobs)
			for i in jobs.size():
				var r: Dictionary = res[i]
				if r.penalty:
					continue
				cands.append({ "seq": node.seq + [_step(jobs[i], cycle)], "pos": r.pos, "holed": r.holed,
					"dist": 0.0 if r.holed else _route_dist(h, r.pos), "job": jobs[i] })
		# Luknja najdena? Poišči najbolj robustno (sosedi tudi zadenejo) in preveri s ponovitvijo.
		var holed := cands.filter(func(c): return c.holed)
		print("  %s udarec %d: kandidatov %d, v luknji %d" % [id, stroke + 1, cands.size(), holed.size()])
		if not holed.is_empty():
			var robust := await _pick_robust(holed, cycle)
			var tried := 0
			for c in robust:
				tried += 1
				if await _verify(id, c.seq, cycle):
					print("  preverjeno v %d. poskusu (robustnost %d)" % [tried, c.robust])
					var out := { "hole": id, "par": par, "strokes": c.seq.size(), "shots": c.seq, "robust": c.robust }
					if int(c.robust) >= 5:
						return out
					if fallback.is_empty() or int(c.robust) > int(fallback.robust):
						fallback = out
					break
		if stroke == par - 1:
			break
		# Fino iskanje okoli najboljših, ki niso v luknji (le pri zadnjih udarcih bi pomagalo zadeti)
		cands.sort_custom(func(a, b): return a.dist < b.dist)
		var nb: Array = []
		for c in cands:
			var far := true
			for n in nb:
				if (n.pos as Vector3).distance_to(c.pos) < 1.2:
					far = false
					break
			if far:
				nb.append(c)
			if nb.size() >= BEAM:
				break
		# Pravi položaj izhodišča = ponovitev od tee-ja (tako kot bot v igri); na klancih se rahlo razlikuje.
		var real: Array = []
		for c in nb:
			var rp = await _replay_pos(id, c.seq, cycle)
			if rp != null:
				c.pos = rp
				real.append(c)
		beam = real
		# Zadnji udarec pred parom: poskusi fino iskanje proti luknji iz vsakega izhodišča.
	# Fino iskanje na zadnjem udarcu iz najboljših izhodišč
	for node in beam:
		if int(fallback.get("robust", -1)) >= 5:
			break
		var fine := await _fine_search(id, node, par - 1, cycle, phases)
		if not fine.is_empty() and int(fine.get("robust", 0)) > int(fallback.get("robust", -1)):
			fallback = fine
	if not fallback.is_empty():
		return fallback
	return { "hole": id, "par": par, "error": "ni rešitve" }


func _fine_search(id: String, node: Dictionary, stroke: int, cycle: int, phases: Array) -> Dictionary:
	var h: GolfHole = _workers[0].s.hole
	var jobs: Array = []
	var to := h.cup_position - (node.pos as Vector3)
	var base := rad_to_deg(atan2(to.x, -to.z))
	for ph in phases:
		for ai in 81:
			for pi in 30:
				jobs.append({ "pos": node.pos, "tick": ph, "angle": base - 20.0 + ai * 0.5, "power": 0.05 + pi * 0.032, "strokes": stroke })
	var res := await _evaluate(jobs)
	var holed: Array = []
	for i in jobs.size():
		if res[i].holed:
			holed.append({ "seq": node.seq + [_step(jobs[i], cycle)], "job": jobs[i] })
	print("  %s fino: v luknji %d" % [id, holed.size()])
	if holed.is_empty():
		return {}
	var robust := await _pick_robust(holed, cycle)
	for c in robust:
		if await _verify(id, c.seq, cycle):
			return { "hole": id, "par": h.par, "strokes": c.seq.size(), "shots": c.seq, "robust": c.robust }
	return {}


func _step(job: Dictionary, cycle: int) -> Dictionary:
	var st := { "angle": snappedf(job.angle, 0.01), "power": snappedf(job.power, 0.0001) }
	if cycle > 0:
		st["phase"] = int(job.tick) % cycle
	return st


## Uredi zadetke po robustnosti: koliko sosedov (±0,6°, ±0,012 moči) tudi zadene.
func _pick_robust(holed: Array, cycle: int) -> Array:
	var take: Array = holed.slice(0, 40)
	var jobs: Array = []
	for c in take:
		var j: Dictionary = c.job
		for da in [-0.6, 0.0, 0.6]:
			for dp in [-0.012, 0.0, 0.012]:
				if da == 0.0 and dp == 0.0:
					continue
				jobs.append({ "pos": j.pos, "tick": j.tick, "angle": j.angle + da, "power": j.power + dp, "strokes": j.strokes })
	var res := await _evaluate(jobs)
	for i in take.size():
		var n := 0
		for k in 8:
			if res[i * 8 + k].holed:
				n += 1
		take[i]["robust"] = n
	take.sort_custom(func(a, b): return a.robust > b.robust)
	print("  robustnost najboljših: %s" % str(take.slice(0, 5).map(func(c): return c.robust)))
	return take.slice(0, 24)


## Položaj krogle po ponovitvi udarcev od tee-ja (null = kazen, luknja ali ni mirovanja).
func _replay_pos(id: String, seq: Array, cycle: int):
	var vp := SubViewport.new()
	vp.own_world_3d = true
	vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
	root.add_child(vp)
	var s := GolfSession.new()
	s.record_ghost = false
	vp.add_child(s)
	s.load_hole(load("res://holes/%s.tscn" % id) as PackedScene, 1, [{ "name": "bot" }])
	var out = null
	var ok := true
	for st in seq:
		var guard := 0
		while s.state != "aim" and guard < 4000:
			await physics_frame
			guard += 1
		if s.state != "aim":
			ok = false
			break
		if cycle > 0 and st.has("phase"):
			while s.tick % cycle != int(st.phase):
				await physics_frame
		var pen := int(s.pdata[0].penalties)
		s.shoot(float(st.angle), float(st.power))
		var n := 0
		while (s.state == "roll" or s.state == "sink" or s.state == "penalty") and n < 4000:
			await physics_frame
			n += 1
		if s.pdata[0].holed or int(s.pdata[0].penalties) != pen:
			ok = false
			break
	if ok and s.state == "aim":
		out = s.ball().global_position
	vp.queue_free()
	return out


## Celotna ponovitev od tee-ja v svežem svetu (tako kot bot v igri).
func _verify(id: String, seq: Array, cycle: int) -> bool:
	var vp := SubViewport.new()
	vp.own_world_3d = true
	vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
	root.add_child(vp)
	var s := GolfSession.new()
	vp.add_child(s)
	s.load_hole(load("res://holes/%s.tscn" % id) as PackedScene, 1, [{ "name": "bot" }])
	var ok := await replay(self, s, seq, cycle)
	vp.queue_free()
	return ok


## Odigra rešitev v seji (uporablja jo tudi test). Vrne true, če je luknja v ≤ par udarcih.
static func replay(tree: SceneTree, s: GolfSession, seq: Array, cycle: int) -> bool:
	for st in seq:
		var guard := 0
		while s.state != "aim" and guard < 4000:
			await tree.physics_frame
			guard += 1
		if s.state != "aim":
			return false
		if cycle > 0 and st.has("phase"):
			while s.tick % cycle != int(st.phase):
				await tree.physics_frame
		s.shoot(float(st.angle), float(st.power))
		var n := 0
		while (s.state == "roll" or s.state == "sink" or s.state == "penalty") and n < 4000:
			await tree.physics_frame
			n += 1
		if s.pdata[0].holed:
			return int(s.pdata[0].strokes) <= s.hole.par
	return false
