extends Node2D
# バトルシップコマンダー Godot 試作：船の断面・水・火・水兵（重さを測るための場面）

const COLS := 6
const DECKS := 3
const X0 := 190.0
const RW := 164.0
const Y0 := 300.0
const RH := 125.0
const SEA_Y := 345.0
const LADDERS := [1, 4]          # はしごのある列
const DOOR_H := 0.75             # 扉の高さ（部屋の高さに対する割合）
const NAMES := ["艦首倉庫", "前部砲塔", "前部弾薬庫", "機関室", "後部砲塔", "艦尾倉庫",
	"兵員室", "医務室", "ボイラー室", "発電機室", "給弾室", "舵機室",
	"燃料タンク", "前部弾庫", "ボイラー下", "機関下", "後部弾庫", "推進軸室"]

var rooms := []      # {water, fire, hole, patch, fx_fire, fx_smoke}
var sailors := []    # {x, y, deck, tx, tdeck, room, state, phase, col}
var font: Font
var t := 0.0
var shake := 0.0
var flashes := []    # {pos, t}
var auto_hit := true
var hit_timer := 2.0
var many := false
var stat_t := 0.0
var fps_hist := []
var proc_ms := 0.0
var btns := []
var soft: GradientTexture2D

func _ready() -> void:
	font = load("res://font.ttf")
	ThemeDB.fallback_font = font
	randomize()
	# 火・煙・火花の丸くぼやけた粒（絵のファイルを使わずに作る）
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
	for i in COLS * DECKS:
		var r := {"water": 0.0, "fire": 0.0, "hole": 0.0, "patch": 0.0}
		var f := _make_fire(i)
		add_child(f)
		r["fx_fire"] = f
		var s := _make_smoke(i)
		add_child(s)
		r["fx_smoke"] = s
		rooms.append(r)
	_spawn(80)
	btns = [
		{"r": Rect2(1020, 14, 160, 40), "txt": "自動の被弾", "id": "auto"},
		{"r": Rect2(1190, 14, 160, 40), "txt": "水兵を4倍", "id": "many"},
	]
	if OS.has_feature("web"):
		JavaScriptBridge.eval("window.gdReady=performance.now();", true)

func _spawn(n: int) -> void:
	sailors.clear()
	for i in n:
		var d := randi() % DECKS
		var x := X0 + 20 + randf() * (RW * COLS - 40)
		sailors.append({"x": x, "y": _floor(d), "deck": d, "tx": x, "tdeck": d, "room": -1,
			"state": 0, "phase": randf() * 6.28, "col": Color.from_hsv(0.58 + randf() * 0.05, 0.4, 0.95)})

func _floor(d: int) -> float:
	return Y0 + (d + 1) * RH - 4

func _rrect(i: int) -> Rect2:
	var c := i % COLS
	var d := i / COLS
	return Rect2(X0 + c * RW, Y0 + d * RH, RW, RH)

func _make_fire(i: int) -> CPUParticles2D:
	var p := CPUParticles2D.new()
	var rr := _rrect(i)
	p.position = Vector2(rr.position.x + RW / 2, rr.end.y - 6)
	p.amount = 70
	p.lifetime = 0.9
	p.emitting = false
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = Vector2(RW * 0.38, 4)
	p.direction = Vector2(0, -1)
	p.spread = 18
	p.gravity = Vector2(0, -160)
	p.initial_velocity_min = 30
	p.initial_velocity_max = 90
	p.scale_amount_min = 0.6
	p.scale_amount_max = 1.3
	p.texture = soft
	var g := Gradient.new()
	g.set_color(0, Color(1, 0.95, 0.5, 1))
	g.add_point(0.35, Color(1, 0.45, 0.08, 0.9))
	g.set_color(g.get_point_count() - 1, Color(0.3, 0.1, 0.05, 0))
	p.color_ramp = g
	var c := Curve.new()
	c.add_point(Vector2(0, 0.6))
	c.add_point(Vector2(0.3, 1))
	c.add_point(Vector2(1, 0.2))
	p.scale_amount_curve = c
	var m := CanvasItemMaterial.new()
	m.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	p.material = m
	p.z_index = 3
	return p

func _make_smoke(i: int) -> CPUParticles2D:
	var p := CPUParticles2D.new()
	var rr := _rrect(i)
	p.position = Vector2(rr.position.x + RW / 2, rr.position.y + 30)
	p.amount = 40
	p.lifetime = 2.2
	p.emitting = false
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = Vector2(RW * 0.4, 10)
	p.direction = Vector2(1, -0.2)
	p.spread = 40
	p.gravity = Vector2(0, -8)
	p.initial_velocity_min = 8
	p.initial_velocity_max = 30
	p.scale_amount_min = 1.2
	p.scale_amount_max = 2.2
	p.texture = soft
	var g := Gradient.new()
	g.set_color(0, Color(0.15, 0.13, 0.12, 0.0))
	g.add_point(0.2, Color(0.12, 0.11, 0.1, 0.55))
	g.set_color(g.get_point_count() - 1, Color(0.1, 0.1, 0.1, 0))
	p.color_ramp = g
	p.z_index = 4
	return p

func _burst(pos: Vector2) -> void:
	var p := CPUParticles2D.new()
	p.position = pos
	p.amount = 90
	p.lifetime = 0.8
	p.one_shot = true
	p.explosiveness = 0.95
	p.direction = Vector2(0, -1)
	p.spread = 180
	p.gravity = Vector2(0, 400)
	p.initial_velocity_min = 120
	p.initial_velocity_max = 420
	p.scale_amount_min = 0.15
	p.scale_amount_max = 0.35
	p.texture = soft
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 0.8, 1))
	g.set_color(1, Color(1, 0.3, 0.0, 0))
	p.color_ramp = g
	var m := CanvasItemMaterial.new()
	m.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	p.material = m
	p.z_index = 5
	p.finished.connect(p.queue_free)
	add_child(p)
	p.emitting = true

func hit(i: int, pos: Vector2) -> void:
	var r: Dictionary = rooms[i]
	var d := i / COLS
	if _floor(d) > SEA_Y + 20 and randf() < 0.7:
		r["hole"] = min(1.0, r["hole"] + 0.6)
		r["patch"] = 0.0
	if randf() < 0.75:
		r["fire"] = min(1.0, r["fire"] + 0.5)
	_burst(pos)
	flashes.append({"pos": pos, "t": 0.0})
	shake = 0.35
	# 近くの水兵がたおれる（数だけ見せる：横へはじく）
	for s in sailors:
		if abs(s["x"] - pos.x) < 60 and s["deck"] == d:
			s["x"] += sign(s["x"] - pos.x + 0.01) * 30

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
		var p: Vector2 = e.position
		for b in btns:
			if b["r"].has_point(p):
				if b["id"] == "auto": auto_hit = not auto_hit
				if b["id"] == "many":
					many = not many
					_spawn(320 if many else 80)
				return
		for i in rooms.size():
			if _rrect(i).has_point(p):
				hit(i, p)
				return

func _process(dt: float) -> void:
	var t0 := Time.get_ticks_usec()
	dt = min(dt, 0.05)
	t += dt
	shake = max(0.0, shake - dt)
	if auto_hit:
		hit_timer -= dt
		if hit_timer <= 0:
			hit_timer = 1.5 + randf() * 2.0
			var i := randi() % rooms.size()
			var rr := _rrect(i)
			hit(i, rr.position + Vector2(randf() * RW, RH * (0.3 + randf() * 0.6)))
	_sim_water(dt)
	_sim_fire(dt)
	_sim_crew(dt)
	for f in flashes: f["t"] += dt
	flashes = flashes.filter(func(f): return f["t"] < 0.4)
	for i in rooms.size():
		var r: Dictionary = rooms[i]
		var on: bool = r["fire"] > 0.02 and r["water"] < 0.25
		if r["fx_fire"].emitting != on: r["fx_fire"].emitting = on
		r["fx_fire"].modulate.a = clamp(r["fire"] * 1.4, 0.3, 1.0)
		var sm: bool = r["fire"] > 0.25
		if r["fx_smoke"].emitting != sm: r["fx_smoke"].emitting = sm
	position = Vector2(randf() - 0.5, randf() - 0.5) * 14.0 * shake if shake > 0 else Vector2.ZERO
	proc_ms = proc_ms * 0.9 + 0.1 * (Time.get_ticks_usec() - t0) / 1000.0
	stat_t += dt
	fps_hist.append(dt)
	if fps_hist.size() > 120: fps_hist.pop_front()
	if stat_t > 1.0:
		stat_t = 0.0
		if OS.has_feature("web"):
			var avg := 0.0
			for v in fps_hist: avg += v
			avg /= fps_hist.size()
			JavaScriptBridge.eval("window.gdStat={fps:%.1f,proc:%.2f,n:%d,t:%.1f};" % [1.0 / avg, proc_ms, sailors.size(), t], true)
	queue_redraw()

func _sim_water(dt: float) -> void:
	for i in rooms.size():
		var r: Dictionary = rooms[i]
		var d := i / COLS
		if r["hole"] > 0:
			var depth: float = max(0.0, (_floor(d) - SEA_Y) / RH)
			var inside: float = r["water"] * RH / RH
			var head: float = max(0.0, depth - inside)
			r["water"] = min(1.0, r["water"] + r["hole"] * sqrt(head) * 0.12 * dt)
	# 横の扉
	for d in DECKS:
		for c in COLS - 1:
			var a: Dictionary = rooms[d * COLS + c]
			var b: Dictionary = rooms[d * COLS + c + 1]
			var wa: float = min(a["water"], DOOR_H)
			var wb: float = min(b["water"], DOOR_H)
			var q: float = (wa - wb) * 0.6 * dt
			a["water"] -= q
			b["water"] += q
	# はしご口から下へ
	for d in DECKS - 1:
		for c in LADDERS:
			var up: Dictionary = rooms[d * COLS + c]
			var dn: Dictionary = rooms[(d + 1) * COLS + c]
			var q: float = min(up["water"], (1.0 - dn["water"])) * 0.5 * dt
			up["water"] -= q
			dn["water"] += q

func _sim_fire(dt: float) -> void:
	for i in rooms.size():
		var r: Dictionary = rooms[i]
		if r["fire"] <= 0: continue
		if r["water"] > 0.25:
			r["fire"] = max(0.0, r["fire"] - dt * 0.8)
			continue
		r["fire"] = min(1.0, r["fire"] + dt * 0.04)
		if r["fire"] > 0.7 and randf() < dt * 0.05:
			var c := i % COLS
			var nb := []
			if c > 0: nb.append(i - 1)
			if c < COLS - 1: nb.append(i + 1)
			if i - COLS >= 0: nb.append(i - COLS)
			var j: int = nb[randi() % nb.size()]
			rooms[j]["fire"] = max(rooms[j]["fire"], 0.15)

func _sim_crew(dt: float) -> void:
	# 応急班：被害のある部屋へ4人ずつ（数は人数に合わせて）
	var need := {}
	for i in rooms.size():
		var r: Dictionary = rooms[i]
		if r["fire"] > 0.02 or r["hole"] > 0 or r["water"] > 0.05:
			need[i] = 4 if not many else 16
	var have := {}
	for s in sailors:
		var rm: int = s["room"]
		if rm >= 0:
			if not need.has(rm):
				s["room"] = -1
			else:
				have[rm] = have.get(rm, 0) + 1
	for s in sailors:
		if s["room"] >= 0: continue
		for i in need:
			if have.get(i, 0) < need[i]:
				s["room"] = i
				have[i] = have.get(i, 0) + 1
				var rr := _rrect(i)
				s["tdeck"] = i / COLS
				s["tx"] = rr.position.x + 20 + randf() * (RW - 40)
				break
		if s["room"] < 0 and randf() < dt * 0.15:
			s["tdeck"] = s["deck"]
			s["tx"] = X0 + 20 + randf() * (RW * COLS - 40)
	for s in sailors:
		var spd := 70.0
		var dk: int = s["deck"]
		if dk >= 0 and dk < DECKS:
			var under: Dictionary = rooms[dk * COLS + clampi(int((s["x"] - X0) / RW), 0, COLS - 1)]
			if under["water"] > 0.3: spd = 35.0
		s["phase"] += dt * 9
		if s["state"] == 1:
			# はしごを上り下り
			var ty := _floor(s["tdeck"])
			var dy: float = ty - s["y"]
			s["y"] += sign(dy) * min(abs(dy), 60 * dt)
			if abs(dy) < 1:
				s["deck"] = s["tdeck"]
				s["state"] = 0
			continue
		if s["tdeck"] != s["deck"]:
			var best := 0.0
			var bd := 1e9
			for c in LADDERS:
				var lx: float = X0 + c * RW + RW * 0.5
				if abs(lx - s["x"]) < bd:
					bd = abs(lx - s["x"])
					best = lx
			var dx: float = best - s["x"]
			s["x"] += sign(dx) * min(abs(dx), spd * dt)
			if abs(dx) < 1: s["state"] = 1
		else:
			var dx2: float = s["tx"] - s["x"]
			s["x"] += sign(dx2) * min(abs(dx2), spd * dt)
			if abs(dx2) < 2 and s["room"] >= 0:
				var r: Dictionary = rooms[s["room"]]
				r["fire"] = max(0.0, r["fire"] - dt * 0.035)
				if r["hole"] > 0:
					r["patch"] += dt * 0.03
					if r["patch"] >= 1.0:
						r["hole"] = 0.0
				elif r["water"] > 0:
					r["water"] = max(0.0, r["water"] - dt * 0.006)

func _draw() -> void:
	# 空と海
	draw_rect(Rect2(-20, -20, 1406, SEA_Y + 20), Color(0.55, 0.68, 0.78))
	draw_rect(Rect2(-20, SEA_Y, 1406, 800), Color(0.09, 0.22, 0.33))
	var wave := PackedVector2Array()
	for k in 70:
		var x := -20 + k * 21.0
		wave.append(Vector2(x, SEA_Y + sin(x * 0.02 + t * 1.6) * 4))
	wave.append(Vector2(1400, SEA_Y + 30))
	wave.append(Vector2(-20, SEA_Y + 30))
	draw_colored_polygon(wave, Color(0.12, 0.28, 0.40))
	# 上の構造物（艦橋・砲塔・煙突）
	draw_rect(Rect2(X0 + RW * 1.2, Y0 - 60, 70, 60), Color(0.42, 0.45, 0.47))
	draw_rect(Rect2(X0 + RW * 1.6, Y0 - 120, 90, 120), Color(0.48, 0.5, 0.52))
	draw_rect(Rect2(X0 + RW * 2.6, Y0 - 90, 40, 90), Color(0.35, 0.36, 0.38))
	draw_rect(Rect2(X0 + RW * 4.2, Y0 - 55, 80, 55), Color(0.42, 0.45, 0.47))
	draw_line(Vector2(X0 + RW * 1.2 + 70, Y0 - 40), Vector2(X0 + RW * 1.2 + 150, Y0 - 46), Color(0.3, 0.3, 0.32), 8)
	# 船体
	var hull := PackedVector2Array([Vector2(X0 - 40, Y0 - 8), Vector2(X0 + RW * COLS + 90, Y0 - 18),
		Vector2(X0 + RW * COLS + 10, Y0 + RH * DECKS + 6), Vector2(X0 + 20, Y0 + RH * DECKS + 6), Vector2(X0 - 30, Y0 + RH)])
	draw_colored_polygon(hull, Color(0.25, 0.27, 0.29))
	# 部屋
	for i in rooms.size():
		var rr := _rrect(i).grow(-3)
		var r: Dictionary = rooms[i]
		var base := Color(0.78, 0.76, 0.70) if i / COLS == 0 else Color(0.70, 0.69, 0.65)
		draw_rect(rr, base)
		draw_rect(Rect2(rr.position.x, rr.end.y - 8, rr.size.x, 8), Color(0.35, 0.33, 0.30))
		if r["fire"] > 0:
			draw_rect(rr, Color(1, 0.4, 0.1, 0.25 * r["fire"] * (0.8 + 0.2 * sin(t * 13 + i))))
		draw_string(font, rr.position + Vector2(6, 18), NAMES[i], HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color(0.2, 0.2, 0.2))
		if r["hole"] > 0:
			var hp := Vector2(rr.position.x + rr.size.x * 0.5, rr.end.y - 4)
			draw_circle(hp, 9 + 3 * sin(t * 8), Color(0.05, 0.08, 0.1))
			draw_string(font, rr.position + Vector2(6, 36), "浸水 %d%%  ふさぐ %d%%" % [int(r["water"] * 100), int(r["patch"] * 100)], HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color(0.1, 0.25, 0.6))
		# はしご
		if (i % COLS) in LADDERS and i / COLS < DECKS - 1:
			var lx := rr.position.x + RW * 0.5 - 3
			for k in 8:
				draw_line(Vector2(lx - 8, rr.end.y - k * 15), Vector2(lx + 8, rr.end.y - k * 15), Color(0.4, 0.38, 0.33), 2)
	# 水兵
	for s in sailors:
		var bob := sin(s["phase"]) * 2.0
		var p := Vector2(s["x"], s["y"])
		draw_line(p + Vector2(-3, 0), p + Vector2(-1, -10 + abs(bob)), Color(0.15, 0.15, 0.2), 2)
		draw_line(p + Vector2(3, 0), p + Vector2(1, -10 - abs(bob) * 0.5), Color(0.15, 0.15, 0.2), 2)
		draw_rect(Rect2(p.x - 4, p.y - 22, 8, 12), s["col"] if s["room"] < 0 else Color(0.95, 0.75, 0.2))
		draw_circle(p + Vector2(0, -26), 4, Color(0.95, 0.82, 0.68))
	# 水（すき通る）
	for i in rooms.size():
		var r: Dictionary = rooms[i]
		if r["water"] <= 0.005: continue
		var rr := _rrect(i).grow(-3)
		var h: float = rr.size.y * r["water"]
		var top := rr.end.y - h
		var poly := PackedVector2Array()
		for k in 13:
			var x := rr.position.x + rr.size.x * k / 12.0
			poly.append(Vector2(x, top + sin(x * 0.08 + t * 3 + i) * 2.0))
		poly.append(Vector2(rr.end.x, rr.end.y))
		poly.append(Vector2(rr.position.x, rr.end.y))
		draw_colored_polygon(poly, Color(0.15, 0.4, 0.65, 0.55))
		draw_polyline(poly.slice(0, 13), Color(0.8, 0.9, 1, 0.7), 2)
	# 閃光
	for f in flashes:
		var a: float = 1.0 - f["t"] / 0.4
		draw_circle(f["pos"], 30 + 80 * f["t"], Color(1, 0.9, 0.6, 0.6 * a))
	# 上の札
	draw_rect(Rect2(10 - position.x, 10 - position.y, 990, 96), Color(0, 0, 0, 0.55))
	var o := Vector2(20, 36) - position
	draw_string(font, o, "Godot 4.8 試作：船の断面（浸水・火災・水兵）", HORIZONTAL_ALIGNMENT_LEFT, -1, 22, Color.WHITE)
	var fps := Engine.get_frames_per_second()
	var nfire := 0
	var nwater := 0
	for r in rooms:
		if r["fire"] > 0.02: nfire += 1
		if r["water"] > 0.05: nwater += 1
	draw_string(font, o + Vector2(0, 30), "コマ数 %d／秒　計算 %.2f ミリ秒　水兵 %d 人　火災 %d 区画　浸水 %d 区画" % [fps, proc_ms, sailors.size(), nfire, nwater], HORIZONTAL_ALIGNMENT_LEFT, -1, 18, Color(1, 0.95, 0.6))
	draw_string(font, o + Vector2(0, 56), "部屋をクリックすると被弾します。黄色い水兵は応急班です。", HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Color(0.85, 0.9, 1))
	for b in btns:
		var on: bool = auto_hit if b["id"] == "auto" else many
		var br: Rect2 = b["r"]
		br.position -= position
		draw_rect(br, Color(0.2, 0.45, 0.3) if on else Color(0.25, 0.25, 0.28))
		draw_rect(br, Color(1, 1, 1, 0.5), false, 2)
		draw_string(font, br.position + Vector2(12, 27), b["txt"] + ("：入" if on else "：切"), HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Color.WHITE)
