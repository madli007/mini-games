class_name GolfHole
extends Node3D

## Ena luknja (prizor holes/hole_NN.tscn). Zapis v izvoženih poljih prebere CourseGeom (oblika je opisana tam),
## izris naredi CourseBuilder, fiziko BallSim. Zato nova luknja ne potrebuje modelov ali trkalnikov.

@export var par: int = 2
@export var title: String = ""
## Začetna smer kamere (stopinje; 0 = −z, 90 = +x).
@export var tee_yaw: float = 0.0
## "jutro" | "jesen" | "vecer" (glej Okolje.TEME)
@export var tema: String = "jutro"
@export var tee: Vector2 = Vector2.ZERO
@export var luknja: Vector2 = Vector2.ZERO
@export var celice: PackedStringArray = PackedStringArray()
@export var voda: PackedStringArray = PackedStringArray()
@export var relief: PackedStringArray = PackedStringArray()
@export var ovire: PackedStringArray = PackedStringArray()
## Okras: "<model> <x> <z> <zasuk> <merilo>" (modeli v models/); drevje in cvetje okoli steze se doda samo.
@export var okras: PackedStringArray = PackedStringArray()
## Pot od tee do luknje (celice "x,z"); uporablja jo le reševalec kot hevristiko.
@export var pot: PackedStringArray = PackedStringArray()

var tuning: GolfTuning
var geom: CourseGeom
var mills: Array[GolfMill] = []
var builder: CourseBuilder

var tee_position: Vector3:
	get: return geom.tee
var cup_position: Vector3:
	get: return geom.cup
var bounds: AABB:
	get: return geom.bounds


func build_geom(t: GolfTuning) -> void:
	tuning = t
	geom = CourseGeom.create({ "celice": celice, "voda": voda, "relief": relief, "ovire": ovire, "tee": tee, "luknja": luknja }, t)


## Izris (v testih in reševalcu ga ni).
func build_visuals(number: int) -> void:
	builder = CourseBuilder.new()
	builder.name = "Izris"
	add_child(builder)
	builder.build(self, number)
	for m in geom.mills:
		var node := GolfMill.new()
		add_child(node)
		node.setup(geom, m)
		mills.append(node)


func set_time(t: float) -> void:
	for m in mills:
		m.set_time(t)
	if builder != null:
		builder.set_time(t)


func cup_radius() -> float:
	return geom.cup_radius


## Ali je točka nad stezo (ne v vodi, ne na trati) — za varno mesto po preteku časa.
func is_course_cell(p: Vector3) -> bool:
	return geom.cells.has(CourseGeom.cell_of(p.x, p.z))


## Pot za reševalca kot zaporedje točk v svetu.
func route_points() -> PackedVector3Array:
	var out := PackedVector3Array()
	out.append(geom.tee)
	for r in pot:
		var xz := r.split(",")
		if xz.size() == 2:
			out.append(Vector3(float(xz[0]) * CourseGeom.CELL, geom.tee.y, float(xz[1]) * CourseGeom.CELL))
	out.append(geom.cup)
	return out


## Smer (stopinje), kamor se splača gledati s točke `p`: nekaj metrov naprej po poti oziroma kar v luknjo.
func yaw_ahead(p: Vector3) -> float:
	var goal := geom.cup
	if Vector2(p.x - goal.x, p.z - goal.z).length() > 6.0:
		var pts := route_points()
		var best := 1e9
		var at := 0
		var q := p
		for i in pts.size() - 1:
			var c := Geometry3D.get_closest_point_to_segment(p, pts[i], pts[i + 1])
			var d := Vector2(c.x - p.x, c.z - p.z).length()
			if d < best - 0.01:
				best = d
				at = i
				q = c
		var left := 5.0
		for i in range(at, pts.size() - 1):
			var l := q.distance_to(pts[i + 1])
			if l >= left:
				q = q.lerp(pts[i + 1], left / l)
				left = 0.0
				break
			left -= l
			q = pts[i + 1]
		goal = q
	var v := goal - p
	return rad_to_deg(atan2(v.x, -v.z))
