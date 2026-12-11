class_name Commentary
extends RefCounted

## Slovenski komentator (napisi v HUD-u). Vsaka kategorija ima več vrstic; izbor je naključen.

const LINES := {
	"ace": ["Luknja v enem! Kdo te je učil?", "En udarec, ena legenda.", "To pa ni bila sreča … ali pač?", "Luknja v enem! Zastavica je kar zardela."],
	"birdie": ["Ptiček! Lepo zaigrano.", "Pod parom — čestitke.", "Tako se to dela."],
	"par": ["Par. Solidno in brez drame.", "Točno po načrtu."],
	"bogey": ["Bogi. Naslednja bo boljša.", "Eden preveč, a kdo šteje … aja, mi."],
	"bad": ["Ta luknja ti ni bila všeč.", "Pozabimo na to in gremo naprej."],
	"water": ["Kopanje je bilo neplanirano.", "Pljusk! Krogla se je šla hladit.", "Ribe so dobile novo igračo.", "Voda: 1, ti: 0."],
	"out": ["Krogla je šla na izlet.", "Malo preveč navdušenja.", "Čez rob! Trata je lepa, a ni del igrišča."],
	"lip": ["Prehitro!", "Prehitro! Luknja jo je izpljunila.", "Prehitro — čez luknjo kot vlak."],
	"near": ["Mimo za las!", "Tako blizu …", "Še centimeter!"],
	"bounces": ["Biljard ali minigolf?", "Odboj, odboj, odboj … zadetek!", "Trik strel! Robovi so ti prijatelji."],
	"mill": ["Mlin je rekel ne.", "Krila so bila hitrejša.", "Tok, tok — mlin vrača."],
	"mill_pass": ["Skozi mlin kot po maslu.", "Mlinar pozdravlja!"],
	"sand": ["V pesku se ne kotali dobro.", "Peščena zamuda."],
	"timeout": ["Krogla se ni hotela ustaviti — postavili smo jo nazaj."],
	"capped": ["Dovolj za to luknjo. Gremo naprej.", "Največ udarcev — naslednja luknja bo prijaznejša."],
	"long": ["Kakšen dolg strel!", "Od daleč in naravnost noter!"],
}

var _rng := RandomNumberGenerator.new()


func _init(seed_value: int = 0) -> void:
	_rng.seed = seed_value if seed_value != 0 else int(Time.get_ticks_usec())


func pick(kind: String) -> String:
	var arr: Array = LINES.get(kind, [])
	if arr.is_empty():
		return ""
	return arr[_rng.randi_range(0, arr.size() - 1)]


static func count() -> int:
	var n := 0
	for k in LINES:
		n += (LINES[k] as Array).size()
	return n


static func score_name(strokes: int, par: int) -> String:
	if strokes == 1:
		return "Luknja v enem!"
	var d := strokes - par
	match d:
		-3: return "Albatros"
		-2: return "Orel"
		-1: return "Ptiček"
		0: return "Par"
		1: return "Bogi"
		2: return "Dvojni bogi"
	if d < -3:
		return "Kondor"
	return "+%d" % d
