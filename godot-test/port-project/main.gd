extends Node2D
# バトルシップコマンダー Godot 移行の試し：整備の「艦内の図」（巡洋艦・水兵187人）
# 部屋・船体の絵は今のゲームの絵をそのまま書き出したもの。水兵の絵も今のゲームの絵。

var font: Font
var base_tex: Texture2D
var crew_tex: Texture2D
var fire_tex: Texture2D
var hit_tex: Texture2D
var soft: GradientTexture2D
var fire_meta: Dictionary
var hit_meta: Dictionary
var D: Dictionary
var OX := 0.0
var OY := 0.0
var CS := 56.0
var SEA_Y := 323.0
var POSES: Array = []
var ACOLS := 22

var rooms: Array = []          # 部屋の状態
var room_by_id := {}
var cell_room := {}            # Vector2i -> 部屋の番号
var nbr := {}                  # Vector2i -> [Vector2i]
var sailors: Array = []
var hits: Array = []           # 被弾のさく裂 {pos, t}
var t := 0.0
var auto_hit := true
var hit_timer := 2.0
var proc_ms := 0.0
var stat_t := 0.0
var fps_hist: Array = []
var cam: Camera2D
var hud: Node2D
var dragging := false
var drag_from := Vector2.ZERO
var smoke_fx: Array = []
var bench_wait := 0
var bench_txt := ""
var bench_txt2 := ""

const TOP := 44.0   # 上の帯の高さ（今のゲームの図はその下から）

func _ready() -> void:
	font = load("res://font.ttf")
	ThemeDB.fallback_font = font
	base_tex = load("res://assets/base.png")
	crew_tex = load("res://assets/crew.png")
	fire_tex = load("res://assets/fire.webp")
	hit_tex = load("res://assets/hit.webp")
	fire_meta = JSON.parse_string(FileAccess.get_file_as_string("res://assets/fire.json"))
	hit_meta = JSON.parse_string(FileAccess.get_file_as_string("res://assets/hit.json"))
	D = JSON.parse_string(FileAccess.get_file_as_string("res://assets/ship.json"))
	OX = D["o"]["x"]
	OY = D["o"]["y"]
	CS = D["o"]["cs"]
	SEA_Y = D["seaY"]
	POSES = D["poses"]
	ACOLS = int(D["cols"])
	randomize()
	soft = GradientTexture2D.new()
	soft.width = 32
	soft.height = 32
	soft.fill = GradientTexture2D.FILL_RADIAL
	soft.fill_from = Vector2(0.5, 0.5)
	soft.fill_to = Vector2(1.0, 0.5)
	var sg := Gradient.new()
	sg.set_color(0, Color(1, 1, 1, 1))
	sg.set_color(1, Color(1, 1, 1, 0))
	soft.gradient = sg
	_build_ship()
	_build_crew()
	# 煙突の煙
	for fx in [Vector2(714, 205), Vector2(830, 205)]:
		var p := _smoke(fx, 60, 4.0, Color(0.32, 0.31, 0.3, 0.5))
		add_child(p)
		p.emitting = true
	cam = Camera2D.new()
	cam.anchor_mode = Camera2D.ANCHOR_MODE_FIXED_TOP_LEFT
	add_child(cam)
	cam.make_current()
	cam.position = Vector2(0, -TOP)
	var layer := CanvasLayer.new()
	add_child(layer)
	hud = HudLayer.new()
	hud.main = self
	layer.add_child(hud)
	if OS.has_feature("web"):
		JavaScriptBridge.eval("window.gdReady=performance.now();", true)

func _build_ship() -> void:
	for r in D["rooms"]:
		var st := {"id": r["id"], "t": r["t"], "n": r["n"], "c": int(r["c"]), "d": int(r["d"]), "w": int(r["w"]), "h": int(r["h"]),
			"water": 0.0, "fire": 0.0, "hole": 0.0, "patch": 0.0, "hp": 100.0, "smk": null, "part": r["part"]}
		st["rect"] = Rect2(OX + st["c"] * CS, OY + st["d"] * CS, st["w"] * CS, st["h"] * CS)
		var i := rooms.size()
		rooms.append(st)
		room_by_id[r["id"]] = i
		for cl in r["cells"]:
			cell_room[Vector2i(int(cl[0]), int(cl[1]))] = i
	# 歩ける道：部屋の中のとなりのマス＋扉（h）・はしご口（v）
	for k in cell_room:
		nbr[k] = []
	for k in cell_room:
		var cl: Vector2i = k
		for dd in [Vector2i(1, 0), Vector2i(0, 1)]:
			var n2: Vector2i = cl + dd
			if cell_room.has(n2) and cell_room[n2] == cell_room[cl]:
				nbr[cl].append(n2)
				nbr[n2].append(cl)
	for e in D["edges"]:
		var c := int(e["c"])
		var d := int(e["d"])
		var a: Vector2i
		var b := Vector2i(c, d)
		if e["k"] == "h":
			a = Vector2i(c - 1, d)
		else:
			a = Vector2i(c, d - 1)
		if nbr.has(a) and nbr.has(b):
			nbr[a].append(b)
			nbr[b].append(a)

func _cell_floor(cl: Vector2i) -> Vector2:
	return Vector2(OX + (cl.x + 0.5) * CS, OY + (cl.y + 1) * CS - 3)

func _build_crew() -> void:
	var count := {}
	for m in D["crew"]:
		var cl := Vector2i(int(m["c"]), int(m["d"]))
		var key := str(m["id"])
		var pos: Vector2
		if D["pp"].has(key):
			pos = Vector2(D["pp"][key][0], D["pp"][key][1])
		else:
			var n: int = count.get(cl, 0)
			count[cl] = n + 1
			pos = Vector2(OX + (cl.x + 0.15 + fmod(n * 0.29, 0.75)) * CS, OY + (cl.y + 1) * CS - 3)
		sailors.append({"id": int(m["id"]), "k": int(m["k"]), "dc": m["dc"], "home": pos, "home_cell": cl,
			"pos": pos, "cell": cl, "path": [], "task": -1, "dir": 1, "mv": 0, "work": false, "ph": randf() * 4.0})

func _smoke(pos: Vector2, amount: int, life: float, col: Color) -> CPUParticles2D:
	var p := CPUParticles2D.new()
	p.position = pos
	p.amount = amount
	p.lifetime = life
	p.emitting = false
	p.texture = soft
	p.direction = Vector2(-0.6, -1)
	p.spread = 15
	p.gravity = Vector2(-10, -14)
	p.initial_velocity_min = 14
	p.initial_velocity_max = 30
	p.scale_amount_min = 0.9
	p.scale_amount_max = 2.0
	var c := Curve.new()
	c.add_point(Vector2(0, 0.4))
	c.add_point(Vector2(1, 1.6))
	p.scale_amount_curve = c
	var g := Gradient.new()
	g.set_color(0, Color(col.r, col.g, col.b, 0))
	g.add_point(0.15, col)
	g.set_color(g.get_point_count() - 1, Color(col.r, col.g, col.b, 0))
	p.color_ramp = g
	p.z_index = 5
	return p

# ---------------- 被弾 ----------------
func hit_room(i: int, at: Vector2) -> void:
	var r: Dictionary = rooms[i]
	r["hp"] = max(0.0, r["hp"] - 25.0 - randf() * 25.0)
	if r["rect"].end.y > SEA_Y + CS * 0.5 and randf() < 0.65:
		r["hole"] = min(1.0, r["hole"] + 0.5)
		r["patch"] = 0.0
	if randf() < 0.75:
		r["fire"] = max(r["fire"], 0.35)
	hits.append({"pos": Vector2(at.x, r["rect"].end.y), "t": 0.0, "flip": randf() < 0.5})
	# 近くの水兵はけがをして倒れる（ここでは押しのけるだけ）
	for s in sailors:
		if s["cell"] == Vector2i(int((at.x - OX) / CS), int((at.y - OY) / CS)) and randf() < 0.3:
			s["ph"] += 2.0

func start_bench() -> void:
	bench_txt = "計算の速さを測っています…（数秒〜数十秒、画面が止まります）"
	bench_txt2 = ""
	bench_wait = 3

func _run_bench() -> void:
	var B: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://assets/bench.json"))
	var P = load("res://simport.gd").new()
	var N := 600
	P.run(B, 60)
	var r: Dictionary = P.run(B, N)
	var gd_us: float = r["per"] * 1000.0
	var js_us := -1.0
	if OS.has_feature("web"):
		var js = JavaScriptBridge.eval("window.jsBenchRun ? window.jsBenchRun(%d) : ''" % N, true)
		if typeof(js) == TYPE_STRING and js != "":
			js_us = float(JSON.parse_string(js)["per"]) * 1000.0
	# 3600回のときの JS の結果とくらべるのは重いので、同じ回数どうしの JS の結果を使う
	var same := ""
	if OS.has_feature("web"):
		var chk = JavaScriptBridge.eval("window.jsBenchCheck ? window.jsBenchCheck(%s) : ''" % JSON.stringify(_pick(r["rooms"])), true)
		if typeof(chk) == TYPE_STRING and chk != "":
			same = "計算の結果のちがい（最大）：" + chk
	if js_us > 0:
		bench_txt = "浸水＋空気の計算1回：JavaScript %.0f マイクロ秒／GDScript %.0f マイクロ秒（GDScript は %.1f 倍）" % [js_us, gd_us, gd_us / js_us]
	else:
		bench_txt = "浸水＋空気の計算1回：GDScript %.0f マイクロ秒" % gd_us
	bench_txt2 = "今のゲームはこの計算を1秒に60回します＝1秒あたり JavaScript %.0f ミリ秒／GDScript %.0f ミリ秒。%s" % [js_us * 60.0 / 1000.0, gd_us * 60.0 / 1000.0, same]
	if OS.has_feature("web"):
		JavaScriptBridge.eval("window.benchRes={gd:%.2f,js:%.2f};" % [gd_us, js_us], true)

func _pick(rooms: Dictionary) -> Dictionary:
	var o := {}
	for k in rooms:
		o[k] = {"water": rooms[k]["water"], "temp": rooms[k]["temp"], "o2": rooms[k]["o2"]}
	return o

func _process(dt: float) -> void:
	if bench_wait > 0:
		bench_wait -= 1
		if bench_wait == 0:
			_run_bench()
	var t0 := Time.get_ticks_usec()
	dt = min(dt, 0.1)
	t += dt
	if auto_hit:
		hit_timer -= dt
		if hit_timer <= 0.0:
			hit_timer = 3.0 + randf() * 3.0
			var i := randi() % rooms.size()
			var rr: Rect2 = rooms[i]["rect"]
			hit_room(i, rr.position + Vector2(randf() * rr.size.x, rr.size.y * 0.6))
	_sim_water(dt)
	_sim_fire(dt)
	_dispatch()
	_move_crew(dt)
	for h in hits:
		h["t"] += dt
	hits = hits.filter(func(h): return h["t"] < 7.5)
	proc_ms = proc_ms * 0.9 + 0.1 * (Time.get_ticks_usec() - t0) / 1000.0
	fps_hist.append(dt)
	if fps_hist.size() > 120:
		fps_hist.pop_front()
	stat_t += dt
	if stat_t > 1.0:
		stat_t = 0.0
		if OS.has_feature("web"):
			var avg := 0.0
			for v in fps_hist:
				avg += v
			avg /= fps_hist.size()
			JavaScriptBridge.eval("window.gdStat={fps:%.1f,proc:%.2f,n:%d,t:%.1f,z:%.2f};" % [1.0 / avg, proc_ms, sailors.size(), t, cam.zoom.x], true)
	queue_redraw()
	hud.queue_redraw()

# ---------------- 水 ----------------
func _surface(r: Dictionary) -> float:
	var rr: Rect2 = r["rect"]
	return rr.end.y - rr.size.y * r["water"]

func _add_px(r: Dictionary, px_area: float) -> void:
	var rr: Rect2 = r["rect"]
	r["water"] = clamp(r["water"] + px_area / (rr.size.x * rr.size.y), 0.0, 1.0)

func _sim_water(dt: float) -> void:
	for r in rooms:
		if r["hole"] > 0.0:
			var head: float = max(0.0, _surface(r) - SEA_Y) / CS
			_add_px(r, r["hole"] * sqrt(head) * CS * CS * 0.35 * dt)
		if r["water"] > 0.0 and r["fire"] <= 0.0 and r["hole"] <= 0.0:
			_add_px(r, -CS * CS * 0.01 * dt)   # ポンプ
	for e in D["edges"]:
		var a: int = room_by_id[e["a"]]
		var b: int = room_by_id[e["b"]]
		var ra: Dictionary = rooms[a]
		var rb: Dictionary = rooms[b]
		if ra["water"] <= 0.0 and rb["water"] <= 0.0:
			continue
		var floor_y := OY + (int(e["d"]) + 1) * CS
		if e["k"] == "h":
			var ha: float = max(0.0, floor_y - _surface(ra))
			var hb: float = max(0.0, floor_y - _surface(rb))
			var q: float = (ha - hb) * CS * 0.8 * dt
			_add_px(ra, -q)
			_add_px(rb, q)
		else:
			# はしご口：上の部屋の水が下へ落ちる
			var up: Dictionary = ra if ra["rect"].position.y < rb["rect"].position.y else rb
			var dn: Dictionary = rb if up == ra else ra
			var depth: float = max(0.0, (OY + int(e["d"]) * CS) - _surface(up))
			if depth > 0.0 and dn["water"] < 1.0:
				var q2: float = min(depth * CS, sqrt(depth) * CS * 2.0 * dt)
				_add_px(up, -q2)
				_add_px(dn, q2)

# ---------------- 火 ----------------
func _sim_fire(dt: float) -> void:
	for i in rooms.size():
		var r: Dictionary = rooms[i]
		var burning: bool = r["fire"] > 0.0
		if burning:
			if r["water"] > 0.2:
				r["fire"] = max(0.0, r["fire"] - dt * 0.6)
			else:
				r["fire"] = min(1.0, r["fire"] + dt * 0.03)
				r["hp"] = max(0.0, r["hp"] - dt * 0.8)
				if r["fire"] > 0.7 and randf() < dt * 0.04:
					for e in D["edges"]:
						if room_by_id[e["a"]] == i or room_by_id[e["b"]] == i:
							var j: int = room_by_id[e["b"]] if room_by_id[e["a"]] == i else room_by_id[e["a"]]
							if randf() < 0.5:
								rooms[j]["fire"] = max(rooms[j]["fire"], 0.15)
		var want: bool = r["fire"] > 0.3
		if want and r["smk"] == null:
			var rr: Rect2 = r["rect"]
			var p := _smoke(rr.position + Vector2(rr.size.x * 0.5, 8), 24, 2.5, Color(0.12, 0.11, 0.1, 0.55))
			p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
			p.emission_rect_extents = Vector2(rr.size.x * 0.4, 4)
			p.direction = Vector2(1, -0.3)
			add_child(p)
			p.emitting = true
			r["smk"] = p
		elif not want and r["smk"] != null:
			r["smk"].emitting = false

# ---------------- 応急班 ----------------
func _needs(r: Dictionary) -> bool:
	return r["fire"] > 0.0 or r["hole"] > 0.0 or r["water"] > 0.05

func _dispatch() -> void:
	var need := {}
	for i in rooms.size():
		if _needs(rooms[i]) and not rooms[i]["part"]:
			need[i] = 4
	var have := {}
	for s in sailors:
		if not s["dc"]:
			continue
		var tk: int = s["task"]
		if tk >= 0:
			if need.has(tk):
				have[tk] = have.get(tk, 0) + 1
			else:
				s["task"] = -1
				s["path"] = _route(s["cell"], s["home_cell"])
				s["work"] = false
	for s in sailors:
		if not s["dc"] or s["task"] >= 0:
			continue
		for i in need:
			if have.get(i, 0) < need[i]:
				var goal := Vector2i(rooms[i]["c"] + randi() % rooms[i]["w"], rooms[i]["d"] + rooms[i]["h"] - 1)
				var path := _route(s["cell"], goal)
				if path.is_empty() and s["cell"] != goal:
					continue
				s["task"] = i
				s["path"] = path
				have[i] = have.get(i, 0) + 1
				break

func _route(a: Vector2i, b: Vector2i) -> Array:
	if a == b or not nbr.has(a) or not nbr.has(b):
		return []
	var prev := {a: a}
	var q: Array = [a]
	var qi := 0
	while qi < q.size():
		var c: Vector2i = q[qi]
		qi += 1
		if c == b:
			break
		for n in nbr[c]:
			if not prev.has(n):
				prev[n] = c
				q.append(n)
	if not prev.has(b):
		return []
	var out: Array = []
	var c2: Vector2i = b
	while c2 != a:
		out.push_front(c2)
		c2 = prev[c2]
	return out

func _move_crew(dt: float) -> void:
	for s in sailors:
		s["mv"] = 0
		var path: Array = s["path"]
		if path.is_empty():
			if s["task"] >= 0:
				var r: Dictionary = rooms[s["task"]]
				s["work"] = true
				r["fire"] = max(0.0, r["fire"] - dt * 0.02)
				if r["hole"] > 0.0:
					r["patch"] += dt * 0.015
					if r["patch"] >= 1.0:
						r["hole"] = 0.0
				if r["fire"] <= 0.0 and r["hole"] <= 0.0:
					r["hp"] = min(100.0, r["hp"] + dt * 2.0)
			elif s["cell"] == s["home_cell"]:
				var hp: Vector2 = s["home"]
				var dx: float = hp.x - s["pos"].x
				if abs(dx) > 1.0:
					s["pos"].x += sign(dx) * min(abs(dx), 70.0 * dt)
					s["mv"] = 1
					s["dir"] = sign(dx)
				else:
					s["pos"] = hp
			continue
		s["work"] = false
		var nx: Vector2i = path[0]
		var cur: Vector2i = s["cell"]
		var tgt := _cell_floor(nx)
		if s["task"] >= 0 and path.size() == 1:
			tgt.x += (fmod(s["id"] * 0.37, 0.6) - 0.3) * CS
		var spd := CS * 2.2
		if nx.y != cur.y:
			spd = CS * 1.2
			s["mv"] = 2
			tgt.x = s["pos"].x
		else:
			s["mv"] = 1
		var r2: Dictionary = rooms[cell_room[cur]]
		if r2["water"] > 0.4:
			spd *= 0.5
		var dv: Vector2 = tgt - s["pos"]
		if dv.x != 0.0:
			s["dir"] = sign(dv.x)
		if dv.length() <= spd * dt:
			s["pos"] = tgt
			s["cell"] = nx
			path.pop_front()
		else:
			s["pos"] += dv.normalized() * spd * dt

# ---------------- 入力 ----------------
func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed:
		if e.button_index == MOUSE_BUTTON_WHEEL_UP:
			zoom_at(1.15, e.position)
		elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			zoom_at(1.0 / 1.15, e.position)
		elif e.button_index == MOUSE_BUTTON_LEFT:
			if hud.click(e.position):
				return
			dragging = true
			drag_from = e.position
	elif e is InputEventMouseButton and not e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
		if dragging and e.position.distance_to(drag_from) < 6:
			var wp: Vector2 = cam.position + e.position / cam.zoom.x
			for i in rooms.size():
				if rooms[i]["rect"].has_point(wp):
					hit_room(i, wp)
					break
		dragging = false
	elif e is InputEventMouseMotion and dragging:
		cam.position -= e.relative / cam.zoom.x
		_clamp_cam()

func zoom_at(f: float, sp: Vector2) -> void:
	var z: float = clamp(cam.zoom.x * f, 1.0, 5.0)
	var wp: Vector2 = cam.position + sp / cam.zoom.x
	cam.zoom = Vector2(z, z)
	cam.position = wp - sp / z
	_clamp_cam()

func zoom_all() -> void:
	cam.zoom = Vector2.ONE
	cam.position = Vector2(0, -TOP)

func _clamp_cam() -> void:
	var z := cam.zoom.x
	cam.position.x = clamp(cam.position.x, 0.0, 1366.0 - 1366.0 / z)
	cam.position.y = clamp(cam.position.y, -TOP / z, 768.0 - TOP - 768.0 / z)

# ---------------- かく ----------------
func _draw() -> void:
	draw_rect(Rect2(-10, -60, 1386, 840), Color("#7fb2d6"))
	draw_texture_rect(base_tex, Rect2(0, 0, 1366, 724), false)
	# 水面のゆれ（船の外）
	var wave := PackedVector2Array()
	for k in 70:
		var x := -10 + k * 20.0
		wave.append(Vector2(x, SEA_Y + sin(x * 0.03 + t * 1.4) * 3.0))
	draw_polyline(wave, Color(0.8, 0.9, 1.0, 0.35), 2.0)
	# 部屋の損傷と火の明かり
	for r in rooms:
		var rr: Rect2 = r["rect"]
		if r["hp"] < 60.0:
			draw_rect(rr, Color(0.1, 0.05, 0.02, 0.45 * (1.0 - r["hp"] / 60.0)))
		if r["fire"] > 0.0:
			draw_rect(rr, Color(1, 0.4, 0.1, 0.22 * r["fire"] * (0.85 + 0.15 * sin(t * 11 + rr.position.x))))
		if r["hole"] > 0.0:
			var hp := Vector2(rr.position.x + rr.size.x * 0.5, rr.end.y - 3)
			draw_circle(hp, 7 + 2 * sin(t * 7), Color(0.03, 0.05, 0.07))
	# 水兵（今のゲームの絵。歩き4こま・走り・はしご・作業）
	var h := CS * 0.4
	var w := h * 100.0 / 120.0
	for s in sailors:
		var pose := "st"
		var bob := 0.0
		var ph: float = t * (1.0 + fmod(s["id"] * 0.618, 1.0) * 0.25) + s["ph"]
		if s["mv"] == 2:
			pose = "c1" if int(ph * 5) % 2 else "c2"
		elif s["mv"] == 1:
			if s["dc"] and s["task"] >= 0:
				pose = "r1" if int(ph * 10) % 2 else "r2"
			else:
				pose = ["w1", "wm", "w2", "wn"][int(ph * 8) % 4]
		elif s["work"] or (not s["dc"] and int(s["id"]) % 3 == 0):
			pose = "k1" if int(ph * 4) % 2 else "k2"
		else:
			bob = max(0.0, sin(ph * 1.8)) * h * 0.012
		var idx: int = s["k"] * POSES.size() + POSES.find(pose)
		var src := Rect2((idx % ACOLS) * 100, (idx / ACOLS) * 120, 100, 120)
		var p: Vector2 = s["pos"]
		var dst := Rect2(p.x - w * 0.5, p.y - h - bob, w, h)
		if s["dir"] < 0:
			dst = Rect2(p.x + w * 0.5, p.y - h - bob, -w, h)
		draw_texture_rect_region(crew_tex, dst, src)
	# 水（すき通る）
	for r in rooms:
		if r["water"] <= 0.003:
			continue
		var rr: Rect2 = r["rect"]
		var top: float = _surface(r)
		if rr.end.y - top < 5.0:
			draw_rect(Rect2(rr.position.x, top, rr.size.x, rr.end.y - top), Color(0.18, 0.42, 0.62, 0.5))
			continue
		var poly := PackedVector2Array()
		var n := int(r["w"]) * 4
		for k in n + 1:
			var x: float = rr.position.x + rr.size.x * k / n
			poly.append(Vector2(x, max(rr.position.y, top + sin(x * 0.09 + t * 3.0) * 1.6)))
		poly.append(Vector2(rr.end.x, rr.end.y))
		poly.append(Vector2(rr.position.x, rr.end.y))
		draw_colored_polygon(poly, Color(0.18, 0.42, 0.62, 0.5))
		draw_polyline(poly.slice(0, n + 1), Color(0.85, 0.93, 1, 0.7), 1.5)
	# 火（先生の炎の動画の連番）
	var fw: int = fire_meta["w"]
	var fh: int = fire_meta["h"]
	var fc: int = fire_meta["cols"]
	var fn: int = fire_meta["n"]
	for r in rooms:
		if r["fire"] <= 0.0 or r["water"] > 0.35:
			continue
		var rr: Rect2 = r["rect"]
		for c in int(r["w"]):
			var f := int(t * fire_meta["fps"] + c * 7 + rr.position.x) % fn
			var sz: float = CS * (0.7 + 0.5 * r["fire"])
			var dst2 := Rect2(rr.position.x + (c + 0.5) * CS - sz * 0.75, rr.end.y - sz - 2, sz * 1.5, sz)
			draw_texture_rect_region(fire_tex, dst2, Rect2((f % fc) * fw, (f / fc) * fh, fw, fh), Color(1, 1, 1, clamp(r["fire"] * 1.5, 0.4, 1.0)))
	# 被弾のさく裂（先生の動画の連番）
	var hw: int = hit_meta["w"]
	var hh: int = hit_meta["h"]
	var hc: int = hit_meta["cols"]
	var ts: Array = hit_meta["ts"]
	for hx in hits:
		var f2 := 0
		while f2 < ts.size() - 1 and ts[f2 + 1] <= hx["t"]:
			f2 += 1
		var sw := CS * 2.6
		var shh := CS * 1.3
		var p2: Vector2 = hx["pos"]
		var dst3 := Rect2(p2.x - sw * 0.5, p2.y - shh, sw, shh)
		if hx["flip"]:
			dst3 = Rect2(p2.x + sw * 0.5, p2.y - shh, -sw, shh)
		draw_texture_rect_region(hit_tex, dst3, Rect2((f2 % hc) * hw, (f2 / hc) * hh, hw, hh))


class HudLayer extends Node2D:
	var main
	var btns := [
		{"r": Rect2(890, 6, 150, 32), "id": "auto"},
		{"r": Rect2(1050, 6, 44, 32), "id": "in", "txt": "＋"},
		{"r": Rect2(1100, 6, 44, 32), "id": "out", "txt": "－"},
		{"r": Rect2(1150, 6, 70, 32), "id": "all", "txt": "全体"},
		{"r": Rect2(1228, 6, 132, 32), "id": "bench", "txt": "計算の速さくらべ"},
	]

	func click(p: Vector2) -> bool:
		for b in btns:
			if b["r"].has_point(p):
				match b["id"]:
					"auto": main.auto_hit = not main.auto_hit
					"in": main.zoom_at(1.4, Vector2(683, 300))
					"out": main.zoom_at(1.0 / 1.4, Vector2(683, 300))
					"all": main.zoom_all()
					"bench": main.start_bench()
				return true
		return p.y > 574.0 or p.y < 44.0

	func _draw() -> void:
		var f: Font = main.font
		draw_rect(Rect2(0, 0, 1366, 44), Color(0.06, 0.1, 0.14, 0.92))
		draw_string(f, Vector2(12, 29), "Godot 版の試し：整備の艦内の図（巡洋艦・水兵 %d 人）" % main.sailors.size(), HORIZONTAL_ALIGNMENT_LEFT, -1, 18, Color.WHITE)
		for b in btns:
			var r: Rect2 = b["r"]
			var on: bool = b["id"] == "auto" and main.auto_hit
			draw_rect(r, Color(0.2, 0.45, 0.3) if on else Color(0.2, 0.24, 0.3))
			draw_rect(r, Color(1, 1, 1, 0.45), false, 1.5)
			var txt: String = b.get("txt", "")
			if b["id"] == "auto":
				txt = "自動の被弾：" + ("入" if main.auto_hit else "切")
			draw_string(f, r.position + Vector2(8, 22), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 14 if b["id"] == "bench" else 15, Color.WHITE)
		# 下の操作盤の場所（今のゲームと同じ高さ）
		draw_rect(Rect2(0, 574, 1366, 194), Color(0.13, 0.16, 0.15))
		draw_rect(Rect2(8, 582, 1350, 178), Color(0.19, 0.22, 0.2), false, 2)
		var nf := 0
		var nw := 0
		for r in main.rooms:
			if r["fire"] > 0.0: nf += 1
			if r["water"] > 0.05: nw += 1
		var fps := Engine.get_frames_per_second()
		draw_string(f, Vector2(24, 630), "コマ数 %d／秒　　計算 %.2f ミリ秒／コマ　　ズーム %.1f 倍" % [fps, main.proc_ms, main.cam.zoom.x], HORIZONTAL_ALIGNMENT_LEFT, -1, 22, Color(1, 0.93, 0.55))
		draw_string(f, Vector2(24, 664), "火災 %d 区画　　浸水 %d 区画　　部屋 %d　　水兵 %d 人（応急班は水色の服）" % [nf, nw, main.rooms.size(), main.sailors.size()], HORIZONTAL_ALIGNMENT_LEFT, -1, 18, Color(0.85, 0.92, 1))
		draw_string(f, Vector2(24, 700), "部屋をクリックすると被弾します。ホイールでズーム、ドラッグで動かします。", HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Color(0.8, 0.85, 0.85))
		if main.bench_txt != "":
			draw_string(f, Vector2(24, 728), main.bench_txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Color(0.6, 1, 0.75))
			draw_string(f, Vector2(24, 752), main.bench_txt2, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color(0.6, 1, 0.75))
		else:
			draw_string(f, Vector2(24, 730), "部屋・船体・水兵・炎・さく裂の絵は、今のゲームの絵をそのまま使っています。右上の「計算の速さくらべ」で、今のゲームの浸水と空気の計算を JavaScript と GDScript で同じだけ回してくらべます。", HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color(0.8, 0.85, 0.85))
