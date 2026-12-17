extends SceneTree
func _init() -> void:
	var B: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://assets/bench.json"))
	var ref: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://assets/bench_js_result.json"))
	var P = load("res://simport.gd").new()
	P.run(B, 600)
	var r: Dictionary = P.run(B, 3600)
	var mx := 0.0
	var worst := ""
	for k in ref:
		for f in ["water", "temp", "o2", "co2", "fire"]:
			var d: float = abs(float(ref[k][f]) - float(r["rooms"][k][f]))
			if d > mx:
				mx = d
				worst = k + " " + f
	print("GDScript 3600回 %.1f ms  1回 %.1f µs  JS とのちがい（最大）%s %s" % [r["ms"], r["per"] * 1000.0, str(mx), worst])
	quit()
