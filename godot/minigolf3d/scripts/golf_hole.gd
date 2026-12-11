class_name GolfHole
extends Node3D

## Ena luknja: zgradi se iz seznama Kenneyjevih kosov (`tiles`).
##
## Vrstica v `tiles`:  "<kos> <x> <z> <rot> [y=<višina>] [s=sand|ice]"
##   kos   ime .glb v res://models/ (npr. straight, corner, hole-round, ramp) ali posebno:
##         water (ribnik na tej celici), mill (Kenneyjev mlin z vrtljivimi krili)
##   x, z  celica v mreži (ena celica = ena ploščica = tuning.world_scale metrov); −z je »naprej«
##   rot   zasuk okoli navpične osi v stopinjah (0, 90, 180, 270)
##   y     višina v enotah ploščice (0.5 = ena raven klanca)
##   s     podlaga: privzeto trava, sand = pesek, ice = led
## Vrstica v `deco`:  "<model> <x> <z> <rot> <merilo>" (modeli iz res://models/nature/, brez trkov)
##
## Scena mora imeti vozlišča Tee (Marker3D), Cup (Area3D), OutOfBounds (Area3D) in neobvezno Water (Area3D).
## Tee in Cup postavi graditelj sam (na kos `start` in kos `hole-*`).

const TILE_FLOOR := 0.063
const CUP_DEPTH := 0.031
const LAWN_COLOR := Color(0.38, 0.62, 0.3)
const WATER_COLOR := Color(0.22, 0.56, 0.86, 0.82)

@export var par: int = 2
@export var title: String = ""
## Začetna smer kamere (stopinje; 0 = −z, 90 = +x).
@export var tee_yaw: float = 0.0
@export var tiles: PackedStringArray = PackedStringArray()
@export var deco: PackedStringArray = PackedStringArray()
## Pot od tee do luknje (celice "x,z"); uporablja jo le reševalec (tools/solve_holes.gd) kot hevristiko.
@export var route: PackedStringArray = PackedStringArray()
@export var tuning: GolfTuning

var cup_position: Vector3 = Vector3.ZERO
var tee_position: Vector3 = Vector3.ZERO
var surfaces: Dictionary = {}      # Vector2i -> "grass" | "sand" | "ice"
var water_cells: Dictionary = {}   # Vector2i -> true
var mills: Array[GolfMill] = []
var course_body: StaticBody3D
var bounds: AABB = AABB()
var built: bool = false
var _cup_scale: float = 1.0

static var _shader_cache: Dictionary = {}


func _ready() -> void:
	build()


func scale_s() -> float:
	return tuning.world_scale


func build() -> void:
	if built:
		return
	built = true
	if tuning == null:
		tuning = load("res://resources/golf_tuning.tres") as GolfTuning
	var s := tuning.world_scale
	var visuals := Node3D.new()
	visuals.name = "Visuals"
	add_child(visuals)
	var faces := PackedVector3Array()
	var have_bounds := false
	for line in tiles:
		var spec := _parse(line)
		if spec.is_empty():
			push_error("Napačna vrstica luknje %s: %s" % [title, line])
			continue
		var cell := Vector2i(spec.x, spec.z)
		var origin := Vector3(spec.x * s, spec.y * s, spec.z * s)
		var basis := Basis(Vector3.UP, deg_to_rad(spec.rot))
		var piece: String = spec.piece
		if piece == "water":
			water_cells[cell] = true
			_add_water(cell, visuals)
			continue
		surfaces[cell] = spec.surface
		var model := "windmill" if piece == "mill" else piece
		var packed := load("res://models/%s.glb" % model) as PackedScene
		if packed == null:
			push_error("Ni modela %s" % model)
			continue
		var inst := packed.instantiate() as Node3D
		inst.transform = Transform3D(basis.scaled(Vector3.ONE * s), origin)
		visuals.add_child(inst)
		if spec.surface != "grass":
			_apply_surface(inst, spec.surface)
		if spec.y > 0.01:
			_add_support(origin, spec.y * s, visuals)
		var blades: Node3D = null
		if piece == "mill":
			blades = inst.find_child("blades", true, false) as Node3D
		var tile_faces := PackedVector3Array()
		_collect_faces(inst, inst.transform, tile_faces, blades)
		_append_tile_faces(tile_faces, origin, origin.y + TILE_FLOOR * s + 0.02, 0.48 * s, faces)
		var tile_box := AABB(origin - Vector3(0.5 * s, 0, 0.5 * s), Vector3(s, 0.2 * s, s))
		bounds = tile_box if not have_bounds else bounds.merge(tile_box)
		have_bounds = true
		if piece == "start":
			tee_position = origin + Vector3(0, TILE_FLOOR * s + tuning.ball_radius, 0)
		elif piece.begins_with("hole-"):
			cup_position = origin + Vector3(0, TILE_FLOOR * s, 0)
		if piece == "mill" and blades != null:
			var mill := GolfMill.new()
			mill.name = "Mill%d" % mills.size()
			add_child(mill)
			mill.setup(blades, inst, s, mills.size() * 0.37, tuning.mill_period)
			mill.cell = cell
			mills.append(mill)
	# Tla (ploskve z normalo navzgor) in robovi gredo v ločeni telesi: pristanek je malo prožen,
	# odboj od roba pa močan (Jolt vzame večjo prožnost para; krogla ima 0).
	var floor_faces := PackedVector3Array()
	var wall_faces := PackedVector3Array()
	for i in range(0, faces.size(), 3):
		var n := (faces[i + 1] - faces[i]).cross(faces[i + 2] - faces[i])
		var target := floor_faces if absf(n.normalized().y) > 0.6 else wall_faces
		target.append(faces[i])
		target.append(faces[i + 1])
		target.append(faces[i + 2])
	course_body = _static_body("Course", floor_faces, tuning.floor_bounce)
	_static_body("Rails", wall_faces, tuning.bounce)
	_build_lawn(visuals)
	_place_markers()
	_build_deco(visuals)


## Navpične stranice plošče (pod višino tal) na stikih ploščic povzročajo sunke — izpusti jih.
func _append_tile_faces(src: PackedVector3Array, o: Vector3, floor_y: float, edge: float, out: PackedVector3Array) -> void:
	for i in range(0, src.size(), 3):
		var a := src[i]
		var b := src[i + 1]
		var c := src[i + 2]
		var n := (b - a).cross(c - a)
		if n.length_squared() < 1e-12:
			continue
		if absf(n.normalized().y) < 0.2 and maxf(a.y, maxf(b.y, c.y)) <= floor_y and _on_edge(a, b, c, o, edge):
			continue
		out.append(a)
		out.append(b)
		out.append(c)


func _static_body(n: String, f: PackedVector3Array, b: float) -> StaticBody3D:
	var body := StaticBody3D.new()
	body.name = n
	var mat := PhysicsMaterial.new()
	mat.bounce = b
	mat.friction = tuning.friction
	body.physics_material_override = mat
	var shape := ConcavePolygonShape3D.new()
	shape.set_faces(f)
	shape.backface_collision = true
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	add_child(body)
	return body


func set_cup_scale(k: float) -> void:
	_cup_scale = k
	var cup := get_node_or_null("Cup") as Node3D
	if cup:
		var ring := cup.get_node_or_null("SmallRing") as Node3D
		if ring:
			ring.visible = k < 0.99


func cup_radius() -> float:
	return tuning.cup_radius * _cup_scale


func cell_of(p: Vector3) -> Vector2i:
	var s := tuning.world_scale
	return Vector2i(roundi(p.x / s), roundi(p.z / s))


func surface_at(p: Vector3) -> String:
	return surfaces.get(cell_of(p), "grass")


## "water" ali "out", če je krogla v vodi ali izven igrišča, sicer "".
func hazard_at(p: Vector3) -> String:
	var s := tuning.world_scale
	if water_cells.has(cell_of(p)) and p.y < 0.075 * s:
		return "water"
	if p.y < 0.2:
		return "out"
	var grown := bounds.grow(3.0 * s)
	if not grown.has_point(Vector3(p.x, grown.position.y + 0.1, p.z)):
		return "out"
	return ""


## Ali je točka na tleh igrišča (ne v vodi, ne na trati) — za varno mesto po preteku časa.
func is_course_cell(p: Vector3) -> bool:
	return surfaces.has(cell_of(p))


func _parse(line: String) -> Dictionary:
	var parts := line.strip_edges().split(" ", false)
	if parts.size() < 3:
		return {}
	var d := { "piece": parts[0], "x": int(parts[1]), "z": int(parts[2]), "rot": 0.0, "y": 0.0, "surface": "grass" }
	if parts.size() > 3:
		d.rot = float(parts[3])
	for i in range(4, parts.size()):
		var kv := parts[i].split("=")
		if kv.size() != 2:
			continue
		if kv[0] == "y":
			d.y = float(kv[1])
		elif kv[0] == "s":
			d.surface = kv[1]
	return d


func _collect_faces(node: Node, xf: Transform3D, faces: PackedVector3Array, skip: Node) -> void:
	if node == skip:
		return
	if node is MeshInstance3D:
		var mesh := (node as MeshInstance3D).mesh
		if mesh != null:
			for v in mesh.get_faces():
				faces.append(xf * v)
	for c in node.get_children():
		var t := xf
		if c is Node3D:
			t = xf * (c as Node3D).transform
		_collect_faces(c, t, faces, skip)


func _apply_surface(node: Node, surface: String) -> void:
	if node is MeshInstance3D:
		(node as MeshInstance3D).material_override = _surface_material(surface)
	for c in node.get_children():
		_apply_surface(c, surface)


static func _surface_material(surface: String) -> Material:
	if _shader_cache.has(surface):
		return _shader_cache[surface]
	var sh := Shader.new()
	sh.code = """
shader_type spatial;
uniform sampler2D tex : source_color, filter_linear_mipmap;
uniform vec3 tint : source_color;
uniform float rough = 0.9;
uniform float grain = 0.0;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void fragment() {
	vec4 c = texture(tex, UV);
	float g = c.g - max(c.r, c.b);
	vec3 col = c.rgb;
	if (g > 0.08) {
		vec3 wp = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
		float n = h(floor(wp.xz * 22.0)) * grain;
		col = tint * (0.92 + 0.16 * c.g) - vec3(n * 0.12);
	}
	ALBEDO = col;
	ROUGHNESS = g > 0.08 ? rough : 0.8;
	SPECULAR = g > 0.08 ? (1.0 - rough) : 0.3;
}
"""
	var m := ShaderMaterial.new()
	m.shader = sh
	m.set_shader_parameter("tex", load("res://models/Textures/colormap.png"))
	if surface == "sand":
		m.set_shader_parameter("tint", Color(0.93, 0.80, 0.52))
		m.set_shader_parameter("rough", 1.0)
		m.set_shader_parameter("grain", 1.0)
	else:
		m.set_shader_parameter("tint", Color(0.55, 0.8, 0.97))
		m.set_shader_parameter("rough", 0.15)
		m.set_shader_parameter("grain", 0.0)
	_shader_cache[surface] = m
	return m


static var _support_mat: StandardMaterial3D

func _add_support(origin: Vector3, height: float, parent: Node3D) -> void:
	var s := tuning.world_scale
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(0.86 * s, height, 0.86 * s)
	mi.mesh = bm
	if _support_mat == null:
		_support_mat = StandardMaterial3D.new()
		_support_mat.albedo_color = Color(0.93, 0.72, 0.55)
		_support_mat.roughness = 0.9
	mi.material_override = _support_mat
	mi.position = Vector3(origin.x, height * 0.5 - 0.01, origin.z)
	parent.add_child(mi)


func _add_water(cell: Vector2i, parent: Node3D) -> void:
	var s := tuning.world_scale
	var mi := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(s, s)
	mi.mesh = pm
	var wm := StandardMaterial3D.new()
	wm.albedo_color = WATER_COLOR
	wm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	wm.roughness = 0.08
	wm.metallic_specular = 0.9
	mi.material_override = wm
	mi.position = Vector3(cell.x * s, 0.03 * s, cell.y * s)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	var area := get_node_or_null("Water") as Area3D
	if area == null:
		area = Area3D.new()
		area.name = "Water"
		add_child(area)
	var cs := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(s, 1.0, s)
	cs.shape = box
	cs.position = Vector3(cell.x * s, 0.03 * s - 0.5, cell.y * s)
	area.add_child(cs)


func _build_lawn(parent: Node3D) -> void:
	var s := tuning.world_scale
	var lawn := StaticBody3D.new()
	lawn.name = "Lawn"
	var cs := CollisionShape3D.new()
	var box := BoxShape3D.new()
	var size := bounds.size + Vector3(12 * s, 0, 12 * s)
	box.size = Vector3(size.x, 1.0, size.z)
	cs.shape = box
	cs.position = Vector3(bounds.get_center().x, -0.5, bounds.get_center().z)
	lawn.add_child(cs)
	var pmat := PhysicsMaterial.new()
	pmat.bounce = 0.1
	pmat.friction = 1.0
	lawn.physics_material_override = pmat
	add_child(lawn)
	var mi := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(size.x * 3.0, size.z * 3.0)
	mi.mesh = pm
	var m := StandardMaterial3D.new()
	m.albedo_color = LAWN_COLOR
	m.roughness = 1.0
	mi.material_override = m
	mi.position = Vector3(bounds.get_center().x, 0.0, bounds.get_center().z)
	parent.add_child(mi)
	# Vodna kotanja: trata nad ribnikom je izrezana z modro ploščo, ki leži malo višje.
	var oob := get_node_or_null("OutOfBounds") as Area3D
	if oob:
		var ocs := CollisionShape3D.new()
		var obox := BoxShape3D.new()
		obox.size = Vector3(size.x * 3.0, 4.0, size.z * 3.0)
		ocs.shape = obox
		ocs.position = Vector3(bounds.get_center().x, -1.8, bounds.get_center().z)
		oob.add_child(ocs)


func _place_markers() -> void:
	var s := tuning.world_scale
	var tee := get_node_or_null("Tee") as Marker3D
	if tee:
		tee.position = tee_position
	var cup := get_node_or_null("Cup") as Area3D
	if cup:
		cup.position = cup_position
		var cs := CollisionShape3D.new()
		var cyl := CylinderShape3D.new()
		cyl.radius = tuning.cup_radius
		cyl.height = 0.4
		cs.shape = cyl
		cup.add_child(cs)
		# Zastavica s številko luknje
		var flag_scene := load("res://models/flag-red.glb") as PackedScene
		var flag := flag_scene.instantiate() as Node3D
		flag.scale = Vector3.ONE * s * 0.9
		flag.position = Vector3(0, -CUP_DEPTH * s, 0)
		flag.rotation.y = deg_to_rad(tee_yaw + 90.0)
		cup.add_child(flag)
		var lbl := Label3D.new()
		lbl.name = "FlagNumber"
		lbl.text = str(get_meta("hole_number", ""))
		lbl.font_size = 96
		lbl.pixel_size = 0.004 * s
		lbl.outline_size = 18
		lbl.modulate = Color.WHITE
		lbl.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
		lbl.position = Vector3(0, 0.88 * s, 0)
		lbl.no_depth_test = false
		cup.add_child(lbl)
		# Obroč za »Majhno luknjo« (dodatek dneva): vizualno zoža luknjo.
		var ring := MeshInstance3D.new()
		ring.name = "SmallRing"
		var tm := TorusMesh.new()
		tm.inner_radius = tuning.cup_radius * tuning.small_cup_scale
		tm.outer_radius = tuning.cup_radius * 1.02
		tm.rings = 24
		ring.mesh = tm
		ring.scale = Vector3(1, 0.08, 1)
		ring.position = Vector3(0, 0.005, 0)
		var rm := StandardMaterial3D.new()
		rm.albedo_color = Color(0.95, 0.95, 0.9)
		ring.material_override = rm
		ring.visible = false
		cup.add_child(ring)


func set_hole_number(n: int) -> void:
	set_meta("hole_number", n)
	var lbl := get_node_or_null("Cup/FlagNumber") as Label3D
	if lbl:
		lbl.text = str(n)


func _build_deco(parent: Node3D) -> void:
	var s := tuning.world_scale
	for line in deco:
		var p := line.strip_edges().split(" ", false)
		if p.size() < 3:
			continue
		var packed := load("res://models/nature/%s.glb" % p[0]) as PackedScene
		if packed == null:
			continue
		var inst := packed.instantiate() as Node3D
		var k := float(p[4]) if p.size() > 4 else 1.0
		inst.scale = Vector3.ONE * s * k
		inst.rotation.y = deg_to_rad(float(p[3]) if p.size() > 3 else 0.0)
		inst.position = Vector3(float(p[1]) * s, 0.0, float(p[2]) * s)
		parent.add_child(inst)
		_tint_leaves(inst)


## Kenneyjeve krošnje so turkizne in se zlijejo s stezo — obarvaj jih v toplejšo zeleno.
static var _leaf_mats: Dictionary = {}

func _tint_leaves(node: Node) -> void:
	if node is MeshInstance3D:
		var mi := node as MeshInstance3D
		for i in mi.mesh.get_surface_count():
			var m := mi.mesh.surface_get_material(i) as BaseMaterial3D
			if m == null or not (m.resource_name.to_lower().contains("leaf") or m.resource_name == "grass"):
				continue
			var key := m.resource_name
			if not _leaf_mats.has(key):
				var nm := m.duplicate() as BaseMaterial3D
				nm.albedo_color = Color(0.18, 0.42, 0.16) if key.to_lower().contains("dark") else (Color(0.34, 0.66, 0.24) if key == "grass" else Color(0.26, 0.56, 0.2))
				_leaf_mats[key] = nm
			mi.set_surface_override_material(i, _leaf_mats[key])
	for c in node.get_children():
		_tint_leaves(c)


## Pot za reševalca kot zaporedje točk v svetu.
func route_points() -> PackedVector3Array:
	var s := tuning.world_scale
	var out := PackedVector3Array()
	out.append(tee_position)
	for r in route:
		var xz := r.split(",")
		if xz.size() == 2:
			out.append(Vector3(float(xz[0]) * s, tee_position.y, float(xz[1]) * s))
	out.append(cup_position)
	return out


static func _on_edge(a: Vector3, b: Vector3, c: Vector3, o: Vector3, edge: float) -> bool:
	var ok_x := absf(a.x - o.x) >= edge and absf(b.x - o.x) >= edge and absf(c.x - o.x) >= edge
	var ok_z := absf(a.z - o.z) >= edge and absf(b.z - o.z) >= edge and absf(c.z - o.z) >= edge
	return ok_x or ok_z
