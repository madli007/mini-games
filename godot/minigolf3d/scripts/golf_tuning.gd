class_name GolfTuning
extends Resource

## Vse fizikalne nastavitve na enem mestu (resources/golf_tuning.tres).
## Enote: svet je Kenneyjev komplet, povečan za `world_scale` (ena ploščica = world_scale metrov).

@export_group("Svet")
## Povečava Kenneyjevih kosov (ploščica 1 × 1 → world_scale × world_scale m).
@export var world_scale: float = 4.0
## Polmer krogle v svetu (Kenneyjeva krogla ima 0,035 × world_scale).
@export var ball_radius: float = 0.14
@export var ball_mass: float = 0.05

@export_group("Udarec")
## Hitrost pri polni moči (m/s).
@export var max_shot_speed: float = 17.0
## Najmanjša moč, ki še šteje kot udarec (pod njo je preklic).
@export var min_power: float = 0.04

@export_group("Kotaljenje")
## Kotalni upor (pojemek = koeficient × gravitacija) po podlagi.
@export var roll_grass: float = 0.065
@export var roll_sand: float = 0.42
@export var roll_ice: float = 0.018
## Dodatno dušenje hitrosti (1/s) — majhno, da se krogla ne kotali v neskončnost.
@export var linear_damp: float = 0.03
## Prožnost robov (odboj) in tal (pristanek po skoku).
@export var bounce: float = 0.62
@export var floor_bounce: float = 0.12
@export var friction: float = 0.5

@export_group("Luknja")
## Krogla pade v luknjo, če je center bliže od (polmer luknje − capture_margin) in je hitrost pod mejo.
@export var cup_radius: float = 0.26
@export var capture_margin: float = 0.02
@export var capture_speed: float = 3.4
## Nad to hitrostjo krogla na luknji zapiše »Prehitro!«.
@export var lip_message_speed: float = 3.4

@export_group("Ustavitev")
@export var stop_speed: float = 0.12
@export var stop_time: float = 0.3
@export var flat_normal_y: float = 0.985
@export var shot_timeout: float = 12.0

@export_group("Igra")
@export var max_over_par: int = 4
@export var mill_period: float = 3.2
@export var wind_accel: float = 0.55
@export var low_gravity_scale: float = 0.62
@export var small_cup_scale: float = 0.72
@export var fast_mill_scale: float = 1.8
