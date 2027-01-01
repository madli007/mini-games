class_name CourseBuilder
extends Node3D

## Izris luknje iz CourseGeom: tla, leseni robovi, kamniti podzidki, luknja z zastavico, ovire, ribnik, trata in okras.
## Ploskve se naredijo v kodi, zato so stiki brez šivov in se natančno ujemajo s fiziko.

const N := 16                      # delitev celice (0,25 m)
const C := CourseGeom.CELL

var geom: CourseGeom
var tema: Dictionary
var rng := RandomNumberGenerator.new()
var _sliders: Array = []           # [[CourseGeom.Box, Node3D]]
var _tufts: Array[MultiMeshInstance3D] = []
var _fine: Array[Node3D] = []      # samo pri visoki kakovosti
var _bumpers: Array = []           # [[Vector2, Node3D, t]]
var _flag: Node3D
var _flag_lift := 0.0

static var high := true


func build(h: GolfHole, number: int) -> void:
	geom = h.geom
	tema = Okolje.tema(h.tema)
	rng.seed = 1000 + number * 77
	_floor_mesh()
	_rails()
	_obstacles()
	_cup(number, h.tee_yaw)
	_tee_mat()
	_lawn()
	if not geom.water.is_empty():
		_water()
	_decor(h)
	apply_quality()


# ------------------------------------------------------------------ gradiva

static func _tex(n: String) -> Texture2D:
	return load("res://textures/%s.png" % n)


func _stuff(tex: String, color: Color, scale: Vector2, rough: float, strength := 1.0) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/gradivo.gdshader")
	m.set_shader_parameter("barva", color)
	m.set_shader_parameter("tekstura", _tex(tex))
	m.set_shader_parameter("merilo", scale)
	m.set_shader_parameter("hrapavost", rough)
	m.set_shader_parameter("moc", strength)
	return m


func _add(mesh: Mesh, mat: Material, shadow := true) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	if not shadow:
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	return mi


# ------------------------------------------------------------------ tla

func _floor_mesh() -> void:
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var col := PackedColorArray()
	var idx := PackedInt32Array()
	for k: Vector2i in geom.cells:
		var cell: CourseGeom.Cell = geom.cells[k]
		var base := v.size()
		var fl: Array = geom.fillets.filter(func(f: Dictionary) -> bool: return f.cell == k)
		for iz in N + 1:
			for ix in N + 1:
				var p := Vector2((float(ix) / N - 0.5) * C, (float(iz) / N - 0.5) * C)
				for f: Dictionary in fl:
					var cr: Vector2 = f.corner
					var ctr := cr * (C * 0.5 - float(f.r))
					var d := (p - ctr) * cr
					if d.x > 0.0 and d.y > 0.0 and d.length() > f.r:
						p = ctr + d.normalized() * f.r * cr
				var x := p.x + k.x * C
				var z := p.y + k.y * C
				var s := geom.sample_in(cell, x, z)
				v.append(Vector3(x, s.x, z))
				n.append(Vector3(-s.y, 1, -s.z).normalized())
				var wd := geom.wall_distance(x, z)
				var sand := 1.0 if cell.surface == "pesek" else clampf(0.5 - geom.patch_distance(x, z, "pesek") * 1.2, 0.0, 1.0)
				var ice := 1.0 if cell.surface == "led" else clampf(0.5 - geom.patch_distance(x, z, "led") * 1.2, 0.0, 1.0)
				col.append(Color(1.0 - 0.75 * exp(-wd / 0.2), sand, ice))
		for iz in N:
			for ix in N:
				var a := base + iz * (N + 1) + ix
				idx.append_array([a, a + 1, a + N + 2, a, a + N + 2, a + N + 1])
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/steza.gdshader")
	m.set_shader_parameter("barva", tema.steza)
	m.set_shader_parameter("filc", _tex("filc"))
	m.set_shader_parameter("sum", _tex("sum"))
	m.set_shader_parameter("luknja", Vector3(geom.cup.x, geom.cup.z, geom.cup_radius))
	_add(_mesh(v, n, col, PackedVector2Array(), idx), m, false)


static func _mesh(v: PackedVector3Array, n: PackedVector3Array, c: PackedColorArray, uv: PackedVector2Array, idx: PackedInt32Array) -> ArrayMesh:
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = v
	a[Mesh.ARRAY_NORMAL] = n
	a[Mesh.ARRAY_COLOR] = c
	if not uv.is_empty():
		a[Mesh.ARRAY_TEX_UV] = uv
	a[Mesh.ARRAY_INDEX] = idx
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	return m


# ------------------------------------------------------------------ robovi

## Nabiralnik potegov: presek (odmik navzven, višina) vzdolž poti; vsaka ploskvica ima svojo normalo.
class Sweep:
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()

	## path: [[točka (Vector3), navzven (Vector2), dolžina]]
	func add(path: Array, profile: PackedVector2Array, shade: PackedFloat32Array, bottom := NAN) -> void:
		var vv := 0.0
		for j in profile.size() - 1:
			var p0 := profile[j]
			var p1 := profile[j + 1]
			var d := p1 - p0
			var nn := Vector2(-d.y, d.x).normalized()
			var base := v.size()
			for it: Array in path:
				var o: Vector3 = it[0]
				var out: Vector2 = it[1]
				for e in 2:
					var p := p0 if e == 0 else p1
					var q := o + Vector3(out.x * p.x, p.y, out.y * p.x)
					if e == 1 and not is_nan(bottom):
						q.y = bottom
					v.append(q)
					n.append(Vector3(out.x * nn.x, nn.y, out.y * nn.x))
					var s := shade[j + e]
					c.append(Color(s, s, s))
					uv.append(Vector2(float(it[2]), vv + (0.0 if e == 0 else (d.length() if is_nan(bottom) else o.y + p0.y - bottom))))
			for i in path.size() - 1:
				var a := base + i * 2
				idx.append_array([a, a + 3, a + 2, a, a + 1, a + 3])
			vv += d.length()

	func mesh() -> ArrayMesh:
		return CourseBuilder._mesh(v, n, c, uv, idx)


func _path(w: CourseGeom.Wall) -> Array:
	var out: Array = []
	if w.arc:
		var steps := maxi(4, ceili(w.radius * 6.0))
		for i in steps + 1:
			var a := w.a0 + w.span * i / steps
			var o := Vector2(cos(a), sin(a))
			var p := w.center + o * w.radius
			out.append([Vector3(p.x, geom.wall_top(w, p) - w.top_off, p.y), o, w.radius * w.span * i / steps])
		return out
	var l := w.a.distance_to(w.b)
	var steps := maxi(1, ceili(l / 0.34))
	for i in steps + 1:
		var p := w.a.lerp(w.b, float(i) / steps)
		out.append([Vector3(p.x, geom.wall_top(w, p) - w.top_off, p.y), w.out, l * i / steps])
	return out


func _rails() -> void:
	var rail := Sweep.new()
	var skirt := Sweep.new()
	var lip := Sweep.new()
	var hw := CourseGeom.RAIL_HW
	var t := CourseGeom.RAIL_H
	var b := 0.045
	var prof := PackedVector2Array([Vector2(-hw, -0.04), Vector2(-hw, t - b), Vector2(-hw + b * 0.35, t - b * 0.3), Vector2(-hw + b, t), Vector2(hw - b, t),
		Vector2(hw - b * 0.35, t - b * 0.3), Vector2(hw, t - b), Vector2(hw, -0.1), Vector2(hw - 0.06, -0.1)])
	var shade := PackedFloat32Array([0.5, 0.95, 1.05, 1.0, 1.0, 1.05, 0.95, 0.75, 0.5])
	for w in geom.walls:
		if w.kind == "rob":
			var p := _path(w)
			rail.add(p, prof, shade)
			skirt.add(p, PackedVector2Array([Vector2(hw - 0.05, -0.08), Vector2(hw - 0.05, -1.0)]), PackedFloat32Array([0.95, 0.5]), -1.1)
		elif w.kind == "prepad":
			var p := _path(w)
			lip.add(p, PackedVector2Array([Vector2(-0.12, 0.006), Vector2(0.06, 0.006), Vector2(0.085, -0.02), Vector2(0.085, -0.15), Vector2(0.03, -0.15)]), PackedFloat32Array([1.0, 1.0, 1.0, 0.85, 0.5]))
			skirt.add(p, PackedVector2Array([Vector2(0.03, -0.1), Vector2(0.03, -1.0)]), PackedFloat32Array([0.9, 0.5]), -1.1)
	var wood := _stuff("les", tema.rob, Vector2(0.4, 1.0), 0.6, 0.75)
	var stone := _stuff("zid", tema.zid, Vector2(0.5, 0.5), 0.9)
	_add(rail.mesh(), wood)
	_add(skirt.mesh(), stone)
	if not lip.v.is_empty():
		_add(lip.mesh(), _stuff("zid", (tema.zid as Color).lightened(0.3), Vector2(0.7, 0.3), 0.8, 0.45))
	# Stebrički na notranjih vogalih in prostih koncih
	var post := CylinderMesh.new()
	post.radial_segments = 20
	post.rings = 1
	post.top_radius = CourseGeom.RAIL_HW * 1.3
	post.bottom_radius = CourseGeom.RAIL_HW * 1.35
	var cap := SphereMesh.new()
	cap.radius = CourseGeom.RAIL_HW * 1.28
	cap.height = CourseGeom.RAIL_HW * 1.1
	cap.is_hemisphere = false
	cap.radial_segments = 20
	cap.rings = 8
	post.height = 1.0
	var paint := _plain((tema.rob as Color).lerp(Color("fff4de"), 0.75), 0.5)
	for w in geom.walls:
		if w.kind != "stebricek":
			continue
		var mi := _add(post, wood)
		mi.scale.y = w.top + 0.6
		mi.position = Vector3(w.a.x, (w.top - 0.6) * 0.5, w.a.y)
		var c := _add(cap, paint)
		c.position = Vector3(w.a.x, w.top, w.a.y)


func _plain(c: Color, rough := 0.5) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	return m


# ------------------------------------------------------------------ ovire

func _obstacles() -> void:
	for w in geom.walls:
		if w.kind == "greda":
			var s := Sweep.new()
			var d := (w.b - w.a).normalized()
			var side := Vector2(-d.y, d.x)
			var g := w.hw
			var path := [[Vector3(w.a.x, w.top - 0.28, w.a.y), side, 0.0], [Vector3(w.b.x, w.top - 0.28, w.b.y), side, w.a.distance_to(w.b)]]
			s.add(path, PackedVector2Array([Vector2(-g, -0.05), Vector2(-g, 0.25), Vector2(-g + 0.03, 0.28), Vector2(g - 0.03, 0.28), Vector2(g, 0.25), Vector2(g, -0.05)]), PackedFloat32Array([0.5, 1, 1, 1, 1, 0.5]))
			_add(s.mesh(), _stuff("les", tema.rob, Vector2(0.45, 1.3), 0.62))
		elif w.kind == "odbijac":
			var m := Props.instance("odbijac")
			m.scale = Vector3(w.hw / 0.34, 1, w.hw / 0.34)
			m.position = Vector3(w.a.x, w.top - 0.55, w.a.y)
			add_child(m)
			_bumpers.append([w.a, m, 1.0])
		elif w.kind == "steber":
			var m := Props.instance("steber")
			m.scale = Vector3(w.hw / 0.3, 1, w.hw / 0.3)
			m.position = Vector3(w.a.x, w.top - 0.5, w.a.y)
			add_child(m)
	for b in geom.boxes:
		if b.kind == "blok":
			var m := Props.instance("korito")
			m.scale = Vector3(b.half.x, 1, b.half.z)
			m.position = b.pos - Vector3(0, 0.1, 0)
			m.rotation.y = b.yaw
			add_child(m)
		elif b.kind == "drsnik":
			var m := Props.instance("drsnik")
			m.scale = Vector3(b.half.x / 0.65, 1, b.half.z / 0.2)
			m.position = b.pos - Vector3(0, 0.26, 0)
			add_child(m)
			_sliders.append([b, m])
	for b in geom.boosts:
		_boost(b)


func _boost(b: CourseGeom.Boost) -> void:
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	var side := Vector2(-b.dir.y, b.dir.x)
	var steps := 10
	for i in steps + 1:
		var l := lerpf(-b.half.y, b.half.y, float(i) / steps)
		for e: float in [-1.0, 1.0]:
			var p := b.c + b.dir * l + side * b.half.x * e
			v.append(Vector3(p.x, geom.height(p.x, p.y) + 0.014, p.y))
			n.append(geom.normal_at(p.x, p.y))
			c.append(Color.WHITE)
			uv.append(Vector2(e, l))
		if i < steps:
			var a := i * 2
			idx.append_array([a, a + 2, a + 3, a, a + 3, a + 1])
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/pospesek.gdshader")
	_add(_mesh(v, n, c, uv, idx), m, false)


## Odbijač ob zadetku za trenutek poskoči.
func bump_at(p: Vector3) -> void:
	for it: Array in _bumpers:
		if (it[0] as Vector2).distance_to(Vector2(p.x, p.z)) < 0.9:
			it[2] = 0.0


func set_time(t: float) -> void:
	for it: Array in _sliders:
		(it[1] as Node3D).position = geom.box_center(it[0], t) - Vector3(0, 0.26, 0)


# ------------------------------------------------------------------ luknja, tee

func _cup(number: int, yaw: float) -> void:
	var r := geom.cup_radius
	var root := Node3D.new()
	root.position = geom.cup
	add_child(root)
	var wall := CylinderMesh.new()
	wall.top_radius = r
	wall.bottom_radius = r
	wall.height = CourseGeom.CUP_DEPTH
	wall.cap_top = false
	wall.cap_bottom = false
	wall.radial_segments = 40
	wall.flip_faces = true
	var wm := MeshInstance3D.new()
	wm.mesh = wall
	wm.position.y = -CourseGeom.CUP_DEPTH * 0.5
	wm.material_override = _plain(Color(0.62, 0.62, 0.6), 0.5)
	root.add_child(wm)
	var disc := CylinderMesh.new()
	disc.top_radius = r
	disc.bottom_radius = r
	disc.height = 0.01
	disc.radial_segments = 32
	var dm := MeshInstance3D.new()
	dm.mesh = disc
	dm.position.y = -CourseGeom.CUP_DEPTH
	dm.material_override = _plain(Color(0.12, 0.13, 0.13), 0.9)
	root.add_child(dm)
	var ring := TorusMesh.new()
	ring.inner_radius = r - 0.012
	ring.outer_radius = r + 0.035
	ring.rings = 48
	ring.ring_segments = 8
	var rm := MeshInstance3D.new()
	rm.mesh = ring
	rm.scale.y = 0.5
	rm.material_override = _plain(Color(0.97, 0.97, 0.94), 0.35)
	root.add_child(rm)
	_flag = Node3D.new()
	root.add_child(_flag)
	_flag.add_child(Props.instance("palica_zastave"))
	var flag := Props.instance("zastava", Color("e5403a"), 0.16)
	flag.position.y = 1.6
	flag.rotation.y = deg_to_rad(-yaw)
	_flag.add_child(flag)
	for s: float in [0.02, -0.02]:
		var l := Label3D.new()
		l.text = str(number)
		l.font_size = 64
		l.outline_size = 0
		l.pixel_size = 0.0042
		l.double_sided = false
		l.position = Vector3(0.24, 0.15, s)
		l.rotation.y = 0.0 if s > 0.0 else PI
		l.modulate = Color(1, 1, 1)
		flag.add_child(l)


## Zastavica se dvigne, ko je krogla blizu.
func _process(delta: float) -> void:
	_flag.position.y = lerpf(_flag.position.y, _flag_lift, 1.0 - exp(-6.0 * delta))
	for it: Array in _bumpers:
		if it[2] < 1.0:
			it[2] = minf(1.0, it[2] + delta * 3.5)
			var k: float = sin(it[2] * PI * 3.0) * (1.0 - it[2]) * 0.22
			(it[1] as Node3D).scale = Vector3(1.0 + k, 1.0 - k, 1.0 + k)


func lift_flag(on: bool) -> void:
	_flag_lift = 1.1 if on else 0.0


func _tee_mat() -> void:
	var m := CylinderMesh.new()
	m.top_radius = 0.25
	m.bottom_radius = 0.26
	m.height = 0.012
	m.radial_segments = 36
	var mi := _add(m, _plain((tema.steza as Color).darkened(0.35), 0.9), false)
	mi.position = geom.tee - Vector3(0, 0.14 - 0.005, 0)


# ------------------------------------------------------------------ trata in voda

func _axis(lo: float, hi: float) -> PackedFloat32Array:
	var out := PackedFloat32Array()
	var x := lo - 6.0
	var step := 0.5
	while x < hi + 6.0:
		out.append(x)
		x += step
	out.append(hi + 6.0)
	var left := PackedFloat32Array()
	var d := 1.0
	var a := lo - 6.0
	var b := hi + 6.0
	while d < 60.0:
		a -= d
		b += d
		left.insert(0, a)
		out.append(b)
		d *= 1.45
	left.append_array(out)
	return left


func cell_distance(x: float, z: float) -> float:
	var out := 1e9
	for k: Vector2i in geom.cells:
		var dx := maxf(0.0, absf(x - k.x * C) - C * 0.5)
		var dz := maxf(0.0, absf(z - k.y * C) - C * 0.5)
		out = minf(out, dx * dx + dz * dz)
	return sqrt(out)


func _lawn() -> void:
	var b := geom.bounds
	var xs := _axis(b.position.x, b.end.x)
	var zs := _axis(b.position.z, b.end.z)
	var w := xs.size()
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var idx := PackedInt32Array()
	var near := b.grow(3.0)
	for z in zs:
		for x in xs:
			v.append(Vector3(x, geom.lawn_height(x, z), z))
			var ao := 1.0
			if x > near.position.x and x < near.end.x and z > near.position.z and z < near.end.z:
				ao = 1.0 - 0.7 * exp(-maxf(0.0, cell_distance(x, z) - 0.1) / 0.55)
			c.append(Color(ao, clampf((CourseGeom.WATER_Y + 0.12 - v[-1].y) * 4.0, 0.0, 1.0), 0))
	for i in zs.size():
		for j in w:
			var xa := i * w + maxi(j - 1, 0)
			var xb := i * w + mini(j + 1, w - 1)
			var za := maxi(i - 1, 0) * w + j
			var zb := mini(i + 1, zs.size() - 1) * w + j
			n.append(Vector3(-(v[xb].y - v[xa].y) / (v[xb].x - v[xa].x), 1, -(v[zb].y - v[za].y) / (v[zb].z - v[za].z)).normalized())
			if i < zs.size() - 1 and j < w - 1:
				var a := i * w + j
				idx.append_array([a, a + 1, a + w + 1, a, a + w + 1, a + w])
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/trata.gdshader")
	m.set_shader_parameter("luknja", Vector3(geom.cup.x, geom.cup.z, geom.cup_radius))
	m.set_shader_parameter("barva", tema.trata)
	m.set_shader_parameter("barva2", tema.trata2)
	m.set_shader_parameter("trata", _tex("trata"))
	m.set_shader_parameter("sum", _tex("sum"))
	_add(_mesh(v, n, c, PackedVector2Array(), idx), m, false)


func _water() -> void:
	var box := Rect2()
	var first := true
	for k: Vector2i in geom.water:
		var r := Rect2(Vector2(k) * C - Vector2.ONE * (C * 0.5 + 2.6), Vector2.ONE * (C + 5.2))
		box = r if first else box.merge(r)
		first = false
	var step := 0.5
	var nx := ceili(box.size.x / step)
	var nz := ceili(box.size.y / step)
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var idx := PackedInt32Array()
	for i in nz + 1:
		for j in nx + 1:
			var x := box.position.x + j * step
			var z := box.position.y + i * step
			v.append(Vector3(x, CourseGeom.WATER_Y, z))
			n.append(Vector3.UP)
			var d := clampf((CourseGeom.WATER_Y - geom.lawn_height(x, z)) / 0.65, 0.0, 1.0)
			c.append(Color(d, 0, 0))
	for i in nz:
		for j in nx:
			var a := i * (nx + 1) + j
			if maxf(maxf(c[a].r, c[a + 1].r), maxf(c[a + nx + 1].r, c[a + nx + 2].r)) > 0.0:
				idx.append_array([a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1])
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/voda.gdshader")
	m.set_shader_parameter("sum", _tex("sum"))
	m.set_shader_parameter("nebo", tema.megla)
	_add(_mesh(v, n, c, PackedVector2Array(), idx), m, false)


# ------------------------------------------------------------------ okras

func _free_spot(x: float, z: float, dmin: float, clear_view: bool) -> float:
	var d := cell_distance(x, z)
	if d < dmin or geom.lawn_height(x, z) < CourseGeom.WATER_Y + 0.08:
		return -1.0
	if clear_view:
		# Prostor za kamero za tee-jem ostane prost.
		var t := geom.tee
		if absf(x - t.x) < 4.2 and z > t.z and z < t.z + 12.0:
			return -1.0
	return d


func _decor(h: GolfHole) -> void:
	for line in h.okras:
		var p := line.split(" ", false)
		var m := Props.instance(p[0])
		m.position = Vector3(float(p[1]) * C, 0, float(p[2]) * C)
		m.position.y = geom.lawn_height(m.position.x, m.position.z)
		m.rotation.y = deg_to_rad(float(p[3]))
		m.scale = Vector3.ONE * (float(p[4]) if p.size() > 4 else 1.0)
		add_child(m)
		if p[0] == "svetilka":
			var l := OmniLight3D.new()
			l.light_color = Color(1.0, 0.72, 0.38)
			l.light_energy = 1.5
			l.omni_range = 5.5
			l.position = m.position + Vector3(0, 2.3, 0)
			add_child(l)
			_fine.append(l)
	var b := geom.bounds
	var trees := {}
	var taken: Array[Vector2] = []
	var names: Array = tema.drevesa
	var leaf: Array = tema.listje
	var put := func(dict: Dictionary, name: String, x: float, z: float, s: float, tint: Color) -> void:
		if not dict.has(name):
			var xf: Array[Transform3D] = []
			dict[name] = [xf, PackedColorArray()]
		var y := geom.lawn_height(x, z)
		dict[name][0].append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * s), Vector3(x, y - 0.03, z)))
		var k := rng.randf_range(0.85, 1.12)
		dict[name][1].append(Color(tint.r * k, tint.g * k, tint.b * k, 1.0))
	# Drevesa: bližji pas bolj redek, zadaj gozdni rob
	for i in 420:
		if taken.size() >= 62:
			break
		var g := rng.randf_range(3.0, 30.0)
		var x := rng.randf_range(b.position.x - g, b.end.x + g)
		var z := rng.randf_range(b.position.z - g, b.end.z + g)
		var d := _free_spot(x, z, 3.1, true)
		if d < 0.0 or (d < 8.0 and rng.randf() < 0.45):
			continue
		var q := Vector2(x, z)
		if taken.any(func(o: Vector2) -> bool: return o.distance_to(q) < 2.7):
			continue
		taken.append(q)
		var nm: String = names[rng.randi() % names.size()]
		var tint: Color = Color.WHITE if nm.begins_with("smreka") else leaf[rng.randi() % leaf.size()]
		put.call(trees, "smreka_m" if nm == "smreka" and rng.randf() < 0.35 else nm, x, z, rng.randf_range(0.85, 1.35), tint)
	for nm: String in trees:
		Props.many(nm, trees[nm][0], trees[nm][1], self, 0.07)
	# Grmi, skale, cvetje
	var small := {}
	for i in 260:
		var g := rng.randf_range(0.5, 9.0)
		var x := rng.randf_range(b.position.x - g, b.end.x + g)
		var z := rng.randf_range(b.position.z - g, b.end.z + g)
		var roll := rng.randf()
		var d := _free_spot(x, z, 0.55 if roll > 0.4 else 1.0, roll < 0.25)
		if d < 0.0 or d > 11.0:
			continue
		if roll < 0.10:
			put.call(small, "grm", x, z, rng.randf_range(0.9, 1.5), leaf[rng.randi() % leaf.size()])
		elif roll < 0.17:
			put.call(small, "grm_cvet", x, z, rng.randf_range(0.9, 1.3), Color.WHITE)
		elif roll < 0.25:
			put.call(small, "skala_a" if rng.randf() < 0.5 else "skala_b", x, z, rng.randf_range(0.6, 1.25), Color.WHITE)
		else:
			# Cvetje v gručah
			var nm: String = tema.roze[rng.randi() % 3]
			for k in rng.randi_range(1, 3):
				var fx := x + rng.randf_range(-0.7, 0.7)
				var fz := z + rng.randf_range(-0.7, 0.7)
				if _free_spot(fx, fz, 0.5, false) > 0.0:
					put.call(small, nm, fx, fz, rng.randf_range(0.7, 1.1), Color.WHITE)
	for nm: String in small:
		_fine_cast(Props.many(nm, small[nm][0], small[nm][1], self, 0.05), not nm.begins_with("roze"))
	# Skale ob bregu
	var shore: Array[Transform3D] = []
	var sc := PackedColorArray()
	for k: Vector2i in geom.water:
		for i in 7:
			var x := k.x * C + rng.randf_range(-3.4, 3.4)
			var z := k.y * C + rng.randf_range(-3.4, 3.4)
			if geom.water.has(CourseGeom.cell_of(x, z)) or cell_distance(x, z) < 0.4:
				continue
			shore.append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * rng.randf_range(0.5, 1.0)), Vector3(x, geom.lawn_height(x, z) - 0.05, z)))
			sc.append(Color.WHITE)
	Props.many("skala_b", shore, sc, self)
	# Travni šopi (pri nizki kakovosti le del)
	var tufts: Array[Transform3D] = []
	var tc := PackedColorArray()
	var c1: Color = (tema.trata as Color).srgb_to_linear()
	var c2: Color = (tema.trata2 as Color).srgb_to_linear()
	for i in 5200:
		var g := 6.0 * rng.randf()
		var x := rng.randf_range(b.position.x - g, b.end.x + g)
		var z := rng.randf_range(b.position.z - g, b.end.z + g + 3.0)
		if _free_spot(x, z, 0.24, false) < 0.0:
			continue
		var s := rng.randf_range(0.6, 1.35)
		tufts.append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(1.2, s, 1.2)), Vector3(x, geom.lawn_height(x, z), z)))
		var q := c1.lerp(c2, rng.randf()) * rng.randf_range(0.95, 1.35)
		tc.append(Color(q.r, q.g, q.b, 1.0))
	_tufts = Props.many("travica", tufts, tc, self, 0.05, false)
	_fence(b)


func _fine_cast(list: Array[MultiMeshInstance3D], shadow: bool) -> void:
	for m in list:
		m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


## Bel plotič ob dveh straneh igrišča.
func _fence(b: AABB) -> void:
	var xf: Array[Transform3D] = []
	var cols := PackedColorArray()
	var x := b.end.x + 2.6
	var z := b.end.z + 1.0
	while z > b.position.z - 4.0:
		if geom.lawn_height(x, z) > CourseGeom.WATER_Y + 0.08:
			xf.append(Transform3D(Basis(Vector3.UP, -PI * 0.5), Vector3(x, geom.lawn_height(x, z), z)))
			cols.append(Color.WHITE)
		z -= 2.0
	x = b.position.x - 2.0
	z = b.position.z - 2.6
	while x < b.end.x + 2.0:
		if geom.lawn_height(x, z) > CourseGeom.WATER_Y + 0.08:
			xf.append(Transform3D(Basis(Vector3.UP, 0.0), Vector3(x, geom.lawn_height(x, z), z)))
			cols.append(Color.WHITE)
		x += 2.0
	Props.many("plot", xf, cols, self)


func apply_quality() -> void:
	for t in _tufts:
		t.multimesh.visible_instance_count = -1 if high else t.multimesh.instance_count / 4
	for f in _fine:
		f.visible = high
