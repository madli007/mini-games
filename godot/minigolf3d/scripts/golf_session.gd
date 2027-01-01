class_name GolfSession
extends Node3D

## Pravila igre na eni luknji: igralci, udarci, ustavitev, luknja, kazni, največ udarcev.
## Brez vnosa, kamere in zvoka — te poslušajo signale. Isti razred uporabljajo igra, testi in reševalec.
##
## Čas luknje je števec fizikalnih korakov `tick` (120/s). Krila mlinov so odvisna le od njega.

signal turn_started(player: int)
signal shot_taken(player: int, strokes: int)
signal player_holed(result: Dictionary)
signal hole_finished(results: Array)
## kind: bounce, mill, mill_pass, land, lip, rim, near, sink, water, out, timeout, capped, sand, stop
signal game_event(kind: String, data: Dictionary)

const TPS := 120
const GHOST_EVERY := 12          # 10 vzorcev na sekundo
const SINK_TICKS := 54
const PENALTY_TICKS := 70
const BALL_COLORS := [Color(0.95, 0.25, 0.22), Color(0.2, 0.5, 0.95), Color(0.2, 0.75, 0.35), Color(0.98, 0.78, 0.15)]

var tuning: GolfTuning
var hole: GolfHole
var hole_number: int = 1
var players: Array = []          # [{ name, color }]
var balls: Array[GolfBall] = []
var pdata: Array[Dictionary] = []
var mods: Dictionary = {}
var practice: bool = false
var state: String = "idle"       # idle | aim | roll | sink | penalty | done
var current: int = 0
var tick: int = 0
var paused: bool = false
var record_ghost: bool = true
var visuals: bool = true         # testi in reševalec ne potrebujejo izrisa

var _state_tick: int = 0
var _shot_tick: int = 0
var _lip_said: bool = false
var _min_cup_dist: float = 1e9
var _shot_bounces: int = 0
var _sand_said: bool = false


func _ready() -> void:
	if tuning == null:
		tuning = load("res://resources/golf_tuning.tres") as GolfTuning


## Naloži luknjo. `players`: [{ name, color? }]; `mods`: { ice, lowGravity, wind (stopinje), smallCup, fastMills, practice }.
func load_hole(scene: PackedScene, number: int, player_list: Array, mod: Dictionary = {}) -> void:
	if tuning == null:
		tuning = load("res://resources/golf_tuning.tres") as GolfTuning
	clear()
	hole_number = number
	mods = mod
	practice = bool(mod.get("practice", false))
	players = player_list if not player_list.is_empty() else [{ "name": "Igralec" }]
	hole = scene.instantiate() as GolfHole
	hole.build_geom(tuning)
	if mod.get("smallCup", false):
		hole.geom.cup_radius *= tuning.small_cup_scale
	hole.geom.mill_speed = tuning.fast_mill_scale if mod.get("fastMills", false) else 1.0
	if mod.get("ice", false):
		for k: Vector2i in hole.geom.cells:
			hole.geom.cells[k].surface = "led"
	add_child(hole)
	if visuals:
		hole.build_visuals(number)
	tick = 0
	hole.set_time(0.0)
	for i in players.size():
		var b := GolfBall.new()
		b.name = "Ball%d" % i
		var col: Color = BALL_COLORS[i % BALL_COLORS.size()]
		if players[i].has("color") and typeof(players[i].color) == TYPE_STRING and str(players[i].color).begins_with("#"):
			col = Color.html(players[i].color)
		add_child(b)
		b.setup(tuning, hole, col, i)
		b.sim.ice_everywhere = bool(mod.get("ice", false))
		if mod.get("lowGravity", false):
			b.sim.gravity = tuning.gravity * tuning.low_gravity_scale
		if mod.has("wind") and mod.wind != null:
			var a := deg_to_rad(float(mod.wind))
			b.sim.wind = Vector3(sin(a), 0, -cos(a)) * tuning.wind_accel
		b.place(hole.tee_position + _tee_offset(i))
		b.set_active(false)
		balls.append(b)
		pdata.append({
			"strokes": 0, "penalties": 0, "holed": false, "done": false, "capped": false,
			"pre_shot": hole.tee_position, "safe": [], "bounces_total": 0, "last_bounces": 0,
			"mill_attempts": 0, "mill_passed": false, "mill_first": false, "ghost": [],
		})
	current = 0
	_begin_turn(0)


func clear() -> void:
	for b in balls:
		b.queue_free()
	balls.clear()
	pdata.clear()
	if hole:
		hole.queue_free()
		hole = null
	state = "idle"


func _tee_offset(i: int) -> Vector3:
	# Več krogel na tee: rahlo razmaknjene, aktivna gre na sredino ob začetku poteze.
	if i == 0:
		return Vector3.ZERO
	var side := (i % 2) * 2 - 1
	return Vector3(side * 0.5 * ceil(i / 2.0), 0, 0.45)


func par_cap() -> int:
	return hole.par + tuning.max_over_par


func ball() -> GolfBall:
	return balls[current] if current < balls.size() else null


func can_shoot() -> bool:
	return state == "aim" and not paused


## Smer: stopinje (0 = −z, 90 = +x). Moč: 0–1.
func shoot(angle_deg: float, power: float) -> bool:
	if not can_shoot():
		return false
	power = clampf(power, 0.0, 1.0)
	if power < tuning.min_power:
		return false
	var b := ball()
	var d := pdata[current]
	d.strokes += 1
	d.pre_shot = b.sim.pos
	b.set_active(true)
	b.launch(BallSim.shot_velocity(angle_deg, power, tuning))
	state = "roll"
	_state_tick = tick
	_shot_tick = tick
	_lip_said = false
	_sand_said = false
	_min_cup_dist = 1e9
	_shot_bounces = 0
	d.ghost.append([b.sim.pos])
	d.mill_this_shot = { "near": false, "max_z": -9.0, "passed": false }
	shot_taken.emit(current, d.strokes)
	return true


## Reševalec/testi: krogla igralca 0 na `pos`, čas luknje `at_tick`, stanje »merjenje«.
func prepare_shot(pos: Vector3, at_tick: int, strokes: int = 0) -> void:
	tick = at_tick
	hole.set_time(float(tick) / TPS)
	current = 0
	var d := pdata[0]
	d.strokes = strokes
	d.penalties = 0
	d.holed = false
	d.done = false
	d.capped = false
	d.safe = []
	d.ghost = []
	d.mill_attempts = 0
	d.mill_passed = false
	var b := balls[0]
	b.visible = true
	b.set_active(true)
	b.place(pos)
	state = "aim"


## Vadba: »Ponovi udarec« — krogla nazaj na mesto pred zadnjim udarcem.
func undo_shot() -> bool:
	if not practice or pdata.is_empty():
		return false
	if state != "aim" and state != "roll":
		return false
	var d := pdata[current]
	if d.strokes <= 0:
		return false
	d.strokes -= 1
	ball().place(d.pre_shot)
	state = "aim"
	_state_tick = tick
	turn_started.emit(current)
	return true


func _physics_process(_delta: float) -> void:
	if hole == null or paused:
		return
	step()


## En fizikalni korak pravil (kliče ga _physics_process; testi lahko kličejo tudi neposredno).
func step() -> void:
	tick += 1
	hole.set_time(float(tick) / TPS)
	match state:
		"roll":
			_step_roll()
		"sink":
			_step_sink()
		"penalty":
			if tick - _state_tick >= PENALTY_TICKS:
				_apply_penalty()


func _step_roll() -> void:
	var b := ball()
	var sim := b.sim
	var d := pdata[current]
	b.step(float(tick) / TPS)
	var p := sim.pos
	var sp := b.speed()
	if (tick - _shot_tick) % GHOST_EVERY == 0 and not d.ghost.is_empty():
		d.ghost[-1].append(p)
	for ev: Array in sim.events:
		_on_sim_event(ev, sim)
	_track_mill(p, d)
	var cup := hole.cup_position
	var dh := Vector2(p.x - cup.x, p.z - cup.z).length()
	_min_cup_dist = minf(_min_cup_dist, dh)
	# »Prehitro!«: krogla preleti luknjo.
	if not _lip_said and sp > 3.0 and dh < hole.cup_radius() * 0.8 and p.y > cup.y and p.y < cup.y + 0.5:
		_lip_said = true
		game_event.emit("lip", { "player": current, "speed": sp })
	if sim.surface == "pesek" and not _sand_said and sim.grounded:
		_sand_said = true
		game_event.emit("sand", { "player": current })
	# Varna mesta (za pretek časa)
	if (tick - _shot_tick) % 15 == 0 and sim.grounded and sim.ground_normal.y > 0.995 and hole.is_course_cell(p):
		var safe: Array = d.safe
		safe.append(p)
		if safe.size() > 80:
			safe.pop_front()
	var st := sim.status()
	match st:
		"sunk":
			state = "sink"
			_state_tick = tick
			game_event.emit("sink", { "player": current, "strokes": d.strokes })
		"water", "out":
			state = "penalty"
			_state_tick = tick
			sim.vel = Vector3.ZERO
			if st == "water":
				b.visible = false
			game_event.emit(st, { "player": current, "position": p })
		"stop":
			b.place(p)
			_end_shot("stop")
		"timeout":
			var best: Vector3 = d.pre_shot
			var bd := 1e9
			for q: Vector3 in d.safe:
				var dd := q.distance_to(p)
				if dd < bd:
					bd = dd
					best = q
			b.place(best)
			game_event.emit("timeout", { "player": current })
			_end_shot("timeout")


func _on_sim_event(ev: Array, sim: BallSim) -> void:
	match ev[0]:
		"tla":
			game_event.emit("land", { "player": current, "speed": ev[1], "surface": sim.surface, "position": sim.pos })
		"rob_luknje":
			game_event.emit("rim", { "player": current, "speed": ev[1] })
		"krilo":
			game_event.emit("mill", { "player": current })
		_:
			_shot_bounces += 1
			pdata[current].bounces_total += 1
			game_event.emit("bounce", { "player": current, "speed": ev[1], "surface": sim.surface, "kind": ev[0], "normal": ev[2], "position": sim.pos })


func _track_mill(p: Vector3, d: Dictionary) -> void:
	if hole.geom.mills.is_empty() or not d.has("mill_this_shot"):
		return
	var ms: Dictionary = d.mill_this_shot
	for m in hole.geom.mills:
		var local := (p - m.pos) * Basis(Vector3.UP, m.yaw)
		if absf(local.x) < 2.0 and local.z > -2.0 and local.z < 2.6:
			if not ms.near:
				ms.near = true
				d.mill_attempts += 1
			ms.max_z = maxf(ms.max_z, local.z)
			if ms.max_z > 1.2 and local.z < -1.3 and not ms.passed:
				ms.passed = true
				if not d.mill_passed:
					d.mill_passed = true
					d.mill_first = d.mill_attempts == 1
					game_event.emit("mill_pass", { "player": current, "first": d.mill_first })


## Krogla je v luknji: fizika še malo teče (zaropota po dnu), nato je igralec končal.
func _step_sink() -> void:
	var b := ball()
	var d := pdata[current]
	b.step(float(tick) / TPS)
	if (tick - _shot_tick) % GHOST_EVERY == 0 and not d.ghost.is_empty():
		d.ghost[-1].append(b.sim.pos)
	if tick - _state_tick >= SINK_TICKS:
		b.visible = false
		d.holed = true
		d.done = true
		d.last_bounces = _shot_bounces
		_finish_player(current)
		_next_turn()


func _apply_penalty() -> void:
	var d := pdata[current]
	d.strokes += 1
	d.penalties += 1
	ball().visible = true
	ball().place(d.pre_shot)
	_end_shot("penalty")


func _end_shot(_why: String) -> void:
	var d := pdata[current]
	d.last_bounces = _shot_bounces
	if not d.holed and _min_cup_dist < hole.cup_radius() * 1.6 and _why == "stop":
		game_event.emit("near", { "player": current, "dist": _min_cup_dist })
	if not practice and d.strokes >= par_cap() and not d.holed:
		d.strokes = par_cap()
		d.capped = true
		d.done = true
		game_event.emit("capped", { "player": current })
		balls[current].visible = false
		_finish_player(current)
	game_event.emit("stop", { "player": current })
	_next_turn()


func _finish_player(i: int) -> void:
	var res := result_for(i)
	player_holed.emit(res)


func result_for(i: int) -> Dictionary:
	var d := pdata[i]
	return {
		"player": i,
		"hole": hole_number,
		"par": hole.par,
		"strokes": int(d.strokes),
		"penalties": int(d.penalties),
		"ace": bool(d.holed) and int(d.strokes) == 1,
		"holed": bool(d.holed),
		"capped": bool(d.capped),
		"wallBounces": int(d.last_bounces),
		"totalBounces": int(d.bounces_total),
		"mill": { "present": not hole.geom.mills.is_empty(), "passed": bool(d.mill_passed), "firstTry": bool(d.mill_first) },
	}


func _next_turn() -> void:
	var n := players.size()
	for k in range(1, n + 1):
		var j := (current + k) % n
		if not pdata[j].done:
			_begin_turn(j)
			return
	state = "done"
	var all: Array = []
	for i in n:
		all.append(result_for(i))
	hole_finished.emit(all)


func _begin_turn(i: int) -> void:
	for k in balls.size():
		balls[k].set_active(false)
	current = i
	var b := balls[i]
	b.visible = true
	# Na tee (prvi udarec) gre aktivna krogla na sredino tee-ja.
	if pdata[i].strokes == 0:
		b.place(hole.tee_position)
		for k in balls.size():
			if k != i and pdata[k].strokes == 0:
				balls[k].place(hole.tee_position + _tee_offset(k if k != 0 else i))
	b.set_active(true)
	state = "aim"
	_state_tick = tick
	turn_started.emit(i)


## Kot proti luknji (za začetno smer kamere, če luknja nima tee_yaw).
func yaw_to_cup(from: Vector3) -> float:
	var d := hole.cup_position - from
	return rad_to_deg(atan2(d.x, -d.z))


## Ghost trenutne luknje za igralca (stisnjen niz; glej GhostCodec).
func ghost_data(i: int = 0) -> String:
	if i >= pdata.size():
		return ""
	return GhostCodec.encode(pdata[i].ghost, hole.tee_position)


## Perioda gibljivih ovir v korakih (bot čaka na isto fazo kot reševalec).
func mill_phase_ticks() -> int:
	return hole.geom.cycle_ticks(TPS) if hole != null else 0
