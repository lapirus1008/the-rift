import Phaser from 'phaser';
import { StageDef, recommendedPower, endlessStage, ENDLESS_REWARDS } from '../data/stages';
import { ENEMIES, ELEMENTS } from '../data/enemies';
import { cleanSkills, recommendSkills, stageWeakness } from '../data/skills';
import { UNITS } from '../data/units';
import { load, bagValid, clearedStage, dayKey, supportState, SUPPORT_DAILY, WIN_CARDS } from '../core/save';
import { bagPower, verdict } from '../core/power';
import { mercenary, toSupport, Support } from '../core/friends';
import { sfx } from '../core/sfx';
import { W, C, txt, button, panel, popup, toast, starsText, fit } from './theme';
import { openSkills } from './skillPicker';
import { texKey } from '../scenes/BootScene';

const TONE = { good: C.good, mid: C.gold, bad: C.bad };

/** 스테이지 정보 창: 적 구성 · 보상 · 권장 전투력 비교 · 지원군 고르기 · 출격. stage 가 없으면 무한 균열 */
export function openStageInfo(scene: Phaser.Scene, stage: StageDef | null) {
  const s = load();
  const st = stage ?? endlessStage();
  const { layer, top, bottom, close } = popup(scene, stage ? `스테이지 ${stage.id}` : '무한 균열', 1064, undefined, st.boss ? C.bad : C.accent);
  const add = <T extends Phaser.GameObjects.GameObject>(o: T) => (layer.add(o), o);
  const cx = W / 2;
  const stars = stage ? s.stars[stage.id] ?? 0 : 0;
  add(txt(scene, cx, top + 100, stage ? `${stage.name} · ${stage.waves.length}웨이브` : '끝없이 강해지는 웨이브에 도전', 21, C.dim));
  if (stage) add(txt(scene, cx, top + 144, starsText(stars), 36, C.gold, true));
  else add(txt(scene, cx, top + 144, `최고 기록 ${s.endlessBest}웨이브`, 28, C.gold, true));

  // ── 나오는 몬스터 (누르면 특징) ──
  add(txt(scene, 60, top + 196, '나오는 몬스터', 20, C.accent, true).setOrigin(0, 0.5));
  const ids = stage ? [...new Set(st.waves.flatMap((w) => w.spawns.map(([id]) => id)))] : ['golem', 'boneking', 'voideye', 'shielder', 'shaman', 'splitter'];
  ids.sort((a, b) => Number(!!ENEMIES[b].boss) - Number(!!ENEMIES[a].boss));
  const step = Math.min(104, 600 / ids.length);
  const trait = add(txt(scene, cx, top + 356, '몬스터를 누르면 특징을 볼 수 있어요', 18, C.dim));
  ids.forEach((id, i) => {
    const x = cx + (i - (ids.length - 1) / 2) * step;
    const e = ENEMIES[id];
    add(panel(scene, x, top + 272, step - 10, 104, 0x26314c, e.boss ? C.bad : C.line, 12));
    add(scene.add.image(x, top + 260, texKey(id)).setDisplaySize(62, 62));
    add(fit(txt(scene, x, top + 306, e.name, 15, e.boss ? 0xff9a9a : C.white), step - 16));
    const z = add(scene.add.zone(x, top + 272, step - 10, 104).setInteractive({ useHandCursor: true }));
    z.on('pointerup', () => (sfx.click(), fit(trait.setText(`${e.name}: ${e.trait}${e.weak ? ` · 약점 ${ELEMENTS[e.weak].name}` : ''}`).setColor('#f0cf4a'), 610)));
  });

  // ── 약점과 장착 스킬 ──
  const skillBox = scene.add.container(0, 0);
  add(skillBox);
  const drawSkills = () => {
    skillBox.removeAll(true);
    const cleared = clearedStage(load());
    const mine = cleanSkills(load().skills, cleared);
    const good = stage ? recommendSkills(stage, cleared) : [];
    skillBox.add(panel(scene, cx, top + 430, 600, 96, 0x26314c));
    skillBox.add(txt(scene, 80, top + 408, stage ? '약점' : '장착 스킬', 18, C.dim).setOrigin(0, 0.5));
    if (stage) {
      const weak = stageWeakness(stage).slice(0, 2);
      weak.forEach((w, i) => skillBox.add(txt(scene, 80 + i * 92, top + 446, ELEMENTS[w.el].name, 25, ELEMENTS[w.el].color, true).setOrigin(0, 0.5)));
      skillBox.add(txt(scene, 340, top + 408, '장착 스킬', 18, C.dim).setOrigin(1, 0.5));
      const hit = mine.filter((id) => good.includes(id)).length;
      skillBox.add(fit(txt(scene, 340, top + 446, hit ? `${hit}개 잘 맞음` : good.length ? '바꾸면 유리' : '', 18, hit ? C.good : C.gold, true).setOrigin(1, 0.5), 130));
    } else skillBox.add(fit(txt(scene, 80, top + 446, '누르면 바꿀 수 있어요', 18, C.gold).setOrigin(0, 0.5), 250));
    mine.forEach((id, i) => {
      const x = 404 + i * 88;
      skillBox.add(panel(scene, x, top + 430, 78, 78, 0x1a2338, good.includes(id) ? C.good : C.line, 12));
      skillBox.add(scene.add.image(x, top + 430, `sk_${id}`).setDisplaySize(64, 64));
    });
    const z = scene.add.zone(cx, top + 430, 600, 96).setInteractive({ useHandCursor: true });
    z.on('pointerup', () => (sfx.click(), openSkills(scene, drawSkills, stage ?? undefined)));
    skillBox.add(z);
  };
  drawSkills();

  // ── 전투력 비교 ──
  const mine = bagPower(s);
  add(panel(scene, cx, top + 540, 600, 104, 0x26314c));
  add(txt(scene, cx - 150, top + 516, '내 전투력', 18, C.dim));
  add(txt(scene, cx - 150, top + 554, mine.toLocaleString(), 32, C.white, true));
  if (stage) {
    const need = recommendedPower(stage);
    const v = verdict(mine, need);
    add(txt(scene, cx + 150, top + 516, `권장 ${need.toLocaleString()}`, 18, C.dim));
    add(txt(scene, cx + 150, top + 554, v.text, 25, TONE[v.tone], true));
  } else {
    const next = ENDLESS_REWARDS.find((r) => !s.got.includes(`e:${r.wave}`));
    add(txt(scene, cx + 150, top + 516, '다음 기록 보상', 18, C.dim));
    add(txt(scene, cx + 150, top + 554, next ? `${next.wave}웨이브 · 보석 ${next.gems}` : '모두 받음', 22, C.gold, true));
  }

  // ── 보상 ──
  add(txt(scene, 60, top + 624, '보상', 20, C.accent, true).setOrigin(0, 0.5));
  const lines = stage
    ? [`${stars ? `다시 클리어: 골드 ${Math.round(stage.reward * 0.8).toLocaleString()}까지` : `첫 클리어: 골드 ${stage.reward.toLocaleString()}까지 · 보석 ${stage.gems}`} · 용사 카드 ${WIN_CARDS}장`, stars === 3 ? '별 3개 보너스: 받음' : '별 3개 보너스: 보석 20 (성벽 피해 없이)']
    : ['막아낸 웨이브가 많을수록 골드를 많이 받아요', '처음 넘은 3웨이브마다 보석 (한 번씩)'];
  lines.forEach((l, i) => add(txt(scene, cx, top + 660 + i * 32, l, 19)));

  // ── 지원군 ──
  const day = supportState(s);
  add(txt(scene, 60, top + 742, '지원군', 20, C.accent, true).setOrigin(0, 0.5));
  add(txt(scene, W - 60, top + 742, `오늘 ${day.left}/${SUPPORT_DAILY}번 남음`, 18, day.left ? C.good : C.dim).setOrigin(1, 0.5));
  const list: Support[] = [mercenary(s, dayKey(s)), ...s.friends.map((f) => toSupport(s, f))].filter((p) => !day.used.includes(p.code));
  let sel: Support | undefined;
  let page = 0;
  const row = scene.add.container(0, 0);
  add(row);
  const PER = 4;
  const draw = () => {
    row.removeAll(true);
    if (!day.left) return void row.add(txt(scene, cx, top + 830, '오늘은 지원군을 모두 불렀어요', 20, C.dim));
    list.slice(page * PER, page * PER + PER).forEach((p, i) => {
      const x = 144 + i * 144;
      const on = sel?.code === p.code;
      row.add(panel(scene, x, top + 832, 132, 138, on ? 0x2f6f50 : 0x26314c, on ? C.good : C.line, 12));
      row.add(scene.add.image(x, top + 808, texKey(p.id)).setDisplaySize(62, 62));
      row.add(fit(txt(scene, x, top + 854, p.name, 15), 122));
      row.add(txt(scene, x, top + 881, `${on ? '선택 ' : ''}Lv.${p.lv}`, 15, on ? C.good : C.gold, true));
      const z = scene.add.zone(x, top + 832, 132, 138).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => {
        sfx.click();
        sel = on ? undefined : p;
        fit(trait.setText(sel ? `${UNITS[p.id].name}: ${UNITS[p.id].trait}` : ''), 610);
        draw();
      });
      row.add(z);
    });
    if (list.length > PER) row.add(button(scene, W - 82, top + 776, 90, 40, '더보기', () => ((page = (page + 1) % Math.ceil(list.length / PER)), draw()), C.panelLight, 15).root);
    else if (list.length < PER) row.add(button(scene, 144 + list.length * 144, top + 832, 132, 138, '친구\n추가', () => scene.scene.start('Friends'), C.panelLight, 20).root);
  };
  draw();

  add(button(scene, cx - 220, bottom - 66, 160, 84, '팀', () => scene.scene.start('BagEdit'), C.panelLight, 24).root);
  add(button(scene, cx - 48, bottom - 66, 160, 84, '스킬', () => openSkills(scene, drawSkills, stage ?? undefined), 0x5c6fb0, 24).root);
  add(button(scene, cx + 176, bottom - 66, 260, 84, '출격', () => {
    if (!bagValid(load())) return toast(scene, '팀 8명을 먼저 채우세요', 600, C.bad);
    close();
    scene.scene.start('Battle', stage ? { stageId: stage.id, support: sel } : { mode: 'endless', support: sel });
  }, 0x3f9560, 32).root);
}
