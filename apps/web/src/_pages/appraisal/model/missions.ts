// 감정 미션의 자료입니다. 사진은 모두 이 아카이브가 이미 쓰는 실제 소장품이고, 연대와 쓰임은 소장처의 목록을 따랐습니다.
// 의뢰인의 말은 지어낸 것입니다. 단서의 영역은 이미지 크기에 대한 백분율이고, 가로세로가 50보다 작아야 합니다(inspect.ts).

import type { Locale, Region } from "@rizer/domain";

type Text = Record<Locale, string>;

export type Clue = {
  region: Region;
  /** 어디를 볼지 알려 주는 귀띔 */
  hint: Text;
  /** 확대해 찾았을 때 드러나는 사실 */
  finding: Text;
};

export type Mission = {
  /** 사진을 빌려 오는 유물의 slug. 미션의 주소로도 씁니다. */
  slug: string;
  /** 의뢰인의 말이 맞는지 */
  genuine: boolean;
  title: Text;
  claim: Text;
  /** 사진의 대체 텍스트. 연대를 미리 알려 주지 않도록 생김새만 적습니다. */
  look: Text;
  clues: Clue[];
  verdict: Text;
};

/** 쉬운 것부터 놓은 순서입니다. */
export const MISSIONS: Mission[] = [
  {
    slug: "gungnir",
    genuine: true,
    title: { ko: "바이킹의 창끝", en: "A Viking spearhead" },
    claim: {
      ko: '"할아버지가 강바닥에서 건졌다는 창끝입니다. 천 년 전 바이킹 시대, 꽤 높은 사람이 쓰던 물건이라고 들었습니다."',
      en: "“My grandfather pulled this spearhead from a riverbed. They say someone of rank carried it a thousand years ago, in the Viking Age.”",
    },
    look: {
      ko: "버들잎처럼 길고 좁은 쇠 창날. 아래쪽에 자루를 끼우는 둥근 소켓이 있다.",
      en: "A long, narrow, leaf-shaped iron spearhead with a round socket for the shaft at the bottom.",
    },
    clues: [
      {
        region: { x: 45, y: 2, w: 10, h: 16 },
        hint: { ko: "창끝이 어떤 모양인지 보세요.", en: "Look at the shape of the tip." },
        finding: {
          ko: "가늘고 길게 모인 날입니다. 9~10세기 북유럽 창에서 흔히 보는 버들잎 모양과 맞습니다.",
          en: "The blade narrows to a long, slim point, matching the willow-leaf spears of 9th- and 10th-century northern Europe.",
        },
      },
      {
        region: { x: 36, y: 56, w: 28, h: 13 },
        hint: { ko: "날 한가운데에 무언가 새겨져 있습니다.", en: "Something is worked into the middle of the blade." },
        finding: {
          ko: "은으로 새긴 소용돌이 무늬입니다. 싸움에만 쓸 창이라면 들이지 않을 공입니다.",
          en: "A scroll pattern inlaid in silver: more care than a plain fighting spear would ever get.",
        },
      },
      {
        region: { x: 40, y: 67, w: 20, h: 9 },
        hint: { ko: "자루를 끼우는 곳을 보세요.", en: "Look where the shaft went in." },
        finding: {
          ko: "소켓에도 은 띠를 둘렀습니다. 은을 이만큼 쓸 수 있던 사람은 지배층이었습니다.",
          en: "The socket is banded with silver too. Only the elite could spend silver like this.",
        },
      },
    ],
    verdict: {
      ko: "의뢰인의 말이 맞습니다. 800~1000년 무렵 유럽에서 만든, 은으로 꾸민 창날입니다. 다만 누가 썼는지는 알 수 없고, 오딘의 창 궁니르 자리에는 모습이 닮아 빌려 온 것입니다.",
      en: "The client is right. It is a silver-decorated spearhead made in Europe around 800–1000. Who carried it is unknown; in our archive it stands in for Odin’s spear Gungnir because of its looks.",
    },
  },
  {
    slug: "holy-grail",
    genuine: false,
    title: { ko: "최후의 만찬의 잔", en: "The cup of the Last Supper" },
    claim: {
      ko: '"시리아에서 온 은잔입니다. 예수께서 최후의 만찬 때 쓰신 바로 그 잔이라고 합니다. 1세기의 물건이지요."',
      en: "“This silver cup came from Syria. They say it is the very cup Jesus used at the Last Supper, from the first century.”",
    },
    look: {
      ko: "포도 덩굴과 인물을 뚫새김한 겉잔이 매끈한 은잔을 감싸고, 짧은 굽이 달린 그릇.",
      en: "A vessel whose openwork shell of vines and figures wraps a plain silver cup on a short foot.",
    },
    clues: [
      {
        region: { x: 45, y: 19, w: 42, h: 9 },
        hint: { ko: "잔의 테두리를 가까이 보세요. 몇 겹인가요?", en: "Look closely at the rim. How many layers are there?" },
        finding: {
          ko: '매끈한 은잔을 화려한 겉잔이 감싸는 두 겹입니다. 이 구조 때문에 "귀한 잔을 감싼 것"이라는 말이 나왔습니다. 여기까지는 의뢰인의 편입니다.',
          en: "A plain silver cup sits inside an ornate shell. That is why people once said the shell protected a precious cup. So far, this favors the client.",
        },
      },
      {
        region: { x: 26, y: 33, w: 44, h: 30 },
        hint: { ko: "덩굴 사이에 앉은 사람들은 누구일까요?", en: "Who is sitting among the vines?" },
        finding: {
          ko: "그리스도와 사도로 풀이되는 인물들입니다. 만찬에서 쓴 잔이라면 그 자리에 있던 사람들을 이미 성인처럼 새겨 놓았을 리가 없습니다. 뒷날의 신자가 만든 그릇입니다.",
          en: "They are read as Christ and the apostles. A cup used at the supper would not already show its guests as holy figures; later believers made this.",
        },
      },
      {
        region: { x: 32, y: 75, w: 37, h: 13 },
        hint: { ko: "아래쪽 받침은 잔의 것일까요?", en: "Is this the foot of a drinking cup?" },
        finding: {
          ko: "짧은 굽 위에 크고 깊은 몸통이 얹혀, 들고 마시기에는 무겁고 둔합니다. 교회에서 기름을 담아 세워 두던 등잔과 모양이 닮아 지금은 등잔으로 봅니다.",
          en: "A large, deep body sits on a short foot, heavy and awkward for drinking. Its shape resembles standing oil lamps used in churches, and it is now thought to be one.",
        },
      },
    ],
    verdict: {
      ko: '의뢰인의 말과 다릅니다. 500~550년 무렵 비잔티움에서 만든 은그릇으로, 등잔이었을 가능성이 높습니다. 1910년 무렵 안티오크 근처에서 나왔다고 하며 한때 성배로 소개되어 "안티오크 성배"라는 이름이 남았습니다.',
      en: "Not what the client says. It is Byzantine silver from about 500–550, probably a lamp. Said to have been found near Antioch around 1910, it was once presented as the Grail, and the name “Antioch Chalice” stuck.",
    },
  },
  {
    slug: "eye-of-horus",
    genuine: true,
    title: { ko: "미라 곁의 눈", en: "The eye beside the mummy" },
    claim: {
      ko: '"이집트 무덤에서 나온 부적이라고 합니다. 삼천 년쯤 되었다는데, 색이 너무 고와서 믿기지가 않습니다."',
      en: "“They say this amulet came from an Egyptian tomb and is about three thousand years old. The color is so fresh I can hardly believe it.”",
    },
    look: {
      ko: "하늘색 판에 커다란 눈과 눈썹을 만들고 아래쪽을 뚫새김한 작은 장신구.",
      en: "A small sky-blue plaque with a large eye and brow, pierced with openwork below.",
    },
    clues: [
      {
        region: { x: 46, y: 32, w: 31, h: 17 },
        hint: { ko: "눈동자는 칠한 것일까요?", en: "Is the pupil painted?" },
        finding: {
          ko: "칠이 아니라 흰 돌과 검은 돌을 박아 넣었습니다. 이집트 장인이 눈을 만들 때 즐겨 쓴 방법입니다.",
          en: "Not paint: white and black stone set into place, the way Egyptian craftsmen liked to make eyes.",
        },
      },
      {
        region: { x: 36, y: 17, w: 43, h: 10 },
        hint: { ko: "눈썹과 그 아래 하늘빛 표면을 보세요.", en: "Look at the brow and the sky-blue surface below it." },
        finding: {
          ko: "돌가루를 구워 유리처럼 만든 파이앙스입니다. 색이 유리질 속에 있어 삼천 년이 지나도 바래지 않습니다.",
          en: "This is faience, ground quartz fired to a glassy skin. The color is inside the glaze, so three thousand years have not faded it.",
        },
      },
      {
        region: { x: 32, y: 48, w: 44, h: 32 },
        hint: { ko: "눈 아래의 무늬는 무엇을 닮았나요?", en: "What does the pattern below the eye resemble?" },
        finding: {
          ko: "매의 뺨 무늬입니다. 매의 모습을 한 호루스의 눈, 우제트라는 표시입니다. 미라의 천 사이에 넣어 죽은 이를 지켰습니다.",
          en: "The cheek markings of a falcon: the sign of the wedjat, the eye of falcon-headed Horus. Such amulets were tucked into mummy wrappings to protect the dead.",
        },
      },
    ],
    verdict: {
      ko: "의뢰인의 말이 맞습니다. 기원전 1080~664년 무렵 이집트 제3중간기에 만든 우제트 부적입니다. 너무 고운 색이 오히려 파이앙스라는 증거였습니다.",
      en: "The client is right. It is a wedjat amulet from Egypt’s Third Intermediate Period, about 1080–664 BCE. The color that looked too good was the proof that it is faience.",
    },
  },
  {
    slug: "yata-no-kagami",
    genuine: false,
    title: { ko: "바다를 건너온 거울", en: "The mirror from across the sea" },
    claim: {
      ko: '"중국 한나라 황제가 내린 거울입니다. 무늬를 보십시오. 틀림없는 한나라 것입니다."',
      en: "“A mirror bestowed by a Han emperor of China. Look at the pattern: unmistakably Han.”",
    },
    look: {
      ko: "푸른 녹이 덮인 둥근 청동 거울의 뒷면. 가운데 꼭지를 네모와 동심원 무늬가 둘러싼다.",
      en: "The back of a round bronze mirror with green patina; a square and concentric rings surround a central knob.",
    },
    clues: [
      {
        region: { x: 32, y: 30, w: 37, h: 44 },
        hint: { ko: "가운데의 네모와 작은 돌기를 보세요.", en: "Look at the central square and the small bosses." },
        finding: {
          ko: "네모난 땅과 둥근 하늘을 나타낸 무늬입니다. 정말로 한나라 거울에서 온 도안이라, 의뢰인이 그렇게 믿을 만합니다.",
          en: "It stands for a square earth beneath a round heaven. The design truly comes from Han mirrors, so the client’s belief is understandable.",
        },
      },
      {
        region: { x: 28, y: 11, w: 44, h: 17 },
        hint: { ko: "바깥 띠의 무늬는 얼마나 또렷한가요?", en: "How clear is the pattern of the outer band?" },
        finding: {
          ko: "톱니와 물결 띠가 군데군데 뭉개져 있습니다. 본을 보고 다시 만든 거울은 원래의 거울보다 무늬가 무르고 간단해지는 일이 많습니다.",
          en: "The teeth and waves are blurred in places. A mirror remade from a model often has softer, simpler patterns than the original.",
        },
      },
      {
        region: { x: 46, y: 44, w: 9, h: 11 },
        hint: { ko: "끈을 꿰던 꼭지를 보세요.", en: "Look at the knob that held the cord." },
        finding: {
          ko: "끈을 꿰어 걸거나 쥐던 꼭지입니다. 옛 일본에서는 이런 거울을 얼굴을 비추는 것보다 제사와 권위의 물건으로 귀하게 여겨 무덤에 함께 묻었습니다.",
          en: "A cord ran through it. In ancient Japan such mirrors were prized less for reflections than as ritual objects and signs of authority, and were buried in tombs.",
        },
      },
    ],
    verdict: {
      ko: '의뢰인의 말과 다릅니다. 4~5세기 일본에서 한나라 거울을 본떠 만든 "신수경"입니다. 가짜로 속이려 한 것이 아니라, 바다 건너의 귀한 무늬를 직접 만들어 낸 물건입니다.',
      en: "Not what the client says. It is a shinjūkyō made in Japan in the 4th–5th century after a Han design. Nobody was faking anything: local casters were making the prized foreign pattern their own.",
    },
  },
  {
    slug: "spear-of-longinus",
    genuine: false,
    title: { ko: "로마 병사의 창", en: "The Roman soldier’s spear" },
    claim: {
      ko: '"십자가 아래에 있던 로마 병사의 창날입니다. 1세기 물건이고, 옆구리를 찌른 창이지요."',
      en: "“The spearhead of the Roman soldier at the foot of the cross. First century: the one that pierced His side.”",
    },
    look: {
      ko: "가운데가 솟은 긴 잎 모양의 금속 창날. 아래쪽 양옆에 길쭉한 구멍이 있고 그 밑으로 둥근 소켓이 이어진다.",
      en: "A long leaf-shaped metal spearhead with a raised midrib, long openings on both sides near the base, and a round socket below.",
    },
    clues: [
      {
        region: { x: 44, y: 3, w: 12, h: 16 },
        hint: { ko: "금속의 빛깔을 보세요. 쇠일까요?", en: "Look at the color of the metal. Is it iron?" },
        finding: {
          ko: "쇠라면 붉은 녹이 슬었을 텐데 이 날은 구리 합금, 곧 청동입니다. 1세기 로마 병사의 창날은 쇠로 만들었습니다.",
          en: "Iron would show red rust, but this is copper alloy: bronze. First-century Roman soldiers carried iron spearheads.",
        },
      },
      {
        region: { x: 36, y: 57, w: 28, h: 20 },
        hint: { ko: "날 아래쪽 양옆에 뚫린 구멍은 왜 있을까요?", en: "Why are there openings on both sides of the blade?" },
        finding: {
          ko: "청동기 시대 창날에서 볼 수 있는 장식이자 무게를 줄이는 장치입니다. 로마 군대의 창에는 없는 모양입니다.",
          en: "They decorate and lighten the blade, as seen on Bronze Age spearheads. Roman army spears did not have them.",
        },
      },
      {
        region: { x: 40, y: 76, w: 20, h: 21 },
        hint: { ko: "자루를 끼우던 소켓 속을 보세요.", en: "Look inside the socket." },
        finding: {
          ko: "소장처는 이 속에 나무 자루의 조각이 남아 있다고 적었습니다. 나무가 남은 유물은 그 나무로 연대를 재 볼 수도 있습니다.",
          en: "The museum records that a piece of the wooden shaft survives inside. When wood remains, it can be used to measure the age of an object.",
        },
      },
    ],
    verdict: {
      ko: "의뢰인의 말과 다릅니다. 기원전 1200~800년 청동기 시대의 창날입니다. 주장보다 새것이 아니라, 오히려 천 년 가까이 더 오래된 물건이었습니다.",
      en: "Not what the client says. It is a Bronze Age spearhead of 1200–800 BCE. Instead of being newer than claimed, it is nearly a thousand years older.",
    },
  },
  {
    slug: "olifant",
    genuine: true,
    title: { ko: "기사의 뿔나팔", en: "The knight’s horn" },
    claim: {
      ko: '"코끼리 상아를 통째로 깎은 뿔나팔입니다. 12세기, 이탈리아 남쪽에서 만들었다고 들었습니다. 이탈리아에 코끼리가 있었나요?"',
      en: "“A horn carved from a whole elephant tusk, made in southern Italy in the 12th century, I am told. But were there elephants in Italy?”",
    },
    look: {
      ko: "가로로 길게 휜 상아 뿔나팔. 표면에 둥근 칸과 짐승 무늬가 촘촘하고 양 끝에 금속 띠가 있다.",
      en: "A long curved ivory horn, densely carved with roundels and animals, with metal bands at both ends.",
    },
    clues: [
      {
        region: { x: 36, y: 43, w: 26, h: 21 },
        hint: { ko: "둥근 칸 속의 짐승을 보세요.", en: "Look at the animals in the roundels." },
        finding: {
          ko: "둥근 칸마다 짐승과 새를 넣는 것은 이슬람 세계의 직물과 상아에서 즐겨 쓴 도안입니다. 12세기 남이탈리아는 그 솜씨와 기독교 세계가 만나던 곳이었습니다.",
          en: "Animals and birds inside roundels were a favorite design on textiles and ivories of the Islamic world. Twelfth-century southern Italy was where that craft met the Christian world.",
        },
      },
      {
        region: { x: 11, y: 38, w: 13, h: 14 },
        hint: { ko: "가는 쪽 끝은 어떻게 쓰였을까요?", en: "How was the narrow end used?" },
        finding: {
          ko: "입을 대고 부는 취구입니다. 장식품처럼 보여도 소리를 내도록 속을 비운 진짜 나팔입니다.",
          en: "It is a mouthpiece. Ornamental as it looks, the tusk is hollowed out and is a working horn.",
        },
      },
      {
        region: { x: 78, y: 37, w: 9, h: 23 },
        hint: { ko: "끝에 두른 금속 띠를 보세요.", en: "Look at the metal band near the end." },
        finding: {
          ko: "끈을 매어 어깨에 걸던 자리입니다. 상아는 지중해의 뱃길로 아프리카에서 들어왔으니, 이탈리아에 코끼리가 없어도 이런 나팔을 만들 수 있었습니다.",
          en: "A strap was tied here to carry it on the shoulder. Ivory came from Africa by Mediterranean trade, so no Italian elephants were needed.",
        },
      },
    ],
    verdict: {
      ko: '의뢰인의 말이 맞습니다. 12세기 남이탈리아에서 만든 상아 뿔나팔 "올리팡"입니다. 롤랑이 불었다는 그 나팔은 아니지만, 노래가 불리던 시대의 진짜 물건입니다.',
      en: "The client is right. It is an oliphant, an ivory horn made in southern Italy in the 12th century. It is not the one Roland blew, but it is a real object from the age when his song was sung.",
    },
  },
  {
    slug: "heirloom-seal",
    genuine: false,
    title: { ko: "황제의 옥새", en: "The emperor’s seal" },
    claim: {
      ko: '"진시황이 만들게 했다는 전국옥새입니다. 사라진 줄 알았던 것을 저희 집안이 몰래 지켜 왔습니다."',
      en: "“The Heirloom Seal, made for the First Emperor of Qin. The world thought it lost; my family kept it in secret.”",
    },
    look: {
      ko: "네모난 몸체 위에 둥근 꼭지가 있고, 꼭지에 구멍이 뚫린 옥 도장.",
      en: "A jade seal with a square body and a rounded knob pierced by a hole.",
    },
    clues: [
      {
        region: { x: 29, y: 28, w: 42, h: 34 },
        hint: { ko: "꼭지에 무엇이 새겨져 있나요?", en: "What is carved on the knob?" },
        finding: {
          ko: "기록은 전국옥새의 꼭지에 서로 얽힌 다섯 마리 용이 있었다고 전합니다. 이 도장의 꼭지는 둥글고 단순합니다.",
          en: "Records say five intertwined dragons formed the knob of the Heirloom Seal. This knob is rounded and simple.",
        },
      },
      {
        region: { x: 28, y: 58, w: 46, h: 22 },
        hint: { ko: "모서리가 온전한지 살펴보세요.", en: "Check whether the corners are whole." },
        finding: {
          ko: "한나라의 태후가 내던져 한 귀퉁이가 깨지자 금으로 때웠다는 이야기가 유명합니다. 이 도장에는 깨진 자리도 금으로 때운 자리도 없습니다.",
          en: "A famous story says a Han empress dowager threw the seal down and its broken corner was mended with gold. Here there is no break and no gold.",
        },
      },
      {
        region: { x: 45, y: 50, w: 10, h: 12 },
        hint: { ko: "꼭지의 구멍은 얼마나 닳았나요?", en: "How worn is the hole in the knob?" },
        finding: {
          ko: "끈을 꿰던 구멍입니다. 이천 년을 쓴 물건이라면 모서리가 닳아 둥글어졌을 텐데 아직 깔끔합니다.",
          en: "A cord ran through it. After two thousand years of use its edges would be rounded, yet they are still neat.",
        },
      },
    ],
    verdict: {
      ko: "의뢰인의 말과 다릅니다. 20세기 초 중국에서 만든 옥 도장입니다. 진짜 전국옥새는 10세기 이후 행방을 모릅니다. 뒤에 나타났다는 옥새는 여럿이었지만 확인된 것은 없습니다.",
      en: "Not what the client says. It is a jade seal made in China in the early 20th century. The real Heirloom Seal has been missing since the 10th century; several claimants appeared later, none confirmed.",
    },
  },
  {
    slug: "excalibur",
    genuine: false,
    title: { ko: "왕의 검", en: "The king’s sword" },
    claim: {
      ko: '"6세기에 브리튼을 지킨 아서왕의 검, 엑스칼리버입니다. 호수 바닥에서 나왔습니다."',
      en: "“Excalibur, the sword of King Arthur, who defended Britain in the sixth century. It came from the bottom of a lake.”",
    },
    look: {
      ko: "끝으로 갈수록 좁아지는 곧은 양날 칼. 긴 십자 코등이와 둥근 자루 끝이 달려 있다.",
      en: "A straight double-edged sword tapering to a point, with a long cross guard and a round pommel.",
    },
    clues: [
      {
        region: { x: 40, y: 60, w: 18, h: 34 },
        hint: { ko: "칼날의 폭이 끝까지 같은가요?", en: "Is the blade the same width all the way down?" },
        finding: {
          ko: "끝으로 갈수록 좁아져 뾰족하게 모입니다. 베기와 함께 갑옷의 틈을 찌르는 일까지 노린, 중세 뒤쪽의 모양입니다. 6세기의 칼은 폭이 거의 고르고 끝이 무딘 베는 칼이었습니다.",
          en: "It narrows to a sharp point, a later medieval shape meant for thrusting into gaps in armor as well as cutting. Sixth-century swords were cutting blades of nearly even width with blunter tips.",
        },
      },
      {
        region: { x: 30, y: 24, w: 40, h: 6 },
        hint: { ko: "코등이의 길이를 보세요.", en: "Look at the length of the guard." },
        finding: {
          ko: "길고 곧은 십자 코등이입니다. 아서왕 시대의 칼은 손을 겨우 덮는 짧은 코등이를 달았습니다.",
          en: "A long, straight cross guard. Swords of Arthur’s day had short guards barely wider than the hand.",
        },
      },
      {
        region: { x: 40, y: 5, w: 20, h: 20 },
        hint: { ko: "자루는 몇 손으로 쥘 만한가요?", en: "How many hands would fit the grip?" },
        finding: {
          ko: '둥근 추로 무게를 맞춘, 한 손으로도 두 손으로도 쥐는 긴 자루입니다. "한 손 반 검"이라 부르는 중세 끝 무렵의 칼입니다.',
          en: "A long grip, balanced by a round pommel, for one hand or two: the “hand-and-a-half sword” of the late Middle Ages.",
        },
      },
    ],
    verdict: {
      ko: "의뢰인의 말과 다릅니다. 15세기 유럽에서 만든 한 손 반 검입니다. 우리가 그림에서 보는 엑스칼리버는 이야기가 글로 적히던 중세의 칼 모습을 하고 있습니다.",
      en: "Not what the client says. It is a European hand-and-a-half sword of the 15th century. The Excalibur we know from pictures looks like the swords of the age that wrote the story down.",
    },
  },
];

export const missionOf = (slug: string) => MISSIONS.find((mission) => mission.slug === slug);
