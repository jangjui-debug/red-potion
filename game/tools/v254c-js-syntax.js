// v2.54c 게임 js 전부 문법 검사: v2.53g에서 설명 글이 코드를 가려 map_tour.js가 통째로 안 읽혀 던전 순회 단추가 먹통이 된 일(형 2026-12-19)
const root=(typeof scriptArgs!=='undefined'&&scriptArgs[1])||'.';
const files=["art_anim.js","art_dir.js","art_dir3d_file_meta.js","art_dir3d_hold.js","art_dir_astra_file_meta.js","art_dir_file_meta.js","art_hd.js","art_props_astra_meta.js","art_px.js","art_tile.js","auto_hunt.js","auto_hunt_ui.js","boss_parts.js","castle_lab.js","castle_layouts.js","data.js","dev.js","dungeon.js","dungeon_editor.js","dungeon_maps.js","game.js","gfx.js","guild_hq.js","horde.js","horde_cave.js","horde_ui.js","hq_live.js","land_art.js","land_themes.js","map_tour.js","maze_devices.js","maze_paint.js","nc_defense.js","nc_invasion.js","pad.js","post.js","prologue.js","rng.js","sim_worker.js","sprites.js","temper_fx.js","two_controls.js","ui.js","worldmap.js"];
const bad=[];for(const f of files){try{new Function(read(root+'/js/'+f));}catch(e){bad.push(f+': '+e);}}
if(bad.length)throw Error(bad.join('\n'));
print('v254c-js-syntax 통과 · '+files.length+'개');
