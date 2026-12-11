class_name GolfBridge
extends Node

## Most Godot ↔ JS (games/minigolf3d/bridge.js). Sporočila so JSON: { v, type, data }.
##
## JS → Godot (en vhod: povratni klic, ki ga Godot registrira z window.minigolf3dBridge.register(cb)):
##   startHole { hole, holeId, players, mods, seed, ghosts?, bot? }, pause, resume, setSettings { quality, sound, aimAssist },
##   map (pogled od zgoraj), undo (vadba: ponovi udarec), recenter
## Godot → JS (en izhod: window.minigolf3dBridge.emit(json)):
##   ready { version, holes }, shot { player, strokes }, holeDone { player, strokes, penalties, ace, wallBounces, … },
##   ghostFrame { hole, player, data }, holeComplete { hole }, event { kind, text }, pauseRequest, error { message }
## Brez brskalnika (OS.has_feature("web") == false) most sporočila le zapisuje v `sent` (za teste).

signal command(type: String, data: Dictionary)

const VERSION := 1

var sent: Array[Dictionary] = []
var web: bool = false
var _callback: JavaScriptObject
var _iface: JavaScriptObject


func _ready() -> void:
	web = OS.has_feature("web")
	if web:
		_callback = JavaScriptBridge.create_callback(_on_js)
		_iface = JavaScriptBridge.get_interface("minigolf3dBridge")
		if _iface == null:
			push_error("window.minigolf3dBridge ne obstaja")
			return
		_iface.register(_callback)


static func make(type: String, data: Dictionary = {}) -> Dictionary:
	return { "v": VERSION, "type": type, "data": data }


func send(type: String, data: Dictionary = {}) -> Dictionary:
	var msg := make(type, data)
	sent.append(msg)
	if sent.size() > 200:
		sent.pop_front()
	if web and _iface != null:
		_iface.emit(JSON.stringify(msg))
	return msg


## Sporočilo iz JS (niz JSON). Javno, da ga lahko kličejo testi.
func receive(json: String) -> void:
	var parsed = JSON.parse_string(json)
	if typeof(parsed) != TYPE_DICTIONARY:
		send("error", { "message": "neveljavno sporočilo" })
		return
	var msg: Dictionary = parsed
	if int(msg.get("v", 0)) != VERSION:
		send("error", { "message": "napačna verzija sporočila %s" % str(msg.get("v"))})
		return
	var data = msg.get("data", {})
	command.emit(str(msg.get("type", "")), data if typeof(data) == TYPE_DICTIONARY else {})


func _on_js(args: Array) -> void:
	if args.is_empty():
		return
	receive(str(args[0]))


## Sestavi holeDone (oblika je preverjena v tests/bridge_test.gd).
static func hole_done_data(res: Dictionary) -> Dictionary:
	return {
		"player": int(res.get("player", 0)),
		"hole": int(res.get("hole", 0)),
		"par": int(res.get("par", 0)),
		"strokes": int(res.get("strokes", 0)),
		"penalties": int(res.get("penalties", 0)),
		"ace": bool(res.get("ace", false)),
		"wallBounces": int(res.get("wallBounces", 0)),
		"capped": bool(res.get("capped", false)),
		"mill": res.get("mill", {}),
	}
