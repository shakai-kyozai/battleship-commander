#!/usr/bin/env python3
# 役の腕前・基礎訓練・司令官のアイコン（game-icons.net、CC BY 3.0）を data/SKICON.js に書き出す。
# 使い方：npm pack @iconify-json/game-icons して開いた package/icons.json を渡す
#   python3 tools/skill_icons.py <icons.json>
# アイコンを変えるときは下の MAP の右（game-icons の名前）を変える。
import json, sys
MAP = {
 'e_boil':'steam','e_cool':'thermometer-cold','e_eye':'valve','e_tune':'monkey-wrench','e_chief':'gears',
 'm_fire':'fire-extinguisher','m_plug':'droplet-splash','m_tidy':'broom','m_door':'airtight-hatch','m_pump':'manual-water-pump',
 'g_load':'artillery-shell','g_aa':'biplane','g_rng':'crosshair','g_torp':'torpedo','g_vital':'on-target',
 'h_wheel':'ship-wheel','h_look':'binoculars','h_turn':'clockwise-rotation','h_zig':'zig-arrow','h_sig':'flying-flag',
 'u_dcWork':'wrench','u_walk':'running-shoe','u_gun':'cannon','u_med':'medical-pack','u_tough':'brodie-helmet','u_gas':'gas-mask','u_nerve':'spiky-explosion',
 'adm':'captain-hat-profile','g_capt':'police-officer-head','g_gacha':'card-random','r_eng':'big-gear','r_mech':'hand-bandage','r_gun':'cannon','r_helm':'anchor','all':'life-jacket',
 'g_fame':'laurel-crown','g_sx':'round-star','g_fx':'round-star','g_rx':'round-star','g_res':'upgrade','g_mod':'hammer-nails','g_train':'muscle-up','g_medal':'star-medal','g_help':'help',
 'm_story':'treasure-map','m_free':'compass','m_tut':'graduate-cap','m_build':'anvil','m_yard':'crane','m_char':'character','m_go':'ship-bow','m_prep':'spanner',
 'ms_survive':'life-buoy','ms_escort':'cargo-ship','ms_breakout':'checkered-flag','ms_destroy':'crossed-sabres','ms_intercept':'radar-sweep','ms_airdef':'biplane','ms_rescue':'shield','ms_rearguard':'shield-reflect','ms_fleet':'battleship','ms_wave':'wave-strike','ms_practice':'graduate-cap',
 'u_time':'stopwatch','u_solo':'person','u_multi':'three-friends','u_navy':'flying-flag','u_redo':'anticlockwise-rotation','u_port':'harbor-dock','u_fix':'auto-repair','u_gore':'drop','u_phone':'smartphone','u_lock':'padlock','u_ally':'battleship','u_back':'return-arrow','u_goal':'flag-objective','u_tide':'scales','u_crew':'three-friends','u_edit':'spanner','u_weight':'weight','u_speed':'speedometer','md_armor':'checked-shield','md_disp':'expand','md_sp':'star-formation','u_lock':'padlock','u_trash':'trash-can','u_bed':'bed','u_walk':'footsteps','u_save':'save','u_pause':'pause-button','u_play':'play-button','u_menu':'hamburger-menu','u_cheer':'megaphone','u_ship':'battleship','u_prop':'boat-propeller','u_pump':'oil-pump',}
ic = json.load(open(sys.argv[1], encoding='utf-8'))['icons']
out = {k: ic[v]['body'] for k, v in MAP.items()}
# 経験は★（先生 2026-12-19「経験値は★にしましょう」）。艦の経験＝★＋艦・役の経験＝★＋人・自由経験＝★だけ。
# ★の右下を丸く切りぬいて小さな印を置く（mask の id はキーごと）
COMBO = {'g_sx': 'battleship', 'g_rx': 'three-friends'}
for k, b in COMBO.items():
    out[k] = (f'<defs><mask id="xm_{k}" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="#fff"/>'
              f'<circle cx="384" cy="384" r="170" fill="#000"/></mask></defs><g mask="url(#xm_{k})"><g transform="translate(0 0) scale(.86)">{ic["round-star"]["body"]}</g></g>'
              f'<g transform="translate(232 232) scale(.6)">{ic[b]["body"]}</g>')
    MAP[k] = 'round-star+' + b
src = {k: v for k, v in MAP.items()}  # COMBO のあと
with open('data/SKICON.js', 'w', encoding='utf-8') as f:
    f.write('const SKICON=' + json.dumps({'vb': 512, 'by': 'game-icons.net (Lorc, Delapouite ほか)', 'lic': 'CC BY 3.0', 'src': src, 'i': out}, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(out), 'icons')
