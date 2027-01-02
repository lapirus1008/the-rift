import Phaser from 'phaser';
import { SKILLS, SKILL_IDS, SkillId, SLOT_UNLOCK, cleanSkills, recommendSkills, stageWeakness } from '../data/skills';
import { ELEMENTS } from '../data/enemies';
import type { StageDef } from '../data/stages';
import { load, persist, clearedStage } from '../core/save';
import { sfx } from '../core/sfx';
import { W, C, txt, button, panel, popup, toast, fit } from './theme';

const AIM = { none: '누르면 바로 발동', point: '위치 고르기', lane: '세로 줄 고르기', row: '높이 고르기' };
const elName = (id: SkillId) => (SKILLS[id].el ? ELEMENTS[SKILLS[id].el!].name : '도움');
const elColor = (id: SkillId) => (SKILLS[id].el ? ELEMENTS[SKILLS[id].el!].color : C.good);

/** 전투 스킬 고르기: 위 칸을 누르고 아래 스킬을 누르면 그 칸에 들어간다. stage 를 주면 그 스테이지에 좋은 스킬을 표시 */
export function openSkills(scene: Phaser.Scene, onClose?: () => void, stage?: StageDef) {
  const { layer, top, bottom, close } = popup(scene, '전투 스킬', 1180, onClose);
  const cleared = clearedStage(load());
  const good = stage ? recommendSkills(stage, cleared) : [];
  let slot = 0;
  let info: SkillId = cleanSkills(load().skills, cleared)[0];
  const body = scene.add.container(0, 0);
  layer.add(body);
  const draw = () => {
    body.removeAll(true);
    const s = load();
    const mine = (s.skills = cleanSkills(s.skills, cleared));
    body.add(txt(scene, W / 2, top + 94, stage ? `이 스테이지의 약점: ${stageWeakness(stage).slice(0, 2).map((w) => ELEMENTS[w.el].name).join(' · ')}` : '바꿀 칸을 누르고 아래에서 스킬을 고르세요', 18, stage ? C.gold : C.dim));
    SLOT_UNLOCK.forEach((need, i) => {
      const x = W / 2 + (i - 1) * 180;
      const y = top + 196;
      const id = mine[i];
      if (!id) {
        body.add(panel(scene, x, y, 164, 160, 0x1a2338, C.line, 20));
        body.add(txt(scene, x, y, cleared >= need ? '비어 있음' : `${need}단계를 깨면\n칸이 열려요`, 17, C.dim));
        if (cleared < need) return;
      } else {
        body.add(panel(scene, x, y, 164, 160, i === slot ? 0x4a5d88 : 0x26314c, i === slot ? C.gold : SKILLS[id].color, 20));
        body.add(scene.add.image(x, y - 20, `sk_${id}`).setDisplaySize(92, 92));
        body.add(fit(txt(scene, x, y + 54, SKILLS[id].name, 18, C.white, true), 148));
      }
      const z = scene.add.zone(x, y, 164, 160).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => (sfx.click(), (slot = i), id && (info = id), draw()));
      body.add(z);
    });
    SKILL_IDS.forEach((id, k) => card(id, 162 + (k % 3) * 198, top + 366 + Math.floor(k / 3) * 156, mine.indexOf(id)));
    // 고른 스킬 설명
    const d = SKILLS[info];
    body.add(panel(scene, W / 2, top + 978, 610, 116, 0x1f2942, d.color, 14));
    body.add(txt(scene, 74, top + 946, d.name, 21, d.color, true).setOrigin(0, 0.5));
    body.add(txt(scene, 646, top + 946, `${elName(info)} · ${AIM[d.aim]}`, 17, C.accent, true).setOrigin(1, 0.5));
    body.add(txt(scene, 74, top + 992, d.desc, 17).setOrigin(0, 0.5).setWordWrapWidth(570).setAlign('left'));
  };
  const card = (id: SkillId, x: number, y: number, at: number) => {
    const d = SKILLS[id];
    const open = d.unlock <= cleared;
    const rec = good.includes(id);
    body.add(panel(scene, x, y, 188, 146, at >= 0 ? 0x2f5f48 : 0x26314c, at >= 0 ? C.good : rec ? C.gold : C.line, 14));
    const ic = scene.add.image(x, y - 24, `sk_${id}`).setDisplaySize(76, 76);
    if (!open) ic.setTint(0x4b546a).setAlpha(0.6);
    body.add(ic);
    body.add(txt(scene, x - 84, y - 54, elName(id), 14, open ? elColor(id) : C.dim, true).setOrigin(0, 0.5));
    if (at >= 0) body.add(txt(scene, x + 84, y - 54, `${at + 1}번`, 15, C.good, true).setOrigin(1, 0.5));
    else if (rec) body.add(txt(scene, x + 84, y - 54, '추천', 15, C.gold, true).setOrigin(1, 0.5));
    body.add(fit(txt(scene, x, y + 32, d.name, 17, open ? C.white : C.dim, true), 172));
    body.add(fit(txt(scene, x, y + 57, open ? (at >= 0 ? '장착 중' : '누르면 장착') : `${d.unlock}단계 클리어`, 14, at >= 0 ? C.good : C.dim), 172));
    const z = scene.add.zone(x, y, 188, 146).setInteractive({ useHandCursor: true });
    z.on('pointerup', () => {
      sfx.click();
      info = id;
      draw();
      if (!open) return toast(scene, `스테이지 ${d.unlock}을 클리어하면 열려요`, 640, C.gold);
      if (at === slot) return;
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
  if (good.length)
    layer.add(button(scene, W / 2 - 150, bottom - 62, 280, 76, '추천 스킬로 바꾸기', () => {
      const s = load();
      s.skills = cleanSkills([...good, ...s.skills], cleared);
      persist();
      info = s.skills[0];
      draw();
    }, 0xb98a2a, 22).root);
  layer.add(button(scene, good.length ? W / 2 + 150 : W / 2, bottom - 62, 260, 76, '완료', close, 0x3f9560, 26).root);
}
