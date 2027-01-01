class_name GolfAudio
extends Node

## Zvoki: Kenney Impact Sounds (CC0), AI posnetki ob luknji (games/minigolf3d/zvok/) + v Godotu sintetiziran pljusk.

var enabled: bool = true
var _players: Array[AudioStreamPlayer] = []
var _sounds: Dictionary = {}
var _splash: AudioStreamWAV


func _ready() -> void:
	for i in 6:
		var p := AudioStreamPlayer.new()
		add_child(p)
		_players.append(p)
	var files := {
		"putt": "impactGeneric_light_000", "putt2": "impactGeneric_light_002",
		"wall": "impactWood_light_000", "wall2": "impactWood_light_002",
		"soft": "impactSoft_medium_000", "soft2": "impactSoft_medium_001",
		"cup": "luknja", "plate": "impactPlate_light_000", "mill": "impactMetal_light_000", "tin": "impactTin_medium_000",
		"grass": "footstep_grass_000",
		"ace": "as", "birdie": "podpar", "par": "koncano",
	}
	for k in files:
		_sounds[k] = load("res://audio/%s.ogg" % files[k])
	_splash = _make_splash()


func play(name: String, volume_db: float = 0.0, pitch: float = 1.0) -> void:
	if not enabled:
		return
	var s: AudioStream = _splash if name == "splash" else _sounds.get(name)
	if s == null:
		return
	for p in _players:
		if not p.playing:
			p.stream = s
			p.volume_db = volume_db
			p.pitch_scale = pitch
			p.play()
			return
	_players[0].stream = s
	_players[0].volume_db = volume_db
	_players[0].pitch_scale = pitch
	_players[0].play()


func putt(power: float) -> void:
	play("putt" if power < 0.5 else "putt2", lerpf(-14.0, 0.0, power), lerpf(1.25, 0.85, power))


func bounce(speed: float, surface: String, kind := "rob") -> void:
	var v := clampf(speed / 10.0, 0.05, 1.0)
	var name := "wall" if randf() < 0.5 else "wall2"
	if kind == "odbijac":
		play("tin", -2.0, randf_range(0.8, 0.95))
		play("putt2", -6.0, 1.5)
		return
	if kind == "mlin":
		name = "plate"
	elif surface == "pesek":
		name = "soft"
	play(name, lerpf(-22.0, -2.0, v), randf_range(0.92, 1.1) * (1.15 if surface == "led" else 1.0))


static func _make_splash() -> AudioStreamWAV:
	# Pljusk: šum z ovojnico in nizkim prepustom, ~0,6 s, 22 kHz mono 16-bit.
	var rate := 22050
	var n := int(rate * 0.6)
	var data := PackedByteArray()
	data.resize(n * 2)
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	var lp := 0.0
	var lp2 := 0.0
	for i in n:
		var t := float(i) / rate
		var env := minf(1.0, t * 60.0) * exp(-t * 6.0)
		var noise := rng.randf_range(-1.0, 1.0)
		var cut := 0.08 + 0.25 * exp(-t * 8.0)
		lp += (noise - lp) * cut
		lp2 += (lp - lp2) * cut
		var bubble := sin(TAU * (380.0 + 900.0 * exp(-t * 14.0)) * t) * exp(-t * 18.0) * 0.4
		var v := clampf((lp2 * 2.2 + bubble) * env, -1.0, 1.0)
		data.encode_s16(i * 2, int(v * 30000.0))
	var w := AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS
	w.mix_rate = rate
	w.stereo = false
	w.data = data
	return w
