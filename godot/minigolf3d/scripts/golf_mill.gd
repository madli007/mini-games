class_name GolfMill
extends Node3D

## Vrtljivi mlin: Kenneyjeva krila spustimo nižje, da s konicami zapirajo vhod v tunel.
## Kot kril je odvisen samo od časa luknje (števec fizikalnih korakov), zato je enak v igri,
## v reševalcu in v testih.

const BLADE_HUB_Y := 0.58     # v enotah ploščice (Kenneyjev original: 0.96)
const BLADE_HUB_Z := -0.53
const BLADE_LEN := 0.58
const BLADE_IN := 0.06
const BLADE_W := 0.13
const BLADE_T := 0.05

var cell: Vector2i
var period: float = 3.2
var speed_scale: float = 1.0
var phase: float = 0.0
var blades_visual: Node3D
var body: AnimatableBody3D
var _tile: Node3D
var _scale: float = 4.0


func setup(blades: Node3D, tile: Node3D, s: float, phase_offset: float, period_s: float) -> void:
	blades_visual = blades
	_tile = tile
	_scale = s
	phase = phase_offset
	period = period_s
	# Krila nižje in malo pred fasado
	blades.position = Vector3(0, BLADE_HUB_Y, BLADE_HUB_Z)
	body = AnimatableBody3D.new()
	body.name = "Blades"
	body.sync_to_physics = true
	var mat := PhysicsMaterial.new()
	mat.bounce = 0.5
	body.physics_material_override = mat
	for i in 4:
		var cs := CollisionShape3D.new()
		var box := BoxShape3D.new()
		box.size = Vector3(BLADE_W, BLADE_LEN - BLADE_IN, BLADE_T * 3.0) * s
		cs.shape = box
		var a := i * PI * 0.5
		var mid := (BLADE_IN + BLADE_LEN) * 0.5 * s
		cs.transform = Transform3D(Basis(Vector3.BACK, a), Vector3(-sin(a) * mid, cos(a) * mid, 0))
		body.add_child(cs)
	add_child(body)
	set_time(0.0)


func angle_at(t: float) -> float:
	return phase * TAU + t * TAU / period * speed_scale


func set_time(t: float) -> void:
	var a := angle_at(t)
	if blades_visual:
		blades_visual.rotation = Vector3(0, 0, a)
	var hub_local := Vector3(0, BLADE_HUB_Y, BLADE_HUB_Z)
	var xf := _tile.transform
	var hub_world := xf * hub_local
	var rot_basis := xf.basis.orthonormalized() * Basis(Vector3.BACK, a)
	body.global_transform = Transform3D(rot_basis, hub_world)


## Perioda zapiranja v fizikalnih korakih (4 krila → štirikrat na obrat).
func ticks_per_cycle(ticks_per_second: int) -> int:
	return maxi(1, roundi(period / speed_scale / 4.0 * ticks_per_second))
