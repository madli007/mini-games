class_name CourseGeom
extends RefCounted

## Geometrija luknje brez vozlišč: višina tal, robovi, ovire, luknja, voda. En vir za fiziko (BallSim),
## izris (CourseBuilder), pomoč pri merjenju in reševalca, zato se slika in trki vedno ujemajo.
##
## Enote: metri; celica mreže je CELL × CELL. V zapisu luknje so položaji v celicah (−z je naprej), dolžine v metrih.
##
## `celice`:  "<x|x0:x1> <z|z0:z1> [y=<višina>] [r=<polmer vogala>] [s=pesek|led] [klanec=<n|e|s|w>:<dvig>] [skok=<smer>:<dvig>]
##             [zid=<strani>] [brez=<strani>]"   zid/brez = vsili oziroma izpusti rob na straneh n, e, s, w
## `voda`:    "<x|x0:x1> <z|z0:z1>"
## `relief`:  "<x> <z> <polmer> <višina>"   gladka vzpetina (ali kotanja, če je višina negativna)
## `ovire`:   steber x z r · greda x1 z1 x2 z2 · blok x z širina globina zasuk · odbijac x z r · mlin x z zasuk ·
##            drsnik x z dx dz širina globina perioda · pospesek x z zasuk dolžina · pesek x z rx rz · led x z rx rz

const CELL := 4.0
const BASE := 0.3              # tla steze nad trato
const RAIL_HW := 0.17          # polovica širine roba
const RAIL_H := 0.3            # višina roba nad tlemi
const WATER_Y := -0.1
const CUP_DEPTH := 0.42
const DIRS := { "n": Vector2i(0, -1), "e": Vector2i(1, 0), "s": Vector2i(0, 1), "w": Vector2i(-1, 0) }

## Mlin (mere v metrih, lokalno: +z je vhod, od koder pride krogla).
const MILL_HUB_Y := 2.15
const MILL_HUB_Z := 1.42
const MILL_BLADE_LEN := 1.98
const MILL_BLADE_HW := 0.2
const MILL_BLADE_HT := 0.05
const MILL_TUNNEL_HW := 0.72
const MILL_HALF := Vector2(1.9, 1.1)     # polovica širine in globine stavbe
const MILL_TUNNEL_H := 1.05


class Cell:
	var c: Vector2i
	var y: float = 0.0
	var r: float = 0.7
	var surface: String = "trava"
	var ramp: String = ""          # "" | klanec | skok
	var dir: Vector2 = Vector2.ZERO
	var rise: float = 0.0
	var zid: String = ""
	var brez: String = ""


class Wall:
	var arc: bool = false
	var a: Vector2
	var b: Vector2
	var center: Vector2
	var radius: float = 0.0
	var a0: float = 0.0            # začetni kot in razpon loka
	var span: float = 0.0
	var hw: float = RAIL_HW
	var cell: Cell                  # od tod višina tal ob robu (null = stalna `top`)
	var top_off: float = RAIL_H
	var top: float = 0.0
	var e: float = 0.74
	var mu: float = 0.14
	var kick: float = 0.0
	var kind: String = "rob"       # rob | prepad | steber | greda | odbijac
	var out: Vector2 = Vector2.ZERO
	var lo: Vector2                 # meje z dosegom krogle (hitra zavrnitev)
	var hi: Vector2


class Box:
	var pos: Vector3               # središče
	var half: Vector3
	var yaw: float = 0.0
	var kind: String = "blok"
	var move: Vector3 = Vector3.ZERO   # drsnik: amplituda
	var period: float = 0.0
	var e: float = 0.6


class Mill:
	var pos: Vector3               # na tleh steze
	var yaw: float = 0.0
	var phase: float = 0.0
	var period: float = 4.4
	var cell: Vector2i


class Patch:
	var c: Vector2
	var r: Vector2
	var surface: String


class Boost:
	var c: Vector2
	var dir: Vector2
	var half: Vector2


var cells: Dictionary = {}          # Vector2i -> Cell
var water: Dictionary = {}          # Vector2i -> true
var walls: Array[Wall] = []
var boxes: Array[Box] = []
var mills: Array[Mill] = []
var patches: Array[Patch] = []
var boosts: Array[Boost] = []
var bumps: Array[Vector4] = []      # x, z, polmer, višina
var posts: Array[Vector3] = []      # okrasno-fizični stebrički na notranjih vogalih (x, z, _)
var fillets: Array = []             # [{ cell, corner (±1, ±1), r }]
var tee := Vector3.ZERO
var cup := Vector3.ZERO
var cup_radius := 0.3
var mill_speed := 1.0
var bounds := AABB()

var _wall_grid: Dictionary = {}     # Vector2i -> Array[Wall]
var _bump_grid: Dictionary = {}     # Vector2i -> Array[Vector4]
static var _no_walls: Array[Wall] = []
static var _no_bumps: Array[Vector4] = []


static func create(d: Dictionary, tuning: GolfTuning) -> CourseGeom:
	var g := CourseGeom.new()
	g.cup_radius = tuning.cup_radius
	for line: String in d.get("celice", []):
		g._parse_cell(line)
	for line: String in d.get("voda", []):
		var p := line.split(" ", false)
		for x in _range(p[0]):
			for z in _range(p[1]):
				g.water[Vector2i(x, z)] = true
	for line: String in d.get("relief", []):
		var p := _floats(line, 0)
		g.bumps.append(Vector4(p[0] * CELL, p[1] * CELL, p[2], p[3]))
	g._index_bumps()
	g._build_walls()
	for line: String in d.get("ovire", []):
		g._parse_obstacle(line, tuning)
	g._index_walls()
	var t: Vector2 = d.get("tee", Vector2.ZERO) * CELL
	var c: Vector2 = d.get("luknja", Vector2.ZERO) * CELL
	g.tee = Vector3(t.x, g.height(t.x, t.y) + tuning.ball_radius, t.y)
	g.cup = Vector3(c.x, g.height(c.x, c.y), c.y)
	var first := true
	for k: Vector2i in g.cells:
		var cell: Cell = g.cells[k]
		var box := AABB(Vector3((k.x - 0.5) * CELL, 0, (k.y - 0.5) * CELL), Vector3(CELL, BASE + cell.y + cell.rise + 1.0, CELL))
		g.bounds = box if first else g.bounds.merge(box)
		first = false
	return g


# ------------------------------------------------------------------ branje zapisa

static func _range(s: String) -> Array:
	var p := s.split(":")
	if p.size() == 1:
		return [int(p[0])]
	var a := mini(int(p[0]), int(p[1]))
	var b := maxi(int(p[0]), int(p[1]))
	return range(a, b + 1)


static func _floats(line: String, from: int) -> PackedFloat32Array:
	var out := PackedFloat32Array()
	var p := line.split(" ", false)
	for i in range(from, p.size()):
		out.append(float(p[i]))
	return out


func _parse_cell(line: String) -> void:
	var p := line.split(" ", false)
	for x in _range(p[0]):
		for z in _range(p[1]):
			var c := Cell.new()
			c.c = Vector2i(x, z)
			for i in range(2, p.size()):
				var kv := p[i].split("=")
				match kv[0]:
					"y": c.y = float(kv[1])
					"r": c.r = float(kv[1])
					"s": c.surface = kv[1]
					"zid": c.zid = kv[1]
					"brez": c.brez = kv[1]
					"klanec", "skok":
						var dv := kv[1].split(":")
						c.ramp = kv[0]
						c.dir = Vector2(DIRS[dv[0]])
						c.rise = float(dv[1])
					_: push_error("Neznan podatek celice: " + line)
			cells[c.c] = c


func _parse_obstacle(line: String, tuning: GolfTuning) -> void:
	var kind := line.split(" ", false)[0]
	var p := _floats(line, 1)
	var x := p[0] * CELL
	var z := p[1] * CELL
	match kind:
		"steber", "odbijac":
			var w := Wall.new()
			w.kind = kind
			w.a = Vector2(x, z)
			w.b = w.a
			w.hw = p[2]
			w.top = height(x, z) + (0.55 if kind == "odbijac" else 0.5)
			if kind == "odbijac":
				w.e = 0.9
				w.kick = tuning.bumper_kick
			walls.append(w)
		"greda":
			var w := Wall.new()
			w.kind = kind
			w.a = Vector2(x, z)
			w.b = Vector2(p[2], p[3]) * CELL
			w.hw = 0.14
			w.top = maxf(height(w.a.x, w.a.y), height(w.b.x, w.b.y)) + 0.28
			walls.append(w)
		"blok":
			var b := Box.new()
			b.half = Vector3(p[2] * 0.5, 0.4, p[3] * 0.5)
			b.pos = Vector3(x, height(x, z) + 0.1, z)
			b.yaw = deg_to_rad(p[4])
			boxes.append(b)
		"drsnik":
			var b := Box.new()
			b.kind = kind
			b.move = Vector3(p[2] * CELL, 0, p[3] * CELL)
			b.half = Vector3(p[4] * 0.5, 0.25, p[5] * 0.5)
			b.pos = Vector3(x, height(x, z) + 0.26, z)
			b.period = p[6]
			boxes.append(b)
		"mlin":
			var m := Mill.new()
			m.pos = Vector3(x, height(x, z), z)
			m.yaw = deg_to_rad(p[2])
			m.period = tuning.mill_period
			m.phase = mills.size() * 0.37
			m.cell = cell_of(x, z)
			mills.append(m)
			# Stavba: levo in desno od predora ter preklada nad njim.
			var side := (MILL_HALF.x - MILL_TUNNEL_HW) * 0.5
			var rot := Basis(Vector3.UP, m.yaw)
			for s: float in [-1.0, 1.0]:
				var b := Box.new()
				b.kind = "mlin"
				b.half = Vector3(side, 2.0, MILL_HALF.y)
				b.yaw = m.yaw
				b.pos = m.pos + rot * Vector3(s * (MILL_TUNNEL_HW + side), 1.9, 0)
				boxes.append(b)
			var top := Box.new()
			top.kind = "mlin"
			top.half = Vector3(MILL_TUNNEL_HW + 0.1, 1.5, MILL_HALF.y)
			top.yaw = m.yaw
			top.pos = m.pos + rot * Vector3(0, MILL_TUNNEL_H + 1.5, 0)
			boxes.append(top)
		"pospesek":
			var b := Boost.new()
			b.c = Vector2(x, z)
			var a := deg_to_rad(p[2])
			b.dir = Vector2(sin(a), -cos(a))
			b.half = Vector2(0.75, p[3] * 0.5)
			boosts.append(b)
		"pesek", "led":
			var q := Patch.new()
			q.c = Vector2(x, z)
			q.r = Vector2(p[2], p[3])
			q.surface = kind
			patches.append(q)
		_:
			push_error("Neznana ovira: " + line)


# ------------------------------------------------------------------ robovi

func _has_rail(c: Cell, side: String) -> bool:
	if c.brez.contains(side):
		return false
	if c.zid.contains(side):
		return true
	var n: Vector2i = c.c + DIRS[side]
	return not cells.has(n) and not water.has(n)


func _build_walls() -> void:
	var order := ["n", "e", "s", "w"]
	var nodes := {}     # Vector2i (dvojne koordinate vogala) -> [stranice]
	for k: Vector2i in cells:
		var c: Cell = cells[k]
		var mid := Vector2(k) * CELL
		var has := {}
		for s: String in order:
			has[s] = _has_rail(c, s)
		for i in 4:
			var s: String = order[i]
			var d := Vector2(DIRS[s])
			var t := Vector2(-d.y, d.x)               # v smeri urinega kazalca (pogled od zgoraj)
			var prev: String = order[(i + 3) % 4]
			var next: String = order[(i + 1) % 4]
			var a := mid + d * CELL * 0.5 - t * CELL * 0.5
			var b := mid + d * CELL * 0.5 + t * CELL * 0.5
			if not has[s]:
				if water.has(k + DIRS[s]) or c.brez.contains(s):
					var cliff := Wall.new()
					cliff.kind = "prepad"
					cliff.a = a
					cliff.b = b
					cliff.hw = 0.05
					cliff.cell = c
					cliff.top_off = -0.005
					cliff.out = d
					cliff.e = 0.3
					walls.append(cliff)
				continue
			var ra := c.r if has[prev] else 0.0
			var rb := c.r if has[next] else 0.0
			if CELL - ra - rb > 0.01:
				var w := Wall.new()
				w.a = a + t * ra
				w.b = b - t * rb
				w.cell = c
				w.out = d
				walls.append(w)
			if has[next]:
				# Zaobljen zunanji vogal med s in next.
				var arc := Wall.new()
				arc.arc = true
				arc.radius = rb
				arc.center = b - t * rb - d * rb
				arc.a0 = atan2(d.y, d.x)
				arc.span = PI * 0.5
				arc.cell = c
				walls.append(arc)
				fillets.append({ "cell": k, "corner": d + t, "r": rb })
			for end: Vector2 in [a, b]:
				var key := Vector2i(roundi(end.x / CELL * 2.0), roundi(end.y / CELL * 2.0))
				if not nodes.has(key):
					nodes[key] = []
				nodes[key].append([k, s, end, c])
	# Stebrički: notranji vogali (robova različnih celic pravokotno) in prosti konci ob vodi.
	for key: Vector2i in nodes:
		var list: Array = nodes[key]
		var need := list.size() == 1 or list.size() > 2
		if list.size() == 2:
			var horiz_a := (list[0][1] as String) in ["n", "s"]
			var horiz_b := (list[1][1] as String) in ["n", "s"]
			need = horiz_a != horiz_b and list[0][0] != list[1][0]
		if not need:
			continue
		var p: Vector2 = list[0][2]
		var h := -1e9
		for it: Array in list:
			h = maxf(h, height_in(it[3], p.x, p.y))
		var w := Wall.new()
		w.kind = "stebricek"
		w.a = p
		w.b = p
		w.hw = RAIL_HW * 1.35
		w.top = h + RAIL_H + 0.1
		walls.append(w)


func _index_walls() -> void:
	for w in walls:
		var lo: Vector2
		var hi: Vector2
		if w.arc:
			var corner := w.center + Vector2(cos(w.a0), sin(w.a0)) * w.radius + Vector2(cos(w.a0 + w.span), sin(w.a0 + w.span)) * w.radius
			lo = w.center.min(corner)
			hi = w.center.max(corner)
		else:
			lo = w.a.min(w.b)
			hi = w.a.max(w.b)
		var g := w.hw + 0.16
		w.lo = lo - Vector2.ONE * g
		w.hi = hi + Vector2.ONE * g
		var c0 := cell_of(lo.x - g, lo.y - g)
		var c1 := cell_of(hi.x + g, hi.y + g)
		for x in range(c0.x, c1.x + 1):
			for z in range(c0.y, c1.y + 1):
				var k := Vector2i(x, z)
				if not _wall_grid.has(k):
					var arr: Array[Wall] = []
					_wall_grid[k] = arr
				_wall_grid[k].append(w)


func _index_bumps() -> void:
	for b in bumps:
		var c0 := cell_of(b.x - b.z, b.y - b.z)
		var c1 := cell_of(b.x + b.z, b.y + b.z)
		for x in range(c0.x, c1.x + 1):
			for z in range(c0.y, c1.y + 1):
				var k := Vector2i(x, z)
				if not _bump_grid.has(k):
					var arr: Array[Vector4] = []
					_bump_grid[k] = arr
				_bump_grid[k].append(b)


func walls_near(k: Vector2i) -> Array[Wall]:
	return _wall_grid.get(k, _no_walls)


# ------------------------------------------------------------------ vprašanja

static func cell_of(x: float, z: float) -> Vector2i:
	return Vector2i(roundi(x / CELL), roundi(z / CELL))


func height(x: float, z: float) -> float:
	var c: Cell = cells.get(cell_of(x, z))
	return height_in(c, x, z) if c != null else 0.0


func height_in(c: Cell, x: float, z: float) -> float:
	return sample_in(c, x, z).x


## Višina in naklona (h, dh/dx, dh/dz) na tleh celice `c`.
func sample_in(c: Cell, x: float, z: float) -> Vector3:
	var out := Vector3(BASE + c.y, 0, 0)
	if c.rise != 0.0:
		var t := clampf(((x - c.c.x * CELL) * c.dir.x + (z - c.c.y * CELL) * c.dir.y) / CELL + 0.5, 0.0, 1.0)
		var d: float
		if c.ramp == "skok":
			out.x += c.rise * t * t
			d = 2.0 * t * c.rise / CELL
		else:
			out.x += c.rise * t * t * (3.0 - 2.0 * t)
			d = 6.0 * t * (1.0 - t) * c.rise / CELL
		out.y += d * c.dir.x
		out.z += d * c.dir.y
	var list: Array[Vector4] = _bump_grid.get(c.c, _no_bumps)
	for b in list:
		var dx := x - b.x
		var dz := z - b.y
		var q := 1.0 - (dx * dx + dz * dz) / (b.z * b.z)
		if q > 0.0:
			out.x += b.w * q * q
			var k := -4.0 * b.w * q / (b.z * b.z)
			out.y += k * dx
			out.z += k * dz
	return out


func normal_at(x: float, z: float) -> Vector3:
	var c: Cell = cells.get(cell_of(x, z))
	if c == null:
		return Vector3.UP
	var s := sample_in(c, x, z)
	return Vector3(-s.y, 1.0, -s.z).normalized()


func surface_at(x: float, z: float) -> String:
	for p in patches:
		var d := (Vector2(x, z) - p.c) / p.r
		if d.length_squared() < 1.0:
			return p.surface
	var c: Cell = cells.get(cell_of(x, z))
	return c.surface if c != null else "trava"


## Predznačena »razdalja« do zaplate podlage (negativno = znotraj), za gladek rob v senčilniku.
func patch_distance(x: float, z: float, surface: String) -> float:
	var out := 9.0
	for p in patches:
		if p.surface == surface:
			out = minf(out, ((Vector2(x, z) - p.c) / p.r).length() - 1.0)
	return out


## Najbližja točka na srednjici roba.
static func closest_on(w: Wall, p: Vector2) -> Vector2:
	if w.arc:
		var d := p - w.center
		if d.length_squared() < 1e-9:
			return w.center + Vector2(cos(w.a0), sin(w.a0)) * w.radius
		var rel := wrapf(d.angle() - w.a0 - w.span * 0.5, -PI, PI)
		rel = clampf(rel, -w.span * 0.5, w.span * 0.5)
		var a := w.a0 + w.span * 0.5 + rel
		return w.center + Vector2(cos(a), sin(a)) * w.radius
	var ab := w.b - w.a
	var l := ab.length_squared()
	if l < 1e-9:
		return w.a
	return w.a + ab * clampf((p - w.a).dot(ab) / l, 0.0, 1.0)


func wall_top(w: Wall, q: Vector2) -> float:
	return height_in(w.cell, q.x, q.y) + w.top_off if w.cell != null else w.top


## Razdalja točke do najbližjega roba ali ovire (za senčenje ob robovih).
func wall_distance(x: float, z: float) -> float:
	var p := Vector2(x, z)
	var out := 9.0
	for w in walls_near(cell_of(x, z)):
		if w.kind != "prepad":
			out = minf(out, closest_on(w, p).distance_to(p) - w.hw)
	for b in boxes:
		if b.period > 0.0:
			continue
		var l := (p - Vector2(b.pos.x, b.pos.z)).rotated(b.yaw)
		var q := Vector2(maxf(0.0, absf(l.x) - b.half.x), maxf(0.0, absf(l.y) - b.half.z))
		if b.pos.y - b.half.y < height(x, z) + 0.3:
			out = minf(out, q.length())
	return maxf(out, 0.0)


func box_center(b: Box, t: float) -> Vector3:
	return b.pos if b.period <= 0.0 else b.pos + b.move * sin(TAU * t / b.period)


func box_velocity(b: Box, t: float) -> Vector3:
	return Vector3.ZERO if b.period <= 0.0 else b.move * cos(TAU * t / b.period) * TAU / b.period


func mill_angle(m: Mill, t: float) -> float:
	return m.phase * TAU + t * TAU / m.period * mill_speed


## Perioda gibljivih ovir v korakih: mlin ima štiri krila, drsnik polno periodo. 0 = ni gibljivih ovir.
func cycle_ticks(tps: int) -> int:
	if not mills.is_empty():
		return maxi(1, roundi(mills[0].period / mill_speed / 4.0 * tps))
	for b in boxes:
		if b.period > 0.0:
			return roundi(b.period * tps)
	return 0


## Višina trate (ravna ob stezi, dno ribnika pod vodo, rahlo valovita v daljavi).
func lawn_height(x: float, z: float) -> float:
	var dw := 99.0
	for k: Vector2i in water:
		var d := Vector2(maxf(0.0, absf(x - k.x * CELL) - CELL * 0.5), maxf(0.0, absf(z - k.y * CELL) - CELL * 0.5))
		dw = minf(dw, d.length())
	var basin := 1.0 - smoothstep(0.1, 1.9 + 0.5 * sin(x * 1.3 + z * 0.7) * cos(z * 1.1 - x * 0.4), dw)
	var c := bounds.get_center()
	var far := Vector2(maxf(0.0, absf(x - c.x) - bounds.size.x * 0.5), maxf(0.0, absf(z - c.z) - bounds.size.z * 0.5)).length()
	var k := smoothstep(5.0, 26.0, far)
	var hills := (sin(x * 0.11 + 1.3) * cos(z * 0.09 - 0.4) + 0.5 * sin(x * 0.23 - z * 0.19)) * 0.9 + 1.0
	return -0.75 * basin + k * hills * (1.0 - basin)


## "voda" | "out" | "" za središče krogle.
func hazard_at(p: Vector3) -> String:
	var k := cell_of(p.x, p.z)
	var c: Cell = cells.get(k)
	if c != null:
		return "out" if p.y < height_in(c, p.x, p.z) - 0.7 else ""
	if water.has(k):
		return "water" if p.y < WATER_Y + 0.1 else ""
	var l := lawn_height(p.x, p.z)
	if l < WATER_Y and p.y < WATER_Y + 0.1:
		return "water"
	return "out" if p.y < l + 0.18 or p.y < -3.0 else ""
