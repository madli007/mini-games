extends SceneTree

## Razvojno orodje: izmeri višine Kenneyjevih kosov (mreža žarkov navzdol).
## godot --headless --script res://tools/probe_tiles.gd -- straight hole-round

func _init() -> void:
	call_deferred(&"_run")


func _run() -> void:
	var names := OS.get_cmdline_user_args()
	if names.is_empty():
		names = PackedStringArray(["straight", "hole-round", "windmill", "ramp", "corner", "start", "end", "open"])
	var world := Node3D.new()
	root.add_child(world)
	var x := 0.0
	var bodies := {}
	for n in names:
		var scene := load("res://models/%s.glb" % n) as PackedScene
		var inst := scene.instantiate() as Node3D
		var faces := PackedVector3Array()
		_collect(inst, Transform3D.IDENTITY, faces)
		inst.free()
		var shape := ConcavePolygonShape3D.new()
		shape.set_faces(faces)
		shape.backface_collision = true
		var body := StaticBody3D.new()
		var cs := CollisionShape3D.new()
		cs.shape = shape
		body.add_child(cs)
		body.position = Vector3(x, 0, 0)
		world.add_child(body)
		bodies[n] = x
		x += 3.0
	await physics_frame
	await physics_frame
	var space := world.get_world_3d().direct_space_state
	if OS.get_environment("PROBE_MODE") == "side":
		for n in names:
			print("== side ", n, " (x: zadetek ob žarku vzdolž +z na višini 0.1)")
			var ox2: float = bodies[n]
			var row2 := ""
			for xi in range(-10, 11):
				var p := Vector3(ox2 + xi * 0.05, 0.1, -1.0)
				var hit := space.intersect_ray(PhysicsRayQueryParameters3D.create(p, p + Vector3(0, 0, 2.0)))
				row2 += "  . " if hit.is_empty() else "%4d" % int(round(hit.position.z * 1000.0))
			print(row2)
		for n in names:
			print("== fine ", n)
			var ox3: float = bodies[n]
			for zi in range(-8, 9):
				var r3 := ""
				for xi in range(-8, 9):
					var p := Vector3(ox3 + xi * 0.01, 3.0, zi * 0.01)
					var hit := space.intersect_ray(PhysicsRayQueryParameters3D.create(p, p + Vector3.DOWN * 6.0))
					r3 += "  . " if hit.is_empty() else "%4d" % int(round(hit.position.y * 1000.0))
				print(r3)
		quit(0)
		return
	for n in names:
		print("== ", n)
		var ox: float = bodies[n]
		for zi in range(-10, 11):
			var row := ""
			for xi in range(-10, 11):
				var p := Vector3(ox + xi * 0.05, 3.0, zi * 0.05)
				var q := PhysicsRayQueryParameters3D.create(p, p + Vector3.DOWN * 6.0)
				var hit := space.intersect_ray(q)
				if hit.is_empty():
					row += "  . "
				else:
					row += "%4d" % int(round(hit.position.y * 1000.0))
			print(row)
	quit(0)


func _collect(node: Node, xf: Transform3D, faces: PackedVector3Array) -> void:
	var t := xf
	if node is Node3D:
		t = xf * (node as Node3D).transform
	if node is MeshInstance3D:
		var mesh := (node as MeshInstance3D).mesh
		if mesh != null:
			var f := mesh.get_faces()
			for v in f:
				faces.append(t * v)
	for c in node.get_children():
		_collect(c, t, faces)
