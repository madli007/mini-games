class_name Okolje
extends Node3D

## Nebo, sonce, meglica in barve teme (jutro, jesen, večer). Smer sonca se ujema s soncem na panorami
## (tools/blender_teksture.py).

const TEME := {
	"jutro": {
		"nebo": "nebo_jutro", "az": -122.0, "el": 46.0, "sonce": Color(1.0, 0.95, 0.84), "moc": 1.12,
		"amb": Color(0.66, 0.76, 0.92), "amb_moc": 0.6, "megla": Color(0.72, 0.84, 0.92),
		"steza": Color("2b7d43"), "rob": Color("9a6237"), "zid": Color("b3aa9a"), "trata": Color("41692a"), "trata2": Color("6c8c38"),
		"listje": [Color(1, 1, 1), Color(0.86, 1.0, 0.8), Color(1.1, 1.05, 0.75)], "drevesa": ["drevo_a", "drevo_b", "breza", "smreka"],
		"roze": ["roze_bele", "roze_rumene", "roze_rdece"],
	},
	"jesen": {
		"nebo": "nebo_jesen", "az": 118.0, "el": 34.0, "sonce": Color(1.0, 0.86, 0.64), "moc": 1.3,
		"amb": Color(0.72, 0.72, 0.84), "amb_moc": 0.6, "megla": Color(0.88, 0.81, 0.71),
		"steza": Color("35794c"), "rob": Color("7c4630"), "zid": Color("b08f78"), "trata": Color("646a2e"), "trata2": Color("968540"),
		"listje": [Color(2.1, 0.78, 0.5), Color(1.9, 1.05, 0.5), Color(1.35, 0.95, 0.7), Color(2.2, 0.5, 0.45)], "drevesa": ["drevo_a", "drevo_b", "breza", "smreka", "drevo_a"],
		"roze": ["roze_modre", "roze_rumene", "roze_bele"],
	},
	"vecer": {
		"nebo": "nebo_vecer", "az": -68.0, "el": 22.0, "sonce": Color(1.0, 0.70, 0.45), "moc": 1.55,
		"amb": Color(0.62, 0.56, 0.86), "amb_moc": 0.72, "megla": Color(0.86, 0.60, 0.52),
		"steza": Color("2a8062"), "rob": Color("93613f"), "zid": Color("8f8796"), "trata": Color("3f6b39"), "trata2": Color("6f8a42"),
		"listje": [Color(0.85, 0.95, 0.8), Color(1.05, 0.9, 0.7), Color(0.7, 0.9, 0.85)], "drevesa": ["smreka", "drevo_b", "smreka", "drevo_a"],
		"roze": ["roze_modre", "roze_bele", "roze_rdece"],
	},
}

var env := WorldEnvironment.new()
var sun := DirectionalLight3D.new()
var _sky := PanoramaSkyMaterial.new()


static func tema(name: String) -> Dictionary:
	return TEME.get(name, TEME.jutro)


func _ready() -> void:
	var e := Environment.new()
	var s := Sky.new()
	s.sky_material = _sky
	s.radiance_size = Sky.RADIANCE_SIZE_64
	s.process_mode = Sky.PROCESS_MODE_QUALITY
	e.background_mode = Environment.BG_SKY
	e.sky = s
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	e.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	e.tonemap_white = 1.9
	e.fog_enabled = true
	e.fog_density = 0.0036
	e.fog_sky_affect = 0.0
	env.environment = e
	add_child(env)
	sun.shadow_bias = 0.04
	sun.shadow_normal_bias = 1.2
	sun.shadow_blur = 1.2
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.directional_shadow_split_1 = 0.32
	sun.directional_shadow_max_distance = 28.0
	sun.shadow_opacity = 0.92
	add_child(sun)
	set_tema("jutro")


func set_tema(name: String) -> void:
	var t := tema(name)
	_sky.panorama = load("res://textures/%s.webp" % t.nebo)
	var az := deg_to_rad(t.az)
	var el := deg_to_rad(t.el)
	sun.basis = Basis.looking_at(-Vector3(cos(el) * sin(az), sin(el), -cos(el) * cos(az)))
	sun.light_color = t.sonce
	sun.light_energy = t.moc
	var e := env.environment
	e.ambient_light_color = t.amb
	e.ambient_light_energy = t.amb_moc
	e.fog_light_color = t.megla


func set_quality(high: bool) -> void:
	sun.shadow_enabled = high
