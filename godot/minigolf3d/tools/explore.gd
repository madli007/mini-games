extends SceneTree

## Razvojno orodje: udari na luknji z več močmi in izpiše izid.  -- <hole_id> <kot> <moč1,moč2,…>

func _init() -> void:
	call_deferred(&"_run")


func _run() -> void:
	var args := OS.get_cmdline_user_args()
	var hid := args[0] if args.size() > 0 else "hole_01"
	var ang := float(args[1]) if args.size() > 1 else 0.0
	var powers := (args[2] if args.size() > 2 else "0.1,0.2,0.3,0.4,0.5,0.7,1.0").split(",")
	for ps in powers:
		var s := TestUtil.session_for(root, hid)
		await physics_frame
		var start := s.ball().global_position
		s.shoot(ang, float(ps))
		var maxv := 0.0
		var n := 0
		var trace := ""
		while n < 3000:
			await physics_frame
			n += 1
			maxv = maxf(maxv, s.ball().global_position.y)
			if n % 20 == 0:
				var p := s.ball().global_position
				trace += " (z%.1f y%.3f v%.2f g%d)" % [p.z, p.y, s.ball().speed(), int(s.ball().grounded)]
			if s.state != "roll" and s.state != "sink" and s.state != "penalty":
				break
		var p2 := s.ball().global_position
		print("moč %s: ticks %d state %s strokes %d holed %s pos (%.2f, %.2f, %.2f) dist %.2f maxy %.2f cup %s" % [ps, n, s.state, s.pdata[0].strokes, s.pdata[0].holed, p2.x, p2.y, p2.z, p2.distance_to(start), maxv, s.hole.cup_position])
		if ps == powers[0]:
			print("  sled:", trace)
		s.queue_free()
		await physics_frame
	quit(0)
