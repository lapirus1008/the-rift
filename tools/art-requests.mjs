#!/usr/bin/env node
/**
 * 이미지 요청서를 만든다. 프롬프트는 이 파일에서만 고친다.
 *   node tools/art-requests.mjs [복사용.html]
 *   → docs/ART_REQUESTS.md, 인자를 주면 참고 이미지까지 담은 복사용 페이지도
 *
 * 프롬프트 원칙 (1번 결과에서 배운 것)
 *  - 한 장에 한 명. "2×2로 네 명" 은 지켜지지 않았다
 *  - 참고 이미지에도 한 명만. 여러 명이 든 시트를 붙이면 안 시킨 캐릭터까지 그린다
 *  - 가장 중요한 말(한 명만, 무엇을)을 맨 앞에. 빼 달라는 말은 짧게
 */
import fs from 'node:fs';

const STYLE = 'Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body';
const FRAME = 'Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text';

const boss = (what) =>
  `One single monster, alone in the picture: ${what}. ${STYLE}. Use the reference image only for the drawing style and pixel size, do not draw the stone golem from it. Clear bright highlights so it stays readable on a dark battlefield. ${FRAME}.`;
const attack = (who, pose, facing) =>
  `Redraw the one character from the reference image in a new action pose: ${who}, ${pose}. ${facing}. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. ${STYLE}. ${FRAME}, no flying projectiles, no motion lines.`;
const ground = (floor, edges, light) =>
  `Empty battlefield floor for a vertical mobile game, seen from high above, 9:16. ${floor}, calm, dark, even and low contrast across the whole center and lower half. ${edges} only along the left and right borders. A narrow glowing rift crack in a dark sky across the very top edge. ${light}. Detailed pixel art with crisp square pixels. Deserted scenery only, no text.`;
const splash = (who) =>
  `One single character, alone in the picture: ${who}. Vertical 9:16 pixel art splash illustration, dynamic heroic pose, face clearly visible in the upper half, dramatic rim light, golden particles, dark purple rift background, highly detailed crisp pixel art, no text, no frame.`;

const R = 'Body turned to the right';
const V = 'Facing the viewer';
const ITEMS = [
  { g: '보스', n: '해골왕', ref: 'golem', p: boss('an undead skeleton king with a cracked golden crown, a torn royal purple cape, glowing green eye sockets and green light between his ribs, both hands resting on a massive bone greatsword planted in front of him'), cmd: 'sprite boneking --size 128 --colors 40' },
  { g: '보스', n: '심연의 눈', ref: 'golem', p: boss('a floating abyss eye, one giant glowing crimson eyeball with a vertical slit pupil, wrapped in purple flesh with small sharp teeth around the eye and eight short curling tentacles').replace(', chibi proportions with a big head and a short body', ''), cmd: 'sprite voideye --size 128 --colors 40' },

  { g: '배경', n: '균열 입구', p: ground('Ancient purple stone tiles with small cracks and a little moss', 'Broken stone gate pillars', 'Violet light'), cmd: 'bg ch1' },
  { g: '배경', n: '해골 회랑', p: ground('Cracked grey-green marble tiles', 'Old bones and lit candles', 'Pale green ghost light'), cmd: 'bg ch2' },
  { g: '배경', n: '박쥐 동굴', p: ground('Deep blue cave rock floor', 'Wet rocks, stalagmites and glowing cyan mushrooms', 'Cold cyan light'), cmd: 'bg ch3' },
  { g: '배경', n: '오크 전초기지', p: ground('Dry reddish brown packed dirt', 'Wooden spiked palisades, torches and tattered war banners', 'Warm orange fire light'), cmd: 'bg ch4' },
  { g: '배경', n: '공허의 숲', p: ground('Dark teal forest ground', 'Twisted leafless trees and glowing teal roots', 'Dim teal light with drifting spores'), cmd: 'bg ch5' },
  { g: '배경', n: '균열의 심장', p: ground('Black volcanic rock with thin crimson veins', 'Large glowing crimson crystals', 'Intense red light'), cmd: 'bg ch6' },
  { g: '배경', n: '무한 균열', p: ground('Smooth obsidian platform with a faint golden rune circle', 'Stars and golden nebula of deep space', 'Soft golden light'), cmd: 'bg endless' },

  ...[
    ['knight', '기사', 'the silver armored knight', 'swinging his short sword forward with the blue shield raised'],
    ['archer', '궁수', 'the green hooded archer', 'bow fully drawn with an arrow on the string'],
    ['spear', '창병', 'the spearman in the red tunic', 'lunging and thrusting his spear forward'],
    ['priest', '사제', 'the blonde priestess in white', 'lifting her golden cross staff high, eyes closed in prayer'],
    ['mage', '마법사', 'the white bearded wizard in the purple robe', 'thrusting his staff forward, the cyan orb shining brightly'],
    ['bomber', '폭탄병', 'the bomber with goggles', 'holding the lit round bomb over his head, about to throw it'],
    ['bard', '음유시인', 'the bard with the orange cap', 'strumming his lute with energy, mouth open singing'],
    ['frost', '빙결사', 'the ice mage in the blue hood', 'pointing the ice crystal staff forward, the crystal glowing'],
    ['guard', '철벽 가드', 'the guardian in golden armor', 'slamming his huge lion shield forward'],
    ['sniper', '저격수', 'the marksman in the black hood', 'aiming his crossbow, held level at eye height'],
    ['twin', '쌍둥이 검사', 'the black haired swordsman in the cyan tunic', 'slashing forward with his sword, scarf flying back'],
    ['oracle', '점성술사', 'the astrologer with the star hat', 'raising the golden star staff high, the star glowing'],
    ['dragon', '용기사', 'the crimson dragon knight', 'thrusting the flaming lance forward, cape flying back'],
    ['riftchild', '균열의 아이', 'the lilac haired child in the violet star robe', 'both hands pushed forward, cyan rift energy gathered in the palms'],
  ].map(([id, n, who, pose]) => ({ g: '용사 공격 자세', n, ref: id, p: attack(who, pose, R), cmd: `sprite ${id}_atk --px <원본px/게임px> --cx <몸 중심 x>` })),
  ...[
    ['slime', '균열 슬라임', 'the green slime with the purple crystal', 'jumping up with its mouth wide open'],
    ['goblin', '고블린', 'the goblin', 'leaping and stabbing with the rusty dagger'],
    ['skeleton', '해골 궁수', 'the hooded skeleton archer', 'bow fully drawn with an arrow on the string'],
    ['bat', '공허 박쥐', 'the purple bat', 'diving down with wings swept up and fangs open'],
    ['orc', '오크 전사', 'the orc warrior', 'swinging his axe down from above his head, roaring'],
    ['golem', '균열 골렘', 'the black stone golem', 'both massive fists raised above its head, about to smash down'],
    ['shielder', '방패병', 'the orc guard behind the spiked tower shield', 'bashing forward with the shield, roaring'],
    ['shaman', '치유 주술사', 'the goblin shaman with the bone mask', 'raising the skull staff high, the green skull shining brightly'],
    ['splitter', '분열 슬라임', 'the big cracked magenta slime', 'stretching upward to slam down, the crack opening wide'],
    ['slimelet', '새끼 슬라임', 'the tiny magenta slime', 'jumping and biting, mouth wide open'],
  ].map(([id, n, who, pose]) => ({ g: '몬스터 공격 자세', n, ref: id, p: attack(who, pose, V), cmd: `sprite ${id}_atk --px <원본px/게임px> --cx <몸 중심 x>` })),

  { g: '소환 연출', n: '용기사', ref: 'dragon', p: splash('the crimson dragon knight from the reference image, same face, horned dragon helmet, red scale armor and flaming lance, with a huge fire dragon spirit behind him'), cmd: 'bg splash_dragon' },
  { g: '소환 연출', n: '균열의 아이', ref: 'riftchild', p: splash('the lilac haired child from the reference image, same face and violet star robe, floating, cyan rift energy and crystal shards swirling around, a giant broken rift ring behind'), cmd: 'bg splash_riftchild' },
  { g: '길드 보스', n: '균열의 군주', ref: 'golem', p: boss('a towering rift overlord, a demonic armored titan with huge curved golden horns, cracked black and crimson plate armor, a blazing golden rift crystal in his chest, glowing golden eyes, burning crimson aura along his shoulders, heavy clawed gauntlets'), cmd: 'sprite riftlord --size 128 --colors 40' },
  { g: '길드 보스', n: '균열의 군주 공격', ref: 'riftlord', p: attack('the horned rift overlord in black and crimson armor', 'both giant clawed fists raised above his head, about to smash down, roaring, the chest crystal blazing', V), cmd: 'sprite riftlord_atk --px <원본px/게임px> --cx <몸 중심 x>' },
].map((it, i) => ({ ...it, no: i + 2, ratio: /배경|연출/.test(it.g) ? '9:16' : '1:1' }));

/** 아직 못 받은 번호. 나머지는 게임에 넣었다 (요청서에서 뺀다) */
const LEFT = [37, 38];
const TODO = ITEMS.filter((i) => LEFT.includes(i.no));
const groups = [...new Set(TODO.map((i) => i.g))].map((g) => ({ g, list: TODO.filter((i) => i.g === g) }));
const NOTE = {
  '길드 보스': '지금은 균열 골렘을 붉게 바꾼 임시 그림입니다. **37번을 먼저** 만들고, 마음에 드는 그림을 38번의 참고 이미지로 붙여 주세요.',
  '보스': '지금은 기존 그림을 바꿔 만든 임시 그림이라 가장 먼저 필요합니다.',
  '배경': '참고 이미지를 붙이지 마세요. 지금은 코드로 그린 임시 배경입니다.',
  '용사 공격 자세': '한 장씩 들어오는 대로 그 용사만 먼저 움직임이 좋아집니다. 자주 쓰는 용사부터 주셔도 됩니다.',
  '몬스터 공격 자세': '없어도 지금처럼 몸으로 부딪치는 동작이 나옵니다.',
  '소환 연출': '아직 이 그림을 쓰는 화면이 없습니다. 그림이 오면 소환 화면에 넣습니다. 가장 나중에 주세요.',
};
const RULES = [
  '**한 번에 한 번호씩** 만들고, 그 번호의 **참고 이미지 한 장만** 첨부합니다. 예전 시트(여러 명이 든 그림)는 붙이지 마세요.',
  '한 번에 여러 장이 나오면 **나온 그대로 다 올려 주세요**. 공격 자세는 그중 두 장을 골라 "준비 → 공격" 2단 동작으로 이어 붙입니다. 무기를 덜 뻗은 그림도 쓸모가 있습니다.',
  '구석의 옅은 워터마크나 작은 "AI" 표시는 **그대로 두세요**. 캐릭터와 겹치지만 않으면 제가 잘라냅니다.',
  '다시 뽑을 그림: 두 명 이상 나옴 / 몸이나 무기가 잘림 / 흰 배경이 아님(캐릭터만) / 공격 자세인데 다른 사람처럼 보임 / 배경 한가운데에 물건이나 캐릭터가 있음',
];

const range = (l) => (l.length > 1 ? `${l[0].no}~${l.at(-1).no}` : `${l[0].no}`);
let md = `<!-- tools/art-requests.mjs 가 만든 파일. 고칠 때는 그 파일을 고치고 node tools/art-requests.mjs -->
# 이미지 요청서 (v0.8.0)

회색 상자 안의 글을 통째로 붙여넣고, 나온 그림을 **번호와 함께** 채팅에 올려 주세요. 한꺼번에 안 주셔도 됩니다.
11번부터는 예전 요청서와 번호가 다릅니다. 이 문서를 기준으로 해 주세요.

## 만드는 법

${RULES.map((r) => `- ${r}`).join('\n')}

## 급한 순서

| 번호 | 내용 | 장수 |
|---|---|---|
| 1~36 | 새 몬스터·보스·배경, 용사 14명과 몬스터 10종 공격 자세, 소환 연출 | 완료 |
${groups.map(({ g, list }) => `| ${range(list)} | ${g} | ${list.length} |`).join('\n')}

`;
for (const { g, list } of groups) {
  md += `---\n\n# ${g}\n\n${NOTE[g]}\n\n`;
  for (const i of list)
    md += `## ${i.no}. ${i.n}\n\n- 비율: **${i.ratio}**\n- 참고 이미지: ${i.ref === 'riftlord' ? '37번에서 고른 그림' : i.ref ? `\`art/refs/${i.ref}.jpg\`` : '없음'}\n\n\`\`\`\n${i.p}\n\`\`\`\n\n<sub>적용(Claude용): \`npm run ${i.cmd.replace(/^(\w+) /, `$1 -- <그림> `)}\`</sub>\n\n`;
}
md += `---

## 확인해 주세요

드리미나 요금제에서 만든 그림을 **상업적으로 써도 되는지** 이용약관을 한 번 확인해 주세요. 실제 게임·애니 캐릭터 이름은 프롬프트에 넣지 마세요.
`;
fs.writeFileSync('docs/ART_REQUESTS.md', md);
console.log(`docs/ART_REQUESTS.md: ${TODO.length}개`);

const out = process.argv[2];
if (out) {
  const b = (s) => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const img = (id) => `data:image/jpeg;base64,${fs.readFileSync(`art/refs/${id}.jpg`).toString('base64')}`;
  const refs = [...new Set(TODO.filter((i) => i.ref).map((i) => i.ref))];
  fs.writeFileSync(out, `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>이미지 요청서</title><style>
:root{color-scheme:dark}body{margin:0;background:#17132a;color:#eee9fb;font:16px/1.6 system-ui,sans-serif}main{max-width:720px;margin:auto;padding:20px 16px 60px}
h1{font-size:24px;margin:8px 0}h2{font-size:20px;margin:36px 0 4px;color:#f0cf4a}h3{margin:0;font-size:17px}ul{padding-left:20px}li{margin:6px 0}
.c{background:#231d3d;border:1px solid #453a72;border-radius:10px;padding:14px;margin:12px 0}.m{color:#b9afd8;font-size:14px;margin:2px 0 10px}
img{width:150px;border-radius:8px;display:block;margin:8px 0}pre{white-space:pre-wrap;word-break:break-word;background:#120f22;border-radius:8px;padding:10px;font:13px/1.5 ui-monospace,monospace;user-select:all;-webkit-user-select:all;margin:10px 0 0}
button{width:100%;min-height:48px;border:0;border-radius:8px;background:#f0cf4a;color:#1d1633;font:bold 16px system-ui}</style></head><body><main>
<h1>이미지 요청서</h1><p>프롬프트를 복사해 붙여넣고, 나온 그림을 번호와 함께 채팅에 올려 주세요. 참고 이미지는 길게 눌러 저장합니다.</p><ul>${RULES.map((r) => `<li>${b(r)}</li>`).join('')}</ul>
${groups.map(({ g, list }) => `<h2>${g} (${range(list)}번)</h2><p class="m">${NOTE[g]}</p>${list.map((i) => `<div class="c"><h3>${i.no}. ${i.n}</h3><div class="m">비율 ${i.ratio} · 참고 이미지 ${i.ref ? '아래 한 장 첨부' : '없음'}</div>${i.ref ? `<img data-ref="${i.ref}" alt="${i.n} 참고 이미지">` : ''}<button>프롬프트 복사</button><pre>${i.p}</pre></div>`).join('')}`).join('')}
</main><script>
const R=${JSON.stringify(Object.fromEntries(refs.map((r) => [r, img(r)])))};
document.querySelectorAll('img[data-ref]').forEach(e=>e.src=R[e.dataset.ref]);
document.querySelectorAll('button').forEach(b=>b.onclick=async()=>{const p=b.nextElementSibling;let ok=false;
try{await navigator.clipboard.writeText(p.textContent);ok=true}catch{const r=document.createRange();r.selectNodeContents(p);const s=getSelection();s.removeAllRanges();s.addRange(r);ok=document.execCommand('copy')}
b.textContent=ok?'복사했어요':'아래 글을 길게 눌러 복사하세요';setTimeout(()=>b.textContent='프롬프트 복사',1800)});
</script></body></html>`);
  console.log(`${out}: ${Math.round(fs.statSync(out).size / 1024)}KB`);
}
