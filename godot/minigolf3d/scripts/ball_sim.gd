class_name BallSim
extends RefCounted

## Fizika krogle (brez Godotovega fizikalnega pogona): toga krogla z vrtenjem na CourseGeom.
##  • stik = odbojni sunek + Coulombovo trenje na točki stika → zdrs preide v kotaljenje, vrtenje ostane po odboju;
##  • kotalni upor po podlagi, težnost deluje na pobočjih in kotanjah;
##  • luknja je prava odprtina z robom: počasna krogla pade, hitra jo preleti, krogla ob robu se zavrti okoli njega;
##  • korak 1/120 s se pri hitri krogli razdeli, zato nič ne »predre« roba.
## Izid je odvisen samo od začetnega stanja in časa luknje, zato so rešitve in posnetki ponovljivi.

const DT := 1.0 / 120.0

var geom: CourseGeom
var tuning: GolfTuning
var pos := Vector3.ZERO
var vel := Vector3.ZERO
var spin := Vector3.ZERO            # kotna hitrost (rad/s)
var gravity := 16.0
var wind := Vector3.ZERO
var ice_everywhere := false
var with_movers := true             # pomoč pri merjenju ne napoveduje mlina in drsnikov

var grounded := true
var ground_normal := Vector3.UP
var surface := "trava"
var in_cup := false
var slow_ticks := 0
var shot_ticks := 0
## Dogodki zadnjega koraka: [vrsta, hitrost, normala]; vrsta: rob, odbijac, blok, mlin, drsnik, tla, rob_luknje
var events: Array = []

var _last_hit := {}
var _air_ticks := 0


func setup(g: CourseGeom, t: GolfTuning) -> void:
	geom = g
	tuning = t
	gravity = t.gravity


func place(p: Vector3) -> void:
	pos = p
	vel = Vector3.ZERO
	spin = Vector3.ZERO
	grounded = true
	in_cup = false
	slow_ticks = 0
	shot_ticks = 0
	_air_ticks = 0
	_last_hit.clear()
	events.clear()


func launch(v: Vector3) -> void:
	var r := tuning.ball_radius
	var n := geom.normal_at(pos.x, pos.z)
	vel = (v - n * v.dot(n)).normalized() * v.length()
	spin = n.cross(vel) / r
	slow_ticks = 0
	shot_ticks = 0
	in_cup = false


static func shot_velocity(angle_deg: float, power: float, t: GolfTuning) -> Vector3:
	var a := deg_to_rad(angle_deg)
	return Vector3(sin(a), 0, -cos(a)) * clampf(power, 0.0, 1.0) * t.max_shot_speed


## En korak (1/120 s) ob času luknje `t`.
func step(t: float) -> void:
	events.clear()
	shot_ticks += 1
	var sp := vel.length()
	surface = "led" if ice_everywhere else geom.surface_at(pos.x, pos.z)
	var n := clampi(ceili(sp * DT / 0.05), 1, 4)
	var h := DT / n
	for i in n:
		_substep(h, t - DT + h * (i + 1))
	if grounded:
		if _air_ticks > 12:
			events.append(["tla", sp, Vector3.UP])
		_air_ticks = 0
	else:
		_air_ticks += 1
	if vel.length() < tuning.stop_speed and grounded:
		slow_ticks += 1
	else:
		slow_ticks = 0


## "roll" | "stop" | "sunk" | "water" | "out" | "timeout"
func status() -> String:
	if in_cup:
		return "sunk"
	if not grounded:
		var hz := geom.hazard_at(pos)
		if hz != "":
			return hz
	if slow_ticks >= int(tuning.stop_time * 120.0):
		return "stop"
	if shot_ticks > int(tuning.shot_timeout * 120.0):
		return "timeout"
	return "roll"


func _substep(h: float, t: float) -> void:
	var r := tuning.ball_radius
	vel.y -= gravity * h
	if wind != Vector3.ZERO and not in_cup and vel.length_squared() > 0.01:
		vel += wind * h
	pos += vel * h
	var k := CourseGeom.cell_of(pos.x, pos.z)
	var c: CourseGeom.Cell = geom.cells.get(k)
	grounded = false
	if c != null:
		_floor(c, r, h)
	if in_cup:
		return
	for w in geom.walls_near(k):
		_wall(w, r)
	for b in geom.boxes:
		if b.period > 0.0 and not with_movers:
			continue
		_box(b, geom.box_center(b, t), Basis(Vector3.UP, b.yaw), b.half, geom.box_velocity(b, t), b.e, b.kind, r)
	if with_movers:
		for m in geom.mills:
			_mill(m, t, r)


func _floor(c: CourseGeom.Cell, r: float, h: float) -> void:
	var cup := geom.cup
	var dx := pos.x - cup.x
	var dz := pos.z - cup.z
	var d2 := dx * dx + dz * dz
	var cr := geom.cup_radius
	if d2 < cr * cr:
		_cup(sqrt(d2), dx, dz, cr, r)
		return
	var s := geom.sample_in(c, pos.x, pos.z)
	var n := Vector3(-s.y, 1.0, -s.z).normalized()
	var dist := (pos.y - s.x) * n.y
	if dist > r + 0.012 or dist < -0.35:
		return
	ground_normal = n
	var mu := tuning.slide_grass
	var roll := tuning.roll_grass
	var e := tuning.floor_bounce
	if surface == "pesek":
		mu = tuning.slide_sand
		roll = tuning.roll_sand
		e = 0.05
	elif surface == "led":
		mu = tuning.slide_ice
		roll = tuning.roll_ice
	if dist < r:
		_contact(n, r - dist, r, e, mu, Vector3.ZERO, 0.9)
	grounded = true
	# Pospeševalna proga
	for b in geom.boosts:
		var l := Vector2(pos.x, pos.z) - b.c
		if absf(l.dot(b.dir)) < b.half.y and absf(l.dot(Vector2(-b.dir.y, b.dir.x))) < b.half.x:
			var along := vel.x * b.dir.x + vel.z * b.dir.y
			if along < tuning.boost_speed:
				vel += Vector3(b.dir.x, 0, b.dir.y) * tuning.boost_accel * h
				spin = n.cross(vel) / r
	# Kotalni upor: zmanjša hitrost in vrtenje hkrati (na položnem pobočju kroglo tudi zadrži).
	var vn := n * vel.dot(n)
	var vt := vel - vn
	var sp := vt.length()
	var dec := (roll * gravity * n.y + tuning.drag * sp) * h
	var f := maxf(0.0, sp - dec) / sp if sp > 1e-6 else 0.0
	vel = vt * f + vn
	var sn := n * spin.dot(n)
	spin = (spin - sn) * f + sn * maxf(0.0, 1.0 - 2.5 * h)


func _cup(d: float, dx: float, dz: float, cr: float, r: float) -> void:
	var cup := geom.cup
	var out := Vector3(dx, 0, dz) / d if d > 1e-5 else Vector3.RIGHT
	if pos.y < cup.y:
		# V luknji: stena in dno.
		if d > cr - r:
			_contact(-out, d - (cr - r), r, 0.35, 0.2, Vector3.ZERO, 0.3)
		var bottom := cup.y - CourseGeom.CUP_DEPTH + r
		if pos.y < bottom:
			_contact(Vector3.UP, bottom - pos.y, r, 0.35, 0.4, Vector3.ZERO, 0.3)
			grounded = true
		if pos.y < cup.y - r * 0.35:
			in_cup = true
		if in_cup:
			vel *= 0.998
		return
	var edge := Vector3(cup.x, cup.y, cup.z) + out * cr
	var n := pos - edge
	var l := n.length()
	if l < r and l > 1e-5:
		n /= l
		var v := -vel.dot(n)
		_contact(n, r - l, r, 0.3, 0.25, Vector3.ZERO, 0.5)
		if v > 0.8:
			_event("rob_luknje", v, n, 20)


func _wall(w: CourseGeom.Wall, r: float) -> void:
	var p := Vector2(pos.x, pos.z)
	if p.x < w.lo.x or p.y < w.lo.y or p.x > w.hi.x or p.y > w.hi.y:
		return
	var q := CourseGeom.closest_on(w, p)
	var off := p - q
	var d := off.length()
	if d > w.hw + r:
		return
	var top := geom.wall_top(w, q)
	if pos.y > top + r:
		return
	var dir := off / d if d > 1e-6 else Vector2(vel.x, vel.z).normalized() * -1.0
	var n: Vector3
	var depth: float
	if pos.y <= top:
		n = Vector3(dir.x, 0, dir.y)
		depth = w.hw + r - d
	else:
		var e := q + dir * minf(d, w.hw)
		n = pos - Vector3(e.x, top, e.y)
		var l := n.length()
		if l >= r or l < 1e-6:
			return
		n /= l
		depth = r - l
		if n.y > 0.8:
			grounded = true
			ground_normal = n
	var into := -vel.dot(n)
	_contact(n, depth, r, w.e, w.mu, Vector3.ZERO, 0.25)
	if w.kick > 0.0 and into > 0.15:
		vel += n * w.kick
	if w.kind != "prepad" and into > 0.12 and absf(n.y) < 0.5:
		_event("odbijac" if w.kick > 0.0 else "rob", into, n, 10)


func _box(_b, center: Vector3, basis: Basis, half: Vector3, vs: Vector3, e: float, kind: String, r: float) -> void:
	var rel := pos - center
	if absf(rel.y) > half.length() + r or rel.length_squared() > pow(half.length() + r, 2.0):
		return
	var l := rel * basis                     # v lokalne osi (transponirana matrika)
	var q := l.clamp(-half, half)
	var n := l - q
	var d := n.length()
	var depth: float
	if d > r:
		return
	if d > 1e-5:
		n /= d
		depth = r - d
	else:
		# Središče v škatli: izrini po najkrajši vodoravni poti.
		var ex := half.x - absf(l.x)
		var ez := half.z - absf(l.z)
		n = Vector3(signf(l.x), 0, 0) if ex < ez else Vector3(0, 0, signf(l.z))
		depth = minf(ex, ez) + r
	n = basis * n
	if n.y > 0.8:
		grounded = true
		ground_normal = n
	var into := -(vel - vs).dot(n)
	_contact(n, depth, r, e, 0.15, vs, 0.25)
	if into > 0.12 and absf(n.y) < 0.6:
		_event(kind, into, n, 12)


func _mill(m: CourseGeom.Mill, t: float, r: float) -> void:
	var rot := Basis(Vector3.UP, m.yaw)
	var hub := m.pos + rot * Vector3(0, CourseGeom.MILL_HUB_Y, CourseGeom.MILL_HUB_Z)
	var l := (pos - hub) * rot
	if absf(l.z) > CourseGeom.MILL_BLADE_HT + r or l.length_squared() > pow(CourseGeom.MILL_BLADE_LEN + r, 2.0):
		return
	var a := geom.mill_angle(m, t)
	var om := rot * Vector3(0, 0, TAU / m.period * geom.mill_speed)
	var half := Vector3(CourseGeom.MILL_BLADE_HW, CourseGeom.MILL_BLADE_LEN * 0.5, CourseGeom.MILL_BLADE_HT)
	for i in 4:
		var b := rot * Basis(Vector3.BACK, a + i * PI * 0.5)
		var center := hub + b.y * half.y
		_box(null, center, b, half, om.cross(pos - hub), 0.55, "krilo", r)


## Sunek v stiku: normala n, prodor depth, prožnost e (nad pragom hitrosti thr), trenje mu, hitrost podlage vs.
func _contact(n: Vector3, depth: float, r: float, e: float, mu: float, vs: Vector3, thr: float) -> void:
	pos += n * depth
	var vn := (vel - vs).dot(n)
	if vn >= 0.0:
		return
	var jn := -vn * (1.0 + (e if vn < -thr else 0.0))
	vel += n * jn
	var slip := vel - vs - spin.cross(n) * r
	slip -= n * slip.dot(n)
	var s := slip.length()
	if s > 1e-6:
		var j := minf(mu * jn, s * 2.0 / 7.0)
		var dir := slip / s
		vel -= dir * j
		spin += n.cross(dir) * (2.5 * j / r)


func _event(kind: String, speed: float, n: Vector3, gap: int) -> void:
	if shot_ticks - int(_last_hit.get(kind, -999)) > gap:
		events.append([kind, speed, n])
	_last_hit[kind] = shot_ticks


## Odigra cel udarec brez izrisa (reševalec, testi). Vrne { status, pos, ticks, bounces }.
func run_shot(from: Vector3, angle_deg: float, power: float, start_tick: int) -> Dictionary:
	place(from)
	launch(shot_velocity(angle_deg, power, tuning))
	var bounces := 0
	var st := "roll"
	var tick := start_tick
	while st == "roll":
		tick += 1
		step(tick * DT)
		for ev: Array in events:
			if ev[0] != "tla" and ev[0] != "rob_luknje":
				bounces += 1
		st = status()
	return { "status": st, "pos": pos, "ticks": tick - start_tick, "bounces": bounces }
