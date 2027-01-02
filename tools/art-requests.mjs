#!/usr/bin/env node
/**
 * 이미지 요청서를 만든다. 프롬프트는 이 파일에서만 고친다.
 *   node tools/art-requests.mjs [복사용.html]
 *   → docs/ART_REQUESTS.md, 인자를 주면 참고 이미지까지 담은 복사용 페이지도
 *
 * 프롬프트 원칙 (1번 결과에서 배운 것)
 *  - 한 장에 한 명. "2×2로 네 명" 은 지켜지지 않았다
 *  - 참고 이미지에도 한 명만. 여러 명이 든 시트를 붙이면 안 시킨 캐릭터까지 그린다
 *  - 드리미나는 한 번에 4장을 준다 → 4장이 같은 그림 4번이 되지 않게, 장마다 다른 자세·장소를 번호로 지정한다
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
const NOGRID = 'Each picture is a separate full image, never a collage, never a grid, never several poses in one picture';
/** 한 번에 4장: 장마다 다른 자세 */
const four = (who, facing, poses) =>
  `Create a set of 4 separate pictures of the same single character from the reference image, ${who}, with a different pose in each picture. ${poses.map((p, i) => `Picture ${i + 1}: ${p}.`).join(' ')} ${NOGRID}. ${facing}. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. ${STYLE}. ${FRAME}, no flying projectiles, no motion lines.`;
/** 한 번에 4장: 같은 장소를 입구 → 보스 방 순서로 */
const places = (floor, edges, light, spots) =>
  `Create a set of 4 separate pictures of the same place, going deeper in each picture. ${spots.map((p, i) => `Picture ${i + 1}: ${p}.`).join(' ')} ${NOGRID}. Every picture is an empty battlefield floor for a vertical mobile game, seen from high above, 9:16. ${floor}, bright, soft and slightly desaturated like daylight, even and low contrast, a wide plain path through the whole center and lower half. ${edges} only along the left and right borders. A glowing rift crack in the sky across the very top edge. ${light}. The camera looks almost straight down: floor covers the picture from the bottom edge up to the top 10 percent, no horizon, no vanishing point, nothing standing in the middle. Same camera angle and same path position in all 4 pictures. Detailed pixel art with crisp square pixels, easy on the eyes. Deserted scenery only, no characters, no text.`;
const splash = (who) =>
  `One single character, alone in the picture: ${who}. Vertical 9:16 pixel art splash illustration, dynamic heroic pose, face clearly visible in the upper half, dramatic rim light, golden particles, dark purple rift background, highly detailed crisp pixel art, no text, no frame.`;

/** 한 번에 4장: 서로 다른 스킬 아이콘 */
const icons = (list) =>
  `Create a set of 4 separate pictures, one game skill icon in each picture. ${list.map((p, i) => `Picture ${i + 1}: ${p}.`).join(' ')} ${NOGRID}. Each icon is one big simple bold symbol filling about 80 percent of a square picture, easy to recognize even at a very small size, glowing highlights, thick dark outline. The background of each picture is one plain very dark navy color filling the whole square to all four edges. All 4 icons share the same drawing style. Pixel art with crisp square pixels, flat shading, limited bright color palette. No frame, no border, no characters, no text, no numbers.`;
/** 한 번에 4장: 물건 (흰 배경) */
const things = (intro, list, frame) =>
  `Create a set of 4 separate pictures${intro}. ${list.map((p, i) => `Picture ${i + 1}: ${p}.`).join(' ')} ${NOGRID}. Pixel art game asset with crisp square pixels, thick dark outline, flat shading, limited color palette. ${frame}. Plain pure white background, no ground, no shadow, no characters, no text.`;
const WALL = 'the same straight castle wall section made of large blue-grey stone blocks, with battlements along the top and one closed wooden gate with iron bands exactly in the middle, two small torches beside the gate';
const TOWER = 'the same single round castle tower made of large blue-grey stone blocks, with battlements on top, one warm lit arched window and a small orange flag';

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

  ...[
    ['riftlord', '균열의 군주', 'the horned rift overlord in black and crimson armor', ['both fists slammed down onto the ground in front of him, body bent forward', 'swiping one huge claw across his body', 'flinching backward in pain, head turned away, chest crystal cracked', 'exhausted, down on one knee with his head lowered']],
    ['boneking', '해골왕', 'the undead skeleton king with the golden crown', ['raising the bone greatsword high above his head', 'the bone greatsword swung all the way down in front of him', 'flinching backward in pain, crown tilted', 'collapsing onto his knees, leaning on the sword']],
    ['voideye', '심연의 눈', 'the floating abyss eye with purple tentacles', ['eyelid half closed, tentacles pulled in tight, gathering power', 'eye wide open, glowing brightly, tentacles spread out', 'eye squeezed shut in pain', 'sinking down, tentacles hanging limp, eye dim']],
  ].map(([id, n, who, poses]) => ({ g: '보스 움직임', n, ref: id, p: four(who, V, poses).replace(id === 'voideye' ? ', chibi proportions with a big head and a short body' : '\0', ''), cmd: `sprite ${id}_<atk|atk2|hurt|down|walk1|walk2> --size 128 --px <원본px/게임px> --cx <몸 중심 x>` })),
  ...[
    ['ch1', '균열 입구', 'Pale lavender stone tiles with small cracks and a little moss', 'Broken stone gate pillars', 'Soft violet daylight', ['the outer gate with few ruins', 'an inner courtyard with more broken pillars and ivy', 'a ruined hall with fallen statues', 'the great rift gate, the grandest and most dramatic spot']],
    ['ch2', '해골 회랑', 'Pale grey-green marble tiles', 'Old bones and lit candles', 'Soft pale green light', ['the corridor entrance with a few candles', 'a gallery with stone coffins', 'a bone pile hall with banners', 'the throne room of the skeleton king']],
    ['ch3', '박쥐 동굴', 'Light blue-grey cave rock floor', 'Rocks, stalagmites and glowing cyan mushrooms', 'Soft cyan light', ['the cave mouth with daylight', 'a mushroom grove', 'a crystal cavern beside water', 'a vast nest hall with giant crystals']],
    ['ch4', '오크 전초기지', 'Light sandy packed dirt', 'Wooden spiked palisades, torches and war banners', 'Warm late afternoon light', ['the outer fence', 'a camp with tents and crates', 'a training ground with weapon racks', 'the war chief arena with big banners']],
    ['ch5', '공허의 숲', 'Light teal-green forest ground', 'Twisted trees and glowing teal roots', 'Soft teal light with drifting spores', ['the forest edge', 'a path between giant roots', 'a glade with glowing flowers', 'an ancient hollow tree clearing']],
    ['ch6', '균열의 심장', 'Warm grey volcanic rock with thin crimson veins', 'Large glowing crimson crystals', 'Soft red light', ['the crater rim', 'a crystal field', 'a bridge over glowing lava at the borders', 'the beating heart chamber with one huge crystal at the top edge']],
    ['endless', '무한 균열', 'Light grey-violet stone platform with a faint golden rune circle', 'Stars and golden nebula of deep space', 'Soft golden light', ['a calm starry sky', 'a golden nebula', 'a storm of violet light', 'a huge broken rift ring in the sky at the top edge']],
  ].map(([id, n, floor, edges, light, spots]) => ({ g: '밝은 전장 배경', n, p: places(floor, edges, light, spots), cmd: `bg ${id}` })),
  ...[
    ['slime', '균열 슬라임', 'the green slime with the purple crystal', ['squashed flat before a hop', 'stretched tall in the middle of a hop', 'dented by a hit, eyes shut', 'melted into a flat puddle, dizzy']],
    ['goblin', '고블린', 'the goblin with the rusty dagger', 0],
    ['skeleton', '해골 궁수', 'the hooded skeleton archer', 0],
    ['bat', '공허 박쥐', 'the purple bat', ['wings raised high', 'wings pushed down low', 'hit in the air, eyes shut, wings crumpled', 'falling upside down, dizzy']],
    ['orc', '오크 전사', 'the orc warrior with the axe', 0],
    ['golem', '균열 골렘', 'the black stone golem', 0],
    ['shielder', '방패병', 'the orc guard behind the spiked tower shield', 0],
    ['shaman', '치유 주술사', 'the goblin shaman with the bone mask and skull staff', 0],
    ['splitter', '분열 슬라임', 'the big cracked magenta slime', ['squashed flat before a hop', 'stretched tall in the middle of a hop', 'dented by a hit, eyes shut', 'the crack splitting wide open from top to bottom']],
    ['slimelet', '새끼 슬라임', 'the tiny magenta slime', ['squashed flat before a hop', 'stretched tall in the middle of a hop', 'dented by a hit, eyes shut', 'melted into a flat puddle, dizzy']],
  ].map(([id, n, who, poses]) => ({ g: '몬스터 걷기와 피격', n, ref: id, p: four(who, V, poses || ['walking toward the viewer, left foot forward', 'walking toward the viewer, right foot forward', 'flinching backward from a hit, eyes shut', 'knocked down on its back, dizzy']), cmd: `sprite ${id}_<atk|atk2|hurt|down|walk1|walk2> --px <원본px/게임px> --cx <몸 중심 x>` })),
  ...[
    ['riftlord', '균열의 군주', 'the horned rift overlord in black and crimson armor', ['walking toward the viewer, left foot stepping forward, right arm swinging', 'walking toward the viewer, right foot stepping forward, left arm swinging', 'both fists halfway down in front of his chest in the middle of a downward smash, body leaning forward', 'one arm pulled far back to the side with open claws, about to swipe']],
    ['boneking', '해골왕', 'the undead skeleton king with the golden crown', ['walking toward the viewer, left foot stepping forward, the greatsword resting on his shoulder', 'walking toward the viewer, right foot stepping forward, the greatsword resting on his shoulder', 'swinging the greatsword down in front of him with both hands, the blade halfway down, cape flying up', 'deep lunge at the end of the strike, the blade held low and pointing forward, cape flying behind']],
    ['voideye', '심연의 눈', 'the floating abyss eye, a cyclops with exactly one single giant eye and purple tentacles', ['floating, all tentacles swaying to the left, the eye open', 'floating, all tentacles swaying to the right, the eye open', 'the one single eye fully closed by one big eyelid, one closed eyelid line in the middle, wincing in pain, tentacles curled', 'the one single eye wide open with a tiny narrow pupil, blazing bright orange, body leaning forward as if firing']],
  ].map(([id, n, who, poses]) => ({ g: '보스 추가 동작', n: `${n} 추가`, ref: id, p: four(who, V, poses).replace(id === 'voideye' ? ', chibi proportions with a big head and a short body' : '\0', ''), cmd: `sprite ${id}_<atk1|atk20|hurt|walk1|walk2> --size 128 --px <원본px/게임px> --cx <몸 중심 x>` })),
  ...[
    ['knight', '기사', 'the silver armored knight with the blue shield', 'short sword pulled back behind his shoulder, about to swing', 'short sword swung all the way down, body leaning forward'],
    ['archer', '궁수', 'the green hooded archer', 'pulling an arrow from the quiver, bow lowered', 'bow arm stretched forward right after releasing the arrow, string hand open'],
    ['spear', '창병', 'the spearman in the red tunic', 'spear pulled far back beside his hip, knees bent', 'spear thrust fully forward, body stretched out'],
    ['priest', '사제', 'the blonde priestess in white', 'holding the golden cross staff close to her chest, head bowed', 'staff raised high, the cross glowing brightly, eyes open'],
    ['mage', '마법사', 'the white bearded wizard in the purple robe', 'staff pulled back, the cyan orb starting to glow', 'staff pushed forward, robe and beard blown back'],
    ['bomber', '폭탄병', 'the bomber with goggles', 'lighting the fuse of the round bomb held in one hand', 'empty hand stretched forward right after throwing, no bomb'],
    ['bard', '음유시인', 'the bard with the orange cap and lute', 'strumming hand raised above the lute', 'leaning back, playing the lute with closed eyes'],
    ['frost', '빙결사', 'the ice mage in the blue hood', 'ice crystal staff pulled back, the crystal dim', 'staff swept forward, the crystal shining, robe blown back'],
    ['guard', '철벽 가드', 'the guardian in golden armor with the lion shield', 'crouching behind the huge shield, ready to bash', 'shield pushed fully forward, back leg stretched'],
    ['sniper', '저격수', 'the marksman in the black hood', 'loading the crossbow, looking down at it', 'crossbow kicked upward by the recoil after a shot'],
    ['twin', '쌍둥이 검사', 'the black haired swordsman in the cyan tunic', 'sword held low behind him, about to dash', 'sword swung upward at the end of a slash, scarf flying'],
    ['oracle', '점성술사', 'the astrologer with the star hat', 'golden star staff held close, eyes closed', 'staff pointed at the sky, the star shining brightly'],
    ['dragon', '용기사', 'the crimson dragon knight', 'flaming lance pulled back, crouching', 'flaming lance thrust all the way forward, cape flying'],
    ['riftchild', '균열의 아이', 'the lilac haired child in the violet star robe', 'hands held together, a small cyan light between the palms', 'arms spread wide, hair and robe blown up by rift energy'],
  ].map(([id, n, who, ready, end]) => ({ g: '용사 추가 동작', n: `${n} 추가`, ref: id, p: four(who, R, [ready, end, 'flinching backward from a hit, eyes shut', 'cheering in victory with one arm raised high, smiling']), cmd: `sprite ${id}_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>` })),
  { g: '스킬 아이콘', n: '번개와 불', p: icons(['a bright cyan lightning chain jumping between three glowing orbs', 'one huge violet lightning bolt striking straight down', 'a flaming red meteor falling diagonally with a fire trail', 'a wall of tall orange flames in a row']), cmd: 'icon <chain|bolt|meteor|firewall>' },
  { g: '스킬 아이콘', n: '얼음과 힘', p: icons(['one large pale blue snowflake with sharp crystal arms', 'three tall sharp ice spikes bursting upward from the ground', 'a rolling wooden log with iron spikes, seen from the front at a slight angle', 'a black iron cannon firing a round cannonball with an orange muzzle flash']), cmd: 'icon <frost|spike|log|cannon>' },
  { g: '스킬 아이콘', n: '빛과 도움', p: icons(['one golden spear of light pointing diagonally down with bright rays', 'a wide vertical beam of holy golden light coming down from above onto a round glowing circle', 'a golden church bell with a green glowing cross on it', 'a large blue and gold shield with a bright protective aura around it']), cmd: 'icon <lance|beam|heal|guard>' },
  { g: '성과 판', n: '성벽', ratio: '16:9', p: things(' of the same castle wall, more damaged in each picture', [`${WALL}, brand new and undamaged`, `${WALL}, with several cracks and a few chipped battlements`, `${WALL}, heavily cracked with missing stones and a splintered gate`, `${WALL}, almost collapsed, big holes, broken battlements and a broken gate, small fires`], 'Seen perfectly straight from the front, flat, no perspective. The wall is a long low horizontal strip that reaches from the left edge to the right edge of the picture, about five times wider than tall. Same size and same position in all 4 pictures'), cmd: 'castle wall' },
  { g: '성과 판', n: '성탑', ratio: '9:16', p: things(' of the same castle tower, more damaged in each picture', [`${TOWER}, brand new and undamaged`, `${TOWER}, with several cracks and one chipped battlement`, `${TOWER}, heavily cracked with missing stones and a torn flag`, `${TOWER}, almost collapsed, broken top, a big hole and small fires`], 'Seen straight from the front, tall and narrow, the whole tower visible, nothing cut off, centered. Same size and same position in all 4 pictures'), cmd: 'castle tower' },
  { g: '성과 판', n: '바닥 칸', p: things(', one square floor tile in each picture', ['a smooth plain blue-grey stone floor tile with a thin darker edge, calm and low contrast', 'the same stone tile with a bright golden glowing edge and a faint golden glow over its surface', 'the same stone tile with a bright violet glowing edge and a small violet star in the middle', 'the same stone tile with a soft green glowing edge'], 'Seen exactly from above, perfectly square with slightly rounded corners, filling about 90 percent of the picture. Same size and same stone in all 4 pictures'), cmd: 'castle tile' },
  { g: '스킬 효과', n: '날아가는 것들', p: things(', one different game effect object in each picture', ['one burning meteor rock falling straight down, the rock at the bottom and the fire trail going straight up', 'one thick wooden log with iron bands and short spikes, lying perfectly horizontal, seen from the front', 'a cluster of five sharp pale blue ice spikes growing upward from one point', 'one bush of tall orange flames burning upward'], 'Each object is complete, centered, large, filling about 80 percent of the picture, with solid clear edges, no glow fading into the background'), cmd: 'sprite fx_<meteor|log|spike|fire>' },
].map((it, i) => ({ ...it, no: i + 2, ratio: it.ratio ?? /배경|연출/.test(it.g) ? '9:16' : '1:1' }));

/** 4장 중 한 장만 빠진 번호 → 그 한 장만 부탁한다 (나온 4장 중 고른다) */
const ONE = {
  43: { p: ground('Pale grey-green marble tiles, bright like soft daylight', 'Old stone coffins and lit candles', 'Soft pale green light').replace('calm, dark, even', 'calm, bright, even').replace('dark sky', 'pale sky'), what: '돌 관이 있는 방', cmd: 'bg ch2_2' },
  45: { p: ground('Light sandy packed dirt, bright and soft like daylight', 'A tall fence of wooden spiked palisades and small torches', 'Warm late afternoon light').replace('calm, dark, even', 'calm, bright, even').replace('dark sky', 'pale sky'), what: '바깥 울타리', cmd: 'bg ch4_1' },
  63: { p: attack('the green hooded archer', 'bow arm stretched forward right after releasing the arrow, the bowstring straight, no arrow anywhere, the other hand open beside the cheek', R), what: '화살을 쏜 직후', cmd: 'sprite archer_atk3 --px <원본px/게임px> --cx <몸 중심 x>' },
  66: { p: attack('the white bearded wizard in the purple robe', 'leaning back with his staff pulled back behind his shoulder, the cyan orb starting to glow, about to cast', R), what: '지팡이를 뒤로 당긴 준비', cmd: 'sprite mage_atk0 --px <원본px/게임px> --cx <몸 중심 x>' },
};
for (const i of ITEMS) if (ONE[i.no]) Object.assign(i, { g: '한 장만 더', n: `${i.n.replace(' 추가', '')}: ${ONE[i.no].what}`, p: ONE[i.no].p, cmd: ONE[i.no].cmd });

/** 아직 못 받은 번호. 나머지는 게임에 넣었다 (요청서에서 뺀다) */
/** 이미 받은 번호 */
const DONE = [42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75];
const LEFT = Array.from({ length: 41 }, (_, i) => 42 + i).filter((n) => !DONE.includes(n));
/** 요청서에 보여 줄 순서 (급한 것부터) */
const ORDER = ['스킬 아이콘', '성과 판', '스킬 효과', '보스 추가 동작', '몬스터 걷기와 피격', '한 장만 더', '밝은 전장 배경'];
const TODO = ITEMS.filter((i) => LEFT.includes(i.no)).sort((a, b) => ORDER.indexOf(a.g) - ORDER.indexOf(b.g) || a.no - b.no);
const groups = [...new Set(TODO.map((i) => i.g))].map((g) => ({ g, list: TODO.filter((i) => i.g === g) }));
const NOTE = {
  '스킬 아이콘': '참고 이미지를 붙이지 마세요. 한 번에 **서로 다른 아이콘 4개**가 나옵니다. 스킬이 12개로 늘어 세 번이면 끝납니다. 배경은 흰색이 아니라 **짙은 남색**입니다. 폰에서는 아주 작게 보이니 단순하고 큰 그림일수록 좋습니다.',
  '성과 판': '참고 이미지를 붙이지 마세요. 성벽과 성탑은 **멀쩡함 → 금 감 → 많이 부서짐 → 무너지기 직전** 4장입니다. 체력이 줄 때마다 바꿔 보여 줍니다. 4장의 크기와 위치가 비슷해야 합니다.',
  '스킬 효과': '참고 이미지를 붙이지 마세요. 스킬을 썼을 때 화면에 실제로 떨어지고 구르는 그림입니다. 가장 나중에 주셔도 됩니다.',
  '한 장만 더': '4장 중 한 장만 빠진 번호입니다. 이 프롬프트는 **같은 자세가 4장** 나옵니다. 가장 마음에 드는 한 장만 올려 주세요.',
  '보스 움직임': '내려치기·피격·쓰러짐 그림이 생기면 보스전이 가장 크게 달라집니다. 가장 먼저 부탁드려요.',
  '보스 추가 동작': '39~41번으로 공격·피격·쓰러짐은 생겼지만, 걸을 때 그림 한 장이 미끄러지듯 움직이고 공격이 두 장이라 뚝 끊겨 보입니다. **걷기 두 장과 공격 사이를 잇는 장면**을 부탁드려요. 심연의 눈은 눈을 질끈 감은 그림이 두 눈으로 나와서 다시 부탁드립니다.',
  '용사 추가 동작': '가장 나중에 주셔도 됩니다. 지금은 공격 자세가 한 장뿐이라(기사만 두 장), **준비 → 끝 동작, 맞는 자세, 승리 자세**가 있으면 훨씬 부드러워집니다. 자주 쓰는 용사부터 주세요.',
  '밝은 전장 배경': '참고 이미지를 붙이지 마세요. 4장을 **1~3 / 4~6 / 7~9 / 보스 스테이지**에 나눠 넣어, 같은 챕터 안에서도 풍경이 바뀌게 합니다.',
  '몬스터 걷기와 피격': '지금은 그림 한 장을 흔들어 걷는 것처럼 보이게 합니다. 이제 **슬라임**만 남았습니다. 1스테이지부터 나오는 몬스터라 효과가 큽니다.',
  '보스': '지금은 기존 그림을 바꿔 만든 임시 그림이라 가장 먼저 필요합니다.',
  '배경': '참고 이미지를 붙이지 마세요. 지금은 코드로 그린 임시 배경입니다.',
  '용사 공격 자세': '한 장씩 들어오는 대로 그 용사만 먼저 움직임이 좋아집니다. 자주 쓰는 용사부터 주셔도 됩니다.',
  '몬스터 공격 자세': '없어도 지금처럼 몸으로 부딪치는 동작이 나옵니다.',
  '소환 연출': '아직 이 그림을 쓰는 화면이 없습니다. 그림이 오면 소환 화면에 넣습니다. 가장 나중에 주세요.',
};
const RULES = [
  '**한 번에 한 번호씩** 만듭니다. 이번 번호들은 모두 **참고 이미지 없이** 글만 붙여넣으면 됩니다.',
  '한 번 만들면 4장이 나오는 것에 맞춰, **장마다 다른 그림**을 시키는 프롬프트입니다. 한 명령에 그림 4장이 **따로따로** 나오면 맞게 된 것입니다. **나온 4장을 그대로 다 올려 주세요.** 순서는 상관없습니다.',
  '4장이 비슷하게 나오거나 한 장 안에 네 개가 모여 나와도 버리지 말고 올려 주세요. 쓸 수 있는 것을 고르고, 빠진 것만 다시 부탁드리겠습니다.',
  '구석의 옅은 워터마크나 작은 "AI" 표시는 **그대로 두세요**. 캐릭터와 겹치지만 않으면 제가 잘라냅니다.',
  '다시 뽑을 그림: 그림이 가장자리에서 잘림 / 글자나 사람이 들어감 / 성·바닥 칸·효과의 배경이 흰색이 아님 / 성벽이나 성탑 4장이 서로 다른 건물처럼 보임',
];

const range = (l) => (l.length > 1 && l.at(-1).no - l[0].no === l.length - 1 ? `${l[0].no}~${l.at(-1).no}` : l.map((i) => i.no).join(', '));
let md = `<!-- tools/art-requests.mjs 가 만든 파일. 고칠 때는 그 파일을 고치고 node tools/art-requests.mjs -->
# 이미지 요청서 (v0.9.0)

회색 상자 안의 글을 통째로 붙여넣고, 나온 그림을 **번호와 함께** 채팅에 올려 주세요. 한꺼번에 안 주셔도 됩니다.
${TODO.length ? '1~75번은 끝났고, 아래가 남은 요청의 전부입니다.' : '**1~75번을 모두 받았습니다. 지금은 남은 요청이 없습니다.**'}

## 만드는 법

${RULES.map((r) => `- ${r}`).join('\n')}

## 급한 순서

| 번호 | 내용 | 만드는 횟수 (한 번에 4장) |
|---|---|---|
| 1~41 | 몬스터·보스·배경, 공격 자세, 소환 연출, 길드 보스와 그 움직임 | 완료 |
| ${DONE.join(', ')} | 용사·몬스터·보스 추가 동작, 전장 배경 | 완료 |
${groups.map(({ g, list }) => `| ${range(list)} | ${g} | ${list.length} |`).join('\n')}

`;
for (const { g, list } of groups) {
  md += `---\n\n# ${g}\n\n${NOTE[g]}\n\n`;
  for (const i of list)
    md += `## ${i.no}. ${i.n}\n\n- 비율: **${i.ratio}**\n- 참고 이미지: ${i.ref ? `\`art/refs/${i.ref}.jpg\`` : '없음'}\n\n\`\`\`\n${i.p}\n\`\`\`\n\n<sub>적용(Claude용): \`npm run ${i.cmd.replace(/^(\w+) /, `$1 -- <그림> `)}\`</sub>\n\n`;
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
