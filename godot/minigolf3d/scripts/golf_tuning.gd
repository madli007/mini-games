class_name GolfTuning
extends Resource

## Vse fizikalne nastavitve na enem mestu (resources/golf_tuning.tres). Enote: metri, sekunde (glej CourseGeom).
## Ob spremembi, ki vpliva na rezultate: ponovno reši luknje (tools/godot-export.ps1 -Solve) in povečaj FIZIKA v
## games/minigolf3d/logic.js, da se lestvica in posnetki ne mešajo s starimi.

@export_group("Krogla")
@export var ball_radius: float = 0.14
@export var gravity: float = 16.0

@export_group("Udarec")
## Hitrost pri polni moči (m/s). Na ravni travi je to ~55 m poti.
@export var max_shot_speed: float = 12.5
## Najmanjša moč, ki še šteje kot udarec (pod njo je preklic).
@export var min_power: float = 0.02

@export_group("Podlaga")
## Kotalni upor (pojemek = koeficient × gravitacija).
@export var roll_grass: float = 0.066
@export var roll_sand: float = 0.42
@export var roll_ice: float = 0.016
## Trenje pri zdrsu na točki stika.
@export var slide_grass: float = 0.55
@export var slide_sand: float = 0.8
@export var slide_ice: float = 0.05
## Dodatno dušenje, sorazmerno s hitrostjo (1/s).
@export var drag: float = 0.05
@export var floor_bounce: float = 0.38

@export_group("Ovire")
@export var bumper_kick: float = 2.4
@export var boost_accel: float = 26.0
@export var boost_speed: float = 9.5
@export var mill_period: float = 4.6

@export_group("Luknja")
@export var cup_radius: float = 0.3

@export_group("Ustavitev")
@export var stop_speed: float = 0.05
@export var stop_time: float = 0.25
@export var shot_timeout: float = 20.0

@export_group("Igra")
@export var max_over_par: int = 4
@export var wind_accel: float = 0.5
@export var low_gravity_scale: float = 0.55
@export var small_cup_scale: float = 0.75
@export var fast_mill_scale: float = 1.7
