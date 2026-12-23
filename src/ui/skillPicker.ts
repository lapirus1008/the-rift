import Phaser from 'phaser';
import { SKILLS, SKILL_IDS, SkillId } from '../data/skills';
import { load, persist, clearedStage } from '../core/save';
import { sfx } from '../core/sfx';
import { W, C, txt, button, panel, popup, toast, fit } from './theme';

const AIM = { none: '누르면 바로', point: '위치 지정', lane: '줄 지정' };

/** 전투 스킬 3개 고르기: 위 칸을 누르고 아래 스킬을 누르면 그 칸에 들어간다 */
export function openSkills(scene: Phaser.Scene, onClose?: () => void) {
  const { layer, top, bottom, close } = popup(scene, '전투 스킬', 1130, onClose);
  let slot = 0;
  const body = scene.add.container(0, 0);
  layer.add(body);
  const draw = () => {
    body.removeAll(true);
    const s = load();
    const cleared = clearedStage(s);
    body.add(txt(scene, W / 2, top + 96, '바꿀 칸을 누르고 아래에서 스킬을 고르세요', 18, C.dim));
    s.skills.forEach((id, i) => {
      const x = W / 2 + (i - 1) * 180;
      const y = top + 206;
      body.add(panel(scene, x, y, 164, 176, i === slot ? 0x4a5d88 : 0x26314c, i === slot ? C.gold : SKILLS[id].color, 20));
      body.add(scene.add.image(x, y - 20, `sk_${id}`).setDisplaySize(100, 100));
      body.add(fit(txt(scene, x, y + 58, SKILLS[id].name, 18, C.white, true), 148));
      const z = scene.add.zone(x, y, 164, 176).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => (sfx.click(), (slot = i), draw()));
      body.add(z);
    });
    SKILL_IDS.forEach((id, k) => pick(id, top + 366 + k * 112, s.skills.indexOf(id), cleared >= SKILLS[id].unlock));
  };
  const pick = (id: SkillId, y: number, at: number, open: boolean) => {
    const d = SKILLS[id];
    body.add(panel(scene, W / 2, y, 610, 102, at >= 0 ? 0x2f5f48 : 0x26314c, at >= 0 ? C.good : C.line, 16));
    const ic = scene.add.image(102, y, `sk_${id}`).setDisplaySize(76, 76);
    if (!open) ic.setTint(0x5b647a);
    body.add(ic);
    body.add(txt(scene, 154, y - 22, d.name, 21, open ? C.white : C.dim, true).setOrigin(0, 0.5));
    body.add(txt(scene, 648, y - 22, open ? (at >= 0 ? `${at + 1}번 칸` : AIM[d.aim]) : `${d.unlock}단계 해금`, 17, at >= 0 ? C.good : open ? C.gold : C.dim, true).setOrigin(1, 0.5));
    body.add(fit(txt(scene, 154, y + 20, d.desc, 17, C.dim).setOrigin(0, 0.5), 490));
    const z = scene.add.zone(W / 2, y, 610, 102).setInteractive({ useHandCursor: true });
    z.on('pointerup', () => {
      if (!open) return toast(scene, `스테이지 ${d.unlock}을 클리어하면 열려요`, 640, C.gold);
      sfx.click();
      const s = load();
      // 이미 다른 칸에 있으면 자리를 맞바꾼다
      if (at >= 0) s.skills[at] = s.skills[slot];
      s.skills[slot] = id;
      persist();
      slot = (slot + 1) % s.skills.length;
      draw();
    });
    body.add(z);
  };
  draw();
  layer.add(button(scene, W / 2, bottom - 56, 260, 76, '완료', close, 0x3f9560, 26).root);
}
