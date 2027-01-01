class_name GhostCodec
extends RefCounted

## Ghost luknje = posnetek položajev krogle (10 vzorcev/s), ne seznam udarcev — fizika ni nujno enaka
## med napravami. Zapis (base64):
##   u8 verzija (2; 1 = stara fizika, se ne predvaja) · u8 število udarcev · za vsak udarec: u16 število vzorcev, nato vzorci
##   int16 x, y, z v centimetrih glede na tee. ~6 B na vzorec → 10 s kotaljenja ≈ 600 B (base64 ≈ 800 znakov).

const VERSION := 2


static func encode(shots: Array, origin: Vector3) -> String:
	var buf := StreamPeerBuffer.new()
	buf.big_endian = false
	buf.put_u8(VERSION)
	var n := mini(shots.size(), 255)
	buf.put_u8(n)
	for i in n:
		var frames: Array = shots[i]
		var c := mini(frames.size(), 65535)
		buf.put_u16(c)
		for k in c:
			var p: Vector3 = frames[k] - origin
			buf.put_16(clampi(roundi(p.x * 100.0), -32768, 32767))
			buf.put_16(clampi(roundi(p.y * 100.0), -32768, 32767))
			buf.put_16(clampi(roundi(p.z * 100.0), -32768, 32767))
	return Marshalls.raw_to_base64(buf.data_array)


## Vrne seznam udarcev (vsak je Array[Vector3]) ali prazen seznam, če zapis ni veljaven.
static func decode(data: String, origin: Vector3) -> Array:
	var out: Array = []
	if data.is_empty() or data.length() > 60000:
		return out
	var raw := Marshalls.base64_to_raw(data)
	if raw.size() < 2:
		return out
	var buf := StreamPeerBuffer.new()
	buf.big_endian = false
	buf.data_array = raw
	if buf.get_u8() != VERSION:
		return out
	var n := buf.get_u8()
	for i in n:
		if buf.get_position() + 2 > raw.size():
			return []
		var c := buf.get_u16()
		if buf.get_position() + c * 6 > raw.size():
			return []
		var frames: Array = []
		for k in c:
			var x := buf.get_16() / 100.0
			var y := buf.get_16() / 100.0
			var z := buf.get_16() / 100.0
			frames.append(origin + Vector3(x, y, z))
		out.append(frames)
	return out
