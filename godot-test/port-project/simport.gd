extends RefCounted
# 今のゲーム（rules_sim.js）の waterFlow（浸水の流れ）と airStep（空気・温度）を、
# 中の計算の順番も式もそのまま GDScript に書き直したもの。JS とくらべて速さを測るための試し。
# 取り出した JS は bench_js.js（同じはじめの状態 bench.json から、同じ回数だけ回す）

var DATA: Dictionary
var DES: Dictionary
var S: Dictionary
var SH: Dictionary
var WTC := {}

func load_bench(B: Dictionary) -> void:
	DATA = B["DATA"]
	DES = B["DES"]
	SH = B["SH"].duplicate(true)
	var by := {}
	for r in SH["rooms"]:
		by[r["id"]] = r
	SH["byId"] = by
	S = {"SH": SH, "rooms": B["rooms"].duplicate(true), "trim": B["trim"], "seal": B["seal"], "wo": {}, "t": B["t"],
		"holes": B["holes"], "vl": B["vl"], "crew": [], "pc": null, "fuelL": B["fuelL"], "vk": B["vk"]}
	WTC.clear()

func run(B: Dictionary, n: int) -> Dictionary:
	load_bench(B)
	var dt := 1.0 / 60.0
	var a := Time.get_ticks_usec()
	for i in n:
		air_step(dt)
		water_flow(dt)
		S["t"] += dt
	var ms := (Time.get_ticks_usec() - a) / 1000.0
	return {"ms": ms, "per": ms / n, "rooms": S["rooms"]}

# ---- 小さな関数（rules_sim.js と同じ名前・同じ式） ----
func trim_rad() -> float:
	return S["trim"] * PI / 180.0

func w_surf(r: Dictionary) -> float:
	return r["d"] + r["h"] - S["rooms"][r["id"]]["water"] / (100.0 * r["w"])

func room_at(c: int, d: int):
	return SH["cellRoom"].get(str(c) + "," + str(d), null)

func in_hull(c: int, rr: int) -> bool:
	var hull: Array = SH["D"]["hull"]
	return rr >= 0 and rr < hull.size() and c >= 0 and c < hull[rr].length() and hull[rr][c] == "#"

func w_tilt(r: Dictionary) -> Dictionary:
	var R: Dictionary = S["rooms"][r["id"]]
	var s := sin(trim_rad())
	if abs(s) < 1e-4:
		return {"s": 0.0, "H": -w_surf(r)}
	var C = WTC.get(r["id"])
	if C != null and C["w"] == R["water"] and C["s"] == s and C["d"] == r["d"]:
		return C
	var x0: float = r["c"]
	var x1: float = r["c"] + r["w"]
	var lo: float = min(s * x0, s * x1)
	var hi: float = max(s * x0, s * x1)
	var top: float = r["d"]
	var bot: float = r["d"] + r["h"]
	var V: float = R["water"] / 100.0
	var H: float
	if V >= r["w"] * r["h"] - 1e-6:
		H = lo - top
	elif V <= 1e-6:
		H = hi - bot
	else:
		var a: float = hi - bot
		var b: float = lo - top
		var nn: int = max(6, int(r["w"]) * 6)
		var dx: float = float(r["w"]) / nn
		var rh: float = r["h"]
		for i in 22:
			var m := (a + b) / 2.0
			var v := 0.0
			for k in nn:
				var y: float = s * (x0 + (k + 0.5) * dx) - m
				v += max(0.0, min(rh, bot - y)) * dx
			if v < V:
				a = m
			else:
				b = m
		H = (a + b) / 2.0
	var T := {"w": R["water"], "s": s, "H": H, "d": r["d"]}
	WTC[r["id"]] = T
	return T

func w_at(r: Dictionary, x: float) -> float:
	var T := w_tilt(r)
	return T["s"] * x - T["H"]

func exits_of() -> Array:
	if SH.has("exits"):
		return SH["exits"]
	var ex := []
	for r in SH["rooms"]:
		for cl in r["cells"]:
			var c: int = cl[0]
			var d: int = cl[1]
			if not (in_hull(c, d - 1) or room_at(c, d - 1) != null):
				ex.append([c, d])
	SH["exits"] = ex
	return ex

func holes_of(id) -> Array:
	var out := []
	for H in S["holes"]:
		if H["k"] == "w":
			if room_at(H["X"] - 1, H["d"]) == id or room_at(H["X"], H["d"]) == id:
				out.append(H)
		else:
			var c := int(floor(H["x"]))
			if room_at(c, H["e"] - 1) == id or room_at(c, H["e"]) == id:
				out.append(H)
	return out

func open_ops() -> Array:
	var SL: Dictionary = S["seal"]
	var ops := []
	for o in SH["open"]:
		if not SL.get(o["a"], false) and not SL.get(o["b"], false):
			ops.append(o)
	for e in SH["edges"]:
		var ga: float = max(0.0, min(1.0, 1.0 - S["rooms"][e["a"]]["hp"] / 100.0))
		var gb: float = max(0.0, min(1.0, 1.0 - S["rooms"][e["b"]]["hp"] / 100.0))
		var g: float = min(ga, gb)
		if g > DATA["flood"]["gapMin"]:
			ops.append({"a": e["a"], "b": e["b"], "k": e["k"], "c": e["c"], "d": e["d"], "hole": true, "g": g})
	for H in S["holes"]:
		if H["k"] == "w":
			var a = room_at(H["X"] - 1, H["d"])
			var b = room_at(H["X"], H["d"])
			if a != null and b != null and a != b and not SL.get(a, false) and not SL.get(b, false):
				ops.append({"a": a, "b": b, "k": "h", "c": H["X"], "d": H["d"], "hole": true})
			continue
		var c := int(floor(H["x"]))
		var a2 = room_at(c, H["e"] - 1)
		var b2 = room_at(c, H["e"])
		if a2 != null and b2 != null and a2 != b2 and not SL.get(a2, false) and not SL.get(b2, false):
			ops.append({"a": a2, "b": b2, "k": "v", "c": c, "d": H["e"], "hole": true})
	return ops

# ---- 空気と温度（airStep） ----
func air_step(dt: float) -> void:
	var A: Dictionary = DATA["air"]
	var T: Dictionary = DATA["temp"]
	var SL: Dictionary = S["seal"]
	var vk: float = S["vk"]
	S["ventK"] = vk
	for r in SH["rooms"]:
		var R: Dictionary = S["rooms"][r["id"]]
		if R["fire"] > 0:
			var used: float = min(R["o2"], A["burn"] * (R["fire"] / 100.0) * dt / r["nc"] * min(1.0, R["o2"] / A["lowO2"] * 1.2))
			R["o2"] -= used
			R["co2"] = min(30.0, R["co2"] + used * A["co2K"])
			R["co"] = min(40000.0, R["co"] + used * (A["coLow"] if R["o2"] < A["lowO2"] else A["coK"]))
			R["temp"] += T["heat"] * (R["fire"] / 100.0) * dt / sqrt(r["nc"])
			if R["o2"] < A["fireMin"]:
				R["fire"] = max(0.0, R["fire"] - 10.0 * dt * (1.0 + (A["fireMin"] - R["o2"]) / 3.0))
				if R["fire"] <= 0:
					R["smother"] = true
		var fuel_src: bool = S["fuelL"].get(r["id"], false)
		if fuel_src and (R["fire"] > 0 or R["smother"] or R["temp"] > 90):
			R["fuelV"] = min(100.0, R["fuelV"] + A["fuelV"] * dt)
		elif R["fuelV"]:
			R["fuelV"] = max(0.0, R["fuelV"] - 0.5 * dt)
		var ck: float = T["cool"] + (0.0 if SL.get(r["id"], false) else vk / A["vent"] * T["ventCool"] * 0.5) + (T["water"] * min(1.0, R["flood"] / 30.0) if R["water"] > 0 else 0.0)
		R["temp"] -= (R["temp"] - T["air"]) * min(1.0, ck * dt)
		if R["smother"]:
			if R["temp"] < 100 and not (R["fuelV"] >= A["bd"]["fuel"]):
				R["smother"] = false
			elif R["o2"] >= A["relight"]:
				if R["fuelV"] >= A["bd"]["fuel"]:
					pass   # バックドラフト（この試しでは起きない）
				else:
					R["fire"] = max(R["fire"], 30.0)
					R["smother"] = false
	var wo: Dictionary = S["wo"]
	for o in open_ops():
		if o["k"] == "h" and o.get("wall", false) and not o.get("hole", false) and not (wo.get(str(o["c"]) + "," + str(o["d"]), -INF) > S["t"]):
			continue
		var RA: Dictionary = S["rooms"][o["a"]]
		var RB: Dictionary = S["rooms"][o["b"]]
		var A1: Dictionary = SH["byId"][o["a"]]
		var B1: Dictionary = SH["byId"][o["b"]]
		var kk: float = A["hole"] if o.get("hole", false) else (A["door"] if o["k"] == "h" else A["hatch"])
		var k: float = min(0.45, kk * dt * min(A1["nc"], B1["nc"]))
		var fa: float = min(0.45, k / A1["nc"])
		var fb: float = min(0.45, k / B1["nc"])
		for q in ["o2", "co2", "co"]:
			var d: float = RA[q] - RB[q]
			RA[q] -= d * fa
			RB[q] += d * fb
		if o["k"] == "v":
			var d2: float = RA["co2"] * 0.15 * fa
			RA["co2"] -= d2
			RB["co2"] += d2 * A1["nc"] / B1["nc"]
		var d3: float = (RA["temp"] - RB["temp"]) * min(fa, fb) * 0.6
		RA["temp"] -= d3
		RB["temp"] += d3
	var ex := exits_of()
	var vl = S["vl"]
	for r in SH["rooms"]:
		var R: Dictionary = S["rooms"][r["id"]]
		var n := 0
		for e in ex:
			if e[1] == r["d"] and e[0] >= r["c"] and e[0] < r["c"] + r["w"]:
				n += 1
		for H in holes_of(r["id"]):
			if H["k"] == "w":
				if (not room_at(H["X"] - 1, H["d"]) and not in_hull(H["X"] - 1, H["d"])) or (not room_at(H["X"], H["d"]) and not in_hull(H["X"], H["d"])):
					n += 1
			else:
				var c := int(floor(H["x"]))
				if not room_at(c, H["e"] - 1) and not in_hull(c, H["e"] - 1):
					n += 1
		if R["hp"] <= 0:
			n += 1
		var duct := 0.0
		if vl != null and vl["rooms"].get(r["id"], false):
			duct = DATA["duct"]["air"]
		var x: float = min(3, n) * A["out"] / sqrt(r["nc"]) + (0.0 if SL.get(r["id"], false) else vk) + duct
		x = min(1.0, x * dt)
		if R["water"] >= 100 * r["nc"] * 0.98:
			x = 0.0
		R["o2"] += (A["o2"] - R["o2"]) * x
		R["co2"] += (0.04 - R["co2"]) * x
		R["co"] -= R["co"] * x
		for qid in r["nb"]:
			var Q: Dictionary = S["rooms"][qid]
			var d4: float = (R["temp"] - Q["temp"]) * T["cond"] * dt
			R["temp"] -= d4
			Q["temp"] += d4

# ---- 浸水の流れ（waterFlow） ----
func _mvB(F: Dictionary, To: Dictionary, x: float) -> void:
	if F["water"] <= 0:
		return
	var q: float = min(1.0, x / F["water"])
	if F["bl"]:
		var b: float = F["bl"] * q
		F["bl"] -= b
		To["bl"] = To["bl"] + b
	if F["oil"]:
		var b2: float = F["oil"] * q
		F["oil"] -= b2
		To["oil"] = To["oil"] + b2

func water_flow(dt: float) -> void:
	var W: Dictionary = DATA["water"]
	var FL: Dictionary = DATA["flood"]
	var flows := []
	var wo: Dictionary = S["wo"]
	var ops := open_ops()
	for o in ops:
		var A: Dictionary = SH["byId"][o["a"]]
		var B: Dictionary = SH["byId"][o["b"]]
		var RA: Dictionary = S["rooms"][o["a"]]
		var RB: Dictionary = S["rooms"][o["b"]]
		if not RA["water"] and not RB["water"]:
			continue
		var x := 0.0
		if o["k"] == "h":
			if o.get("wall", false) and not (wo.get(str(o["c"]) + "," + str(o["d"]), -INF) > S["t"]):
				continue
			var y1: float = o["d"] + 1
			var hA: float = max(0.0, y1 - w_at(A, o["c"]))
			var hB: float = max(0.0, y1 - w_at(B, o["c"]))
			var eq: float = (hA - hB) * 100.0 / (1.0 / A["w"] + 1.0 / B["w"])
			var gk: float = o["g"] * FL["gap"] if o.has("g") else 1.0
			x = sign(eq) * min(abs(eq) * 0.5, W["door"] * (0.5 if o.get("hole", false) else 1.0) * gk * sqrt(abs(hA - hB)) * dt)
		else:
			var free: float = 100.0 * B["nc"] - RB["water"]
			var depA: float = max(0.0, min(A["h"], A["d"] + A["h"] - w_at(A, o["c"] + 0.5)))
			if RA["water"] > 0 and free > 0 and depA > 0.005:
				var gk2: float = o["g"] * FL["gap"] * 2.0 if o.has("g") else 1.0
				x = min(RA["water"], min(free, (W["hole"] if o.get("hole", false) else W["hatch"]) * gk2 * min(1.0, sqrt(max(0.06, depA))) * dt))
			elif free <= 0 and RB["water"] > 100.0 * B["nc"]:
				x = -(RB["water"] - 100.0 * B["nc"])
		if not x:
			continue
		if x > 0:
			x = min(x, RA["water"])
			_mvB(RA, RB, x)
			RA["water"] -= x
			RB["water"] += x
		else:
			x = max(x, -RB["water"])
			_mvB(RB, RA, -x)
			RB["water"] += x
			RA["water"] -= x
		var rate: float = x / dt
		if abs(rate) > W["show"]:
			var F: Dictionary = RA if x > 0 else RB
			flows.append({"k": o["k"], "c": o["c"], "d": o["d"], "dir": sign(x), "rate": abs(rate), "hole": o.get("hole", false),
				"red": min(1.0, F["bl"] / F["water"] / 0.18) if F["water"] > 0 else 0.0})
		if abs(rate) > W["sweep"]:
			for m in S["crew"]:
				pass   # 水兵が流される（この試しでは水兵を入れていない。JS も同じ）
	for r in SH["rooms"]:
		var R: Dictionary = S["rooms"][r["id"]]
		if not R.get("leak", false):
			continue
	for r in SH["rooms"]:
		var R: Dictionary = S["rooms"][r["id"]]
		var cap: float = 100.0 * r["nc"]
		if R["water"] <= cap:
			continue
		var up = null
		for o in SH["open"]:
			if o["k"] == "v" and o["b"] == r["id"]:
				up = o
				break
		if up != null:
			_mvB(R, S["rooms"][up["a"]], R["water"] - cap)
			S["rooms"][up["a"]]["water"] += R["water"] - cap
		R["water"] = cap
	for r in SH["rooms"]:
		var R: Dictionary = S["rooms"][r["id"]]
		if not R["bl"] and not R["oil"]:
			continue
		if R["water"] < 0.5:
			R["bl"] = 0.0
			R["oil"] = 0.0
		else:
			R["bl"] = min(R["bl"], R["water"] * W["bloodMax"])
			R["oil"] = min(R["oil"], R["water"] * W["bloodMax"])
	S["wflow"] = flows
