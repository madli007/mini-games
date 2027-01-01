extends SceneTree

## Reševalec lukenj: poišče referenčno rešitev (seznam { angle, power[, phase] }), ki pride v luknjo v ≤ par udarcih.
## Iskanje v snopu po udarcih neposredno z BallSim (brez prizora in fizikalnih sličic), v nekaj nitih.
##
##   godot --headless --path . --script res://tools/solve_holes.gd -- [--niti 4] hole_03 [hole_04 …]
## Izid: .godot/solution_<id>.json; tools/godot-export.ps1 -Solve jih združi v holes/solutions.json.

const BEAM := 5
const DOVOLJ := 60     # toliko zadetkov zadošča za izbiro najbolj robustnega

var threads := 4
var _jobs: Array = []
var _res: Array = []
var _hole: GolfHole
var _tuning: GolfTuning


func _init() -> void:
	call_deferred(&"_run")


func _run() -> void:
	seed(7)
	_tuning = load("res://resources/golf_tuning.tres") as GolfTuning
	var ids := Array(OS.get_cmdline_user_args())
	var ni := ids.find("--niti")
	if ni >= 0:
		threads = int(ids[ni + 1])
		ids.remove_at(ni)
		ids.remove_at(ni)
	for id: String in ids:
		var t0 := Time.get_ticks_msec()
		_hole = (load("res://holes/%s.tscn" % id) as PackedScene).instantiate() as GolfHole
		_hole.build_geom(_tuning)
		var sol := _solve(id)
		var f := FileAccess.open("res://.godot/solution_%s.json" % id, FileAccess.WRITE)
		f.store_string(JSON.stringify(sol, "  "))
		f.close()
		print("REŠITEV %s: %s (%.1f s)" % [id, JSON.stringify(sol), (Time.get_ticks_msec() - t0) / 1000.0])
		_hole.free()
	quit(0)


func _one(i: int) -> void:
	var j: Dictionary = _jobs[i]
	var s := BallSim.new()
	s.setup(_hole.geom, _tuning)
	_res[i] = s.run_shot(j.pos, j.angle, j.power, j.tick)


func _evaluate(jobs: Array) -> Array:
	_jobs = jobs
	_res = []
	_res.resize(jobs.size())
	var t := WorkerThreadPool.add_group_task(_one, jobs.size(), threads)
	WorkerThreadPool.wait_for_group_task_completion(t)
	return _res


## Preostanek poti: projekcija na lomljenko od tee do luknje.
func _route_dist(p: Vector3) -> float:
	var pts := _hole.route_points()
	var total := 0.0
	for i in pts.size() - 1:
		total += Vector2(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z).length()
	var best := 1e9
	var acc := 0.0
	var p2 := Vector2(p.x, p.z)
	for i in pts.size() - 1:
		var a := Vector2(pts[i].x, pts[i].z)
		var ab := Vector2(pts[i + 1].x, pts[i + 1].z) - a
		var t := clampf((p2 - a).dot(ab) / maxf(1e-6, ab.length_squared()), 0.0, 1.0)
		best = minf(best, total - acc - ab.length() * t + p2.distance_to(a + ab * t) * 1.5)
		acc += ab.length()
	return best


func _job(pos: Vector3, tick: int, angle: float, power: float) -> Dictionary:
	return { "pos": pos, "tick": tick, "angle": snappedf(angle, 0.01), "power": snappedf(power, 0.0001) }


func _step(job: Dictionary, cycle: int) -> Dictionary:
	var st := { "angle": job.angle, "power": job.power }
	if cycle > 0:
		st["phase"] = int(job.tick) % cycle
	return st


func _solve(id: String) -> Dictionary:
	var cycle := _hole.geom.cycle_ticks(120)
	var phases: Array = [0]
	if cycle > 0:
		phases = [0, cycle / 4, cycle / 2, cycle * 3 / 4]
	var beam: Array = [{ "pos": _hole.geom.tee, "seq": [] }]
	for stroke in _hole.par:
		var cands: Array = []
		var holed: Array = []
		for node: Dictionary in beam:
			if holed.size() >= DOVOLJ:
				break
			var jobs: Array = []
			for ph: int in phases:
				for ai in 72:
					for pi in 12:
						jobs.append(_job(node.pos, ph, -180.0 + ai * 5.0, 0.1 + pi * 0.08))
				# Natančneje v smeri luknje
				var to: Vector3 = _hole.geom.cup - node.pos
				for ai in 31:
					for pi in 12:
						jobs.append(_job(node.pos, ph, rad_to_deg(atan2(to.x, -to.z)) - 15.0 + ai, 0.06 + pi * 0.075))
			var res := _evaluate(jobs)
			for i in jobs.size():
				var r: Dictionary = res[i]
				var it := { "seq": node.seq + [_step(jobs[i], cycle)], "pos": r.pos, "job": jobs[i] }
				if r.status == "sunk":
					holed.append(it)
				elif r.status == "stop":
					it["dist"] = _route_dist(r.pos)
					cands.append(it)
		print("  %s udarec %d: obstalo %d, v luknji %d" % [id, stroke + 1, cands.size(), holed.size()])
		if not holed.is_empty():
			var best := _most_robust(holed)
			return { "hole": id, "par": _hole.par, "strokes": best.seq.size(), "shots": best.seq, "robust": best.robust, "holed": holed.size() }
		cands.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.dist < b.dist)
		beam = []
		for c: Dictionary in cands:
			if beam.all(func(n: Dictionary) -> bool: return (n.pos as Vector3).distance_to(c.pos) > 1.2):
				beam.append(c)
				if beam.size() >= BEAM:
					break
	return { "hole": id, "par": _hole.par, "error": "ni rešitve" }


## Zadetek, pri katerem pade tudi največ od 8 sosednjih udarcev (±0,6°, ±0,012 moči).
func _most_robust(holed: Array) -> Dictionary:
	holed.shuffle()
	var take := holed.slice(0, 60)
	var jobs: Array = []
	for c: Dictionary in take:
		for da: float in [-0.6, 0.0, 0.6]:
			for dp: float in [-0.012, 0.0, 0.012]:
				if da != 0.0 or dp != 0.0:
					jobs.append(_job(c.job.pos, c.job.tick, c.job.angle + da, c.job.power + dp))
	var res := _evaluate(jobs)
	var best: Dictionary = take[0]
	best["robust"] = -1
	for i in take.size():
		var n := 0
		for k in 8:
			n += int(res[i * 8 + k].status == "sunk")
		if n > int(best.robust):
			best = take[i]
			best["robust"] = n
	return best


## Odigra rešitev v seji (tako kot bot v igri). Vrne true, če je luknja v ≤ par udarcih.
static func replay(tree: SceneTree, s: GolfSession, seq: Array, cycle: int) -> bool:
	for st: Dictionary in seq:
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
		while s.state in ["roll", "sink", "penalty"] and n < 4000:
			await tree.physics_frame
			n += 1
		if s.pdata[0].holed:
			return int(s.pdata[0].strokes) <= s.hole.par
	return false
