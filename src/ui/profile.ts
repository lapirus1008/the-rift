import Phaser from 'phaser';
import { load, persist, clearedStage, isUnlocked } from '../core/save';
import { cleanName, NAME_MAX } from '../core/profileCode';
import { bagPower, unitPower } from '../core/power';
import { myHero, publish } from '../core/friends';
import { UNITS, UNIT_IDS } from '../data/units';
import { ENEMY_IDS } from '../data/enemies';
import { STAGES } from '../data/stages';
import { W, C, txt, button, panel, popup, toast, fit } from './theme';
import { texKey } from '../scenes/BootScene';

/** 별명 입력. 바뀌었으면 true */
export function askName(scene: Phaser.Scene): boolean {
  const s = load();
  const raw = window.prompt(`친구에게 보일 별명을 정해 주세요 (${NAME_MAX}자까지)\n실명이나 연락처는 쓰지 마세요`, s.name);
  if (raw === null) return false;
  const n = cleanName(raw);
  if (!n) return toast(scene, '쓸 수 없는 별명이에요', 640, C.bad), false;
  s.name = n;
  persist();
  void publish(s, true);
  return true;
}

/** 내 현황 창 */
export function openProfile(scene: Phaser.Scene, onClose: () => void) {
  const s = load();
  const { layer, top, bottom, close } = popup(scene, '내 현황', 1000, onClose);
  const add = <T extends Phaser.GameObjects.GameObject>(o: T) => (layer.add(o), o);
  const cx = W / 2;
  const again = () => (layer.destroy(), openProfile(scene, onClose));
  const hero = myHero(s);

  add(panel(scene, 138, top + 178, 156, 156, 0x26314c, C.gold));
  add(scene.add.image(138, top + 176, texKey(hero)).setDisplaySize(124, 124));
  add(fit(txt(scene, 240, top + 122, s.name || '이름 없는 용사', 28, C.white, true).setOrigin(0, 0.5), 260));
  add(button(scene, 590, top + 122, 120, 54, '별명', () => askName(scene) && again(), C.panelLight, 18).root);
  add(txt(scene, 240, top + 176, '전투력', 20, C.dim).setOrigin(0, 0.5));
  add(txt(scene, 330, top + 176, bagPower(s).toLocaleString(), 34, C.gold, true).setOrigin(0, 0.5));
  add(txt(scene, 240, top + 228, `대표 용사: ${UNITS[hero].name} (전투력 ${unitPower(s, hero)})`, 18, C.dim).setOrigin(0, 0.5));

  const stars = Object.values(s.stars).reduce((a, b) => a + b, 0);
  const rows: [string, string][] = [
    ['최고 스테이지', `${clearedStage(s)} / ${STAGES.length}`],
    ['모은 별', `${stars} / ${STAGES.length * 3}`],
    ['무한 균열', `${s.endlessBest}웨이브`],
    ['모은 용사', `${UNIT_IDS.filter((id) => isUnlocked(s, id)).length} / ${UNIT_IDS.length}`],
    ['만난 몬스터', `${ENEMY_IDS.filter((id) => s.kills[id]).length} / ${ENEMY_IDS.length}`],
    ['처치한 몬스터', `${s.stats.kills.toLocaleString()}`],
    ['합체 횟수', `${s.stats.merges.toLocaleString()}`],
    ['3성 완성', `${s.stats.star4.toLocaleString()}`],
  ];
  rows.forEach(([k, v], i) => {
    const x = i % 2 ? cx + 152 : cx - 152;
    const y = top + 318 + Math.floor(i / 2) * 84;
    add(panel(scene, x, y, 292, 74, 0x26314c, C.line, 12));
    add(txt(scene, x, y - 17, k, 17, C.dim));
    add(txt(scene, x, y + 14, v, 24, C.white, true));
  });

  // 대표 용사 고르기 (친구에게 지원 보내는 용사)
  add(txt(scene, 60, top + 652, '대표 용사 (친구에게 지원 보냄)', 19, C.accent, true).setOrigin(0, 0.5));
  const own = UNIT_IDS.filter((id) => isUnlocked(s, id));
  own.forEach((id, i) => {
    const x = 96 + (i % 7) * 88;
    const y = top + 722 + Math.floor(i / 7) * 88;
    add(panel(scene, x, y, 80, 80, id === hero ? 0x4a3a10 : 0x26314c, id === hero ? C.gold : C.line, 10));
    add(scene.add.image(x, y, texKey(id)).setDisplaySize(60, 60));
    const z = add(scene.add.zone(x, y, 80, 80).setInteractive({ useHandCursor: true }));
    z.on('pointerup', () => {
      s.hero = id;
      persist();
      void publish(s, true);
      again();
    });
  });
  add(button(scene, cx, bottom - 58, 260, 72, '닫기', close, 0x3f9560, 26).root);
}
