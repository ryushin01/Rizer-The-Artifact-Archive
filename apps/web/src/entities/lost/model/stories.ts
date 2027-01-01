// 사라진 유물 연재의 글입니다. 사라진 순서대로 여덟 회이고, 확인된 기록과 전하는 이야기를 문장에서 나눠 적었습니다.
// 글은 모두 새로 썼고, 기댄 옛 문헌은 회마다 sources에 적습니다.

import type { Locale } from "@rizer/domain";

type Text = Record<Locale, string>;

export type LostStory = {
  /** 이야기의 주인공인 유물의 slug. 연재의 주소로도 쓰고, 사진도 그 유물의 것을 빌립니다. */
  slug: string;
  title: Text;
  lead: Text;
  body: Text[];
  /** 기록에 마지막으로 보인 자리들(오래된 것부터) */
  trail: { when: Text; what: Text }[];
  /** 아직 답이 없는 물음 */
  question: Text;
  sources: Text;
};

export const LOST_STORIES: LostStory[] = [
  {
    slug: "ark-of-the-covenant",
    title: {
      ko: "목록에 없는 궤",
      en: "The chest missing from the list",
    },
    lead: {
      ko: "바빌로니아 군대가 성전에서 가져간 물건은 하나하나 적혀 있습니다. 가장 귀한 것만 빼고요.",
      en: "The Babylonians’ haul from the Temple was listed item by item. The most precious thing of all is not on the list.",
    },
    body: [
      {
        ko: "기원전 587년 무렵 네부카드네자르의 군대가 예루살렘을 무너뜨리고 성전을 불태웠습니다. 『열왕기』는 그들이 놋 기둥을 부수고 숟가락과 향로까지 챙겨 갔다고 꼼꼼히 적었습니다. 그런데 지성소에 있어야 할 언약궤는 그 목록에 없습니다.",
        en: "Around 587 BC Nebuchadnezzar’s army broke Jerusalem and burned the Temple. The Book of Kings notes how they smashed the bronze pillars and packed up even the spoons and firepans. The Ark, which should have stood in the inmost room, is not mentioned.",
      },
      {
        ko: "빈자리를 이야기가 채웠습니다. 『마카베오기 하권』은 예언자 예레미야가 궤를 모세가 마지막으로 오른 산의 동굴에 숨기고 입구를 막았다고 전합니다. 랍비들은 그보다 앞서 요시야 왕이 성전 아래에 감췄다고도 했습니다.",
        en: "Stories filled the gap. Second Maccabees says the prophet Jeremiah hid the Ark in a cave on the mountain Moses climbed at the end, and sealed the way in. The rabbis also told of King Josiah hiding it beneath the Temple before the fall.",
      },
      {
        ko: "에티오피아 정교회는 궤가 악숨의 시온 성모 마리아 성당 곁 보물고에 있다고 말합니다. 지키는 수도사 한 사람 말고는 아무도 볼 수 없어서, 그 말이 맞는지 확인한 사람도 없습니다.",
        en: "The Ethiopian Orthodox Church says it rests in a treasury beside the church of Our Lady Mary of Zion in Axum. Only its guardian may see it, so no one has been able to check.",
      },
    ],
    trail: [
      {
        when: {
          ko: "기원전 7세기 말",
          en: "Late 7th century BC",
        },
        what: {
          ko: "요시야 왕이 궤를 성전에 두라고 이른다. 『역대기 하』에 남은 마지막 언급이다.",
          en: "King Josiah orders the Ark placed in the Temple: its last appearance in Second Chronicles.",
        },
      },
      {
        when: {
          ko: "기원전 587년 무렵",
          en: "About 587 BC",
        },
        what: {
          ko: "성전이 무너진다. 빼앗긴 물건의 목록에 궤는 없다.",
          en: "The Temple falls. The Ark is not on the list of plunder.",
        },
      },
      {
        when: {
          ko: "기원전 2세기 말",
          en: "Late 2nd century BC",
        },
        what: {
          ko: "『마카베오기 하권』이 예레미야가 궤를 숨겼다고 적는다.",
          en: "Second Maccabees records that Jeremiah hid it.",
        },
      },
      {
        when: {
          ko: "오늘",
          en: "Today",
        },
        what: {
          ko: "악숨의 보물고에 있다고 전하지만 공개되지 않는다.",
          en: "Said to be in Axum, but never shown.",
        },
      },
    ],
    question: {
      ko: "바빌로니아 군대가 오기 전에 궤는 이미 그 방에 없었던 것일까요?",
      en: "Had the Ark already left that room before the Babylonians arrived?",
    },
    sources: {
      ko: "『열왕기 하』 25장, 『역대기 하』 35장, 『마카베오기 하권』 2장, 『토세프타』",
      en: "2 Kings 25; 2 Chronicles 35; 2 Maccabees 2; the Tosefta",
    },
  },
  {
    slug: "palladium",
    title: {
      ko: "기둥 아래 묻힌 신상",
      en: "The image under the column",
    },
    lead: {
      ko: "트로이의 운을 쥐었다는 나무 신상은 로마로, 다시 콘스탄티노폴리스로 옮겨 다녔다고 합니다.",
      en: "The wooden image that held Troy’s luck is said to have moved on to Rome, and then to Constantinople.",
    },
    body: [
      {
        ko: "오디세우스와 디오메데스는 밤에 성벽을 넘어 아테나의 신상을 훔쳤습니다. 그러자 트로이가 무너졌습니다. 로마 사람들의 이야기는 다릅니다. 그리스 영웅들이 훔친 것은 가짜였고, 진짜는 아이네이아스가 이탈리아로 모셔 왔다는 것입니다.",
        en: "Odysseus and Diomedes climbed the wall by night and stole Athena’s image, and Troy fell. The Romans told it another way: the Greeks had taken a copy, and Aeneas carried the real one to Italy.",
      },
      {
        ko: "로마의 베스타 신전에는 정말로 그렇게 불린 물건이 있었습니다. 여사제들이 지켰고 사람들은 볼 수 없었습니다. 기원전 241년 신전에 불이 나자 대신관 메텔루스가 뛰어들어 꺼내 왔는데, 그때 눈이 멀었다고 플리니우스는 적었습니다.",
        en: "The temple of Vesta in Rome really did hold an object by that name, guarded by the Vestals and kept from view. When the temple burned in 241 BC, the high priest Metellus ran in and brought it out. Pliny says it cost him his sight.",
      },
      {
        ko: "그 뒤의 자취는 소문입니다. 콘스탄티누스가 새 수도로 몰래 옮겨 자기 이름을 딴 기둥 아래 묻었다는 것입니다. 기둥은 지금도 이스탄불에 서 있습니다.",
        en: "After that there is only rumor: Constantine moved it in secret to his new capital and buried it beneath the column that bears his name. The column still stands in Istanbul.",
      },
    ],
    trail: [
      {
        when: {
          ko: "기원전 241년",
          en: "241 BC",
        },
        what: {
          ko: "메텔루스가 불타는 베스타 신전에서 꺼낸다.",
          en: "Metellus rescues it from the burning temple of Vesta.",
        },
      },
      {
        when: {
          ko: "218~222년",
          en: "AD 218–222",
        },
        what: {
          ko: "엘라가발루스 황제가 자기 신의 신전으로 옮긴다.",
          en: "The emperor Elagabalus moves it to the temple of his own god.",
        },
      },
      {
        when: {
          ko: "고대 말기",
          en: "Late antiquity",
        },
        what: {
          ko: "콘스탄티누스의 기둥 아래 묻혔다는 소문이 돈다.",
          en: "Rumor places it under the Column of Constantine.",
        },
      },
    ],
    question: {
      ko: "아무도 볼 수 없던 신상을, 사람들은 무엇으로 진짜라고 믿었을까요?",
      en: "If no one was allowed to see it, what made people sure it was the real one?",
    },
    sources: {
      ko: "아폴로도로스 『비블리오테케』 요약, 오비디우스 『축제력』 6권, 플리니우스 『박물지』 7권",
      en: "Apollodorus, Epitome; Ovid, Fasti 6; Pliny, Natural History 7",
    },
  },
  {
    slug: "temple-menorah",
    title: {
      ko: "세 번 빼앗긴 등잔대",
      en: "The lampstand taken three times",
    },
    lead: {
      ko: "개선문에 모습이 새겨진 덕분에, 사라진 보물 가운데 생김새를 가장 잘 아는 물건입니다.",
      en: "Because it was carved on a triumphal arch, we know this lost treasure’s face better than any other.",
    },
    body: [
      {
        ko: "70년 로마군이 예루살렘 성전을 무너뜨렸습니다. 이듬해 개선 행진에서 병사들은 일곱 가지 등잔대를 어깨에 메고 로마 거리를 걸었습니다. 그 장면이 티투스의 개선문 안쪽에 지금도 남아 있습니다.",
        en: "In AD 70 a Roman army destroyed the Temple in Jerusalem. In the triumph the next year soldiers carried the seven-branched lampstand through Rome on their shoulders. The scene is still there, carved inside the Arch of Titus.",
      },
      {
        ko: "등잔대는 전리품으로 로마에 놓였습니다. 455년 반달족이 로마를 털 때 카르타고로 실어 갔고, 533년 동로마의 장군 벨리사리우스가 카르타고를 무너뜨린 뒤 콘스탄티노폴리스로 가져와 다시 한번 개선 행진에 세웠다고 프로코피오스는 적었습니다.",
        en: "It stayed in Rome as a trophy. The Vandals are said to have shipped it to Carthage when they sacked the city in 455. In 533 the general Belisarius took Carthage, and Procopius writes that the Temple treasures were paraded once more, this time in Constantinople.",
      },
      {
        ko: "프로코피오스에 따르면 누군가 황제에게 귀띔했습니다. 이것을 가진 도시는 로마도 카르타고도 무너졌다고. 겁이 난 유스티니아누스는 보물을 예루살렘의 교회들로 서둘러 보냈습니다. 그 뒤로는 기록이 없습니다.",
        en: "Then, Procopius says, someone warned the emperor: every city that had kept these things, Rome and Carthage alike, had fallen. Justinian hurried them off to the churches of Jerusalem. Nothing is recorded after that.",
      },
    ],
    trail: [
      {
        when: {
          ko: "70~71년",
          en: "AD 70–71",
        },
        what: {
          ko: "성전이 무너지고, 등잔대가 로마의 개선 행진에 나온다.",
          en: "The Temple falls; the lampstand is carried in a Roman triumph.",
        },
      },
      {
        when: {
          ko: "455년",
          en: "455",
        },
        what: {
          ko: "반달족이 로마를 턴다. 카르타고로 옮겨졌다고 본다.",
          en: "The Vandals sack Rome and, it is thought, take it to Carthage.",
        },
      },
      {
        when: {
          ko: "533~534년",
          en: "533–534",
        },
        what: {
          ko: "벨리사리우스가 콘스탄티노폴리스로 가져온다.",
          en: "Belisarius brings the treasures to Constantinople.",
        },
      },
      {
        when: {
          ko: "그 뒤",
          en: "Afterwards",
        },
        what: {
          ko: "예루살렘으로 보냈다는 프로코피오스의 글이 마지막이다.",
          en: "Procopius says they were sent to Jerusalem. That is the last word.",
        },
      },
    ],
    question: {
      ko: "예루살렘으로 정말 돌아갔다면, 614년 페르시아군이 도시를 차지했을 때 무슨 일이 있었을까요?",
      en: "If it did go home, what became of it when a Persian army took Jerusalem in 614?",
    },
    sources: {
      ko: "요세푸스 『유대 전쟁사』 7권, 프로코피오스 『전쟁사』 4권",
      en: "Josephus, The Jewish War 7; Procopius, Wars 4",
    },
  },
  {
    slug: "derafsh-kaviani",
    title: {
      ko: "제국과 함께 찢긴 깃발",
      en: "The banner that fell with an empire",
    },
    lead: {
      ko: "대장장이의 앞치마에서 시작해 제국의 보물이 된 깃발은 한 번의 싸움에서 사라졌습니다.",
      en: "A blacksmith’s apron became the treasure of an empire, and was lost in a single battle.",
    },
    body: [
      {
        ko: "폭군 자하크에게 아들들을 빼앗긴 대장장이 카베는 가죽 앞치마를 창끝에 매달고 사람들을 모았습니다. 새 왕이 된 페레이둔은 그 앞치마를 보석과 비단으로 꾸몄고, 왕이 바뀔 때마다 보석이 늘었다고 『샤나메』는 노래합니다.",
        en: "The smith Kaveh, whose sons the tyrant Zahhak had taken, tied his leather apron to a spear and rallied the people. Fereydun, the new king, dressed the apron in jewels and brocade, and the Shahnameh says each king after him added more.",
      },
      {
        ko: "전설 밖에서도 사산 왕조에는 그 이름의 깃발이 있었습니다. 636년 무렵 카디시야에서 총사령관 로스탐이 죽고 이란군이 무너지자, 깃발도 아랍군의 손에 들어갔습니다.",
        en: "Outside legend, the Sasanian kings did own a banner of that name. Around 636, at al-Qadisiyyah, the commander Rostam was killed, the Iranian army broke, and the banner fell to the Arab forces.",
      },
      {
        ko: "아랍 역사가들은 그것을 손에 넣은 병사가 값어치를 모르고 헐값에 넘겼다고 전합니다. 보석은 떼어 내 전리품으로 나누고 남은 것은 태웠다는 이야기도 있습니다.",
        en: "Arab historians say the soldier who seized it sold it for far less than it was worth. Others add that the jewels were stripped and shared out as spoils and the rest was burned.",
      },
    ],
    trail: [
      {
        when: {
          ko: "전설의 시대",
          en: "The age of legend",
        },
        what: {
          ko: "카베가 앞치마를 들어 올리고, 페레이둔이 왕의 깃발로 삼는다.",
          en: "Kaveh raises his apron; Fereydun makes it the royal banner.",
        },
      },
      {
        when: {
          ko: "사산 왕조",
          en: "The Sasanian age",
        },
        what: {
          ko: "왕이 전쟁에 나갈 때 앞세우는 깃발로 쓴다.",
          en: "It goes before the king’s army in war.",
        },
      },
      {
        when: {
          ko: "636년 무렵",
          en: "About 636",
        },
        what: {
          ko: "카디시야 전투에서 빼앗긴다.",
          en: "Captured at the battle of al-Qadisiyyah.",
        },
      },
    ],
    question: {
      ko: "값을 매기려고 보석을 떼어 낸 순간, 깃발은 이미 사라진 것이 아니었을까요?",
      en: "Once its jewels were pulled off to be priced, was it still the banner at all?",
    },
    sources: {
      ko: "피르다우시 『샤나메』, 앗타바리 『예언자들과 왕들의 역사』",
      en: "Ferdowsi, Shahnameh; al-Tabari, History of the Prophets and Kings",
    },
  },
  {
    slug: "heirloom-seal",
    title: {
      ko: "불길 속의 옥새",
      en: "The seal in the fire",
    },
    lead: {
      ko: "이 도장을 가진 사람이 황제라고 했습니다. 그래서 도장이 사라진 뒤에도 도장은 자꾸 나타났습니다.",
      en: "Whoever held this seal was emperor. That is why it kept turning up even after it was gone.",
    },
    body: [
      {
        ko: "진시황이 옥에 글을 새긴 뒤로 왕조가 바뀔 때마다 옥새도 주인을 바꿨습니다. 왕망이 내놓으라고 하자 한나라의 태후가 화가 나 바닥에 던졌고, 깨진 귀퉁이를 왕망이 금으로 때웠다는 이야기가 유명합니다.",
        en: "From the First Emperor on, the seal changed hands with every dynasty. When the usurper Wang Mang demanded it, the Han dowager empress is said to have hurled it to the floor, and Wang Mang had the broken corner mended in gold.",
      },
      {
        ko: "후당의 마지막 황제 이종가는 937년 초 성이 함락되기 직전에 식구들과 함께 누각에 올라 불을 질렀습니다. 그때부터 옥새의 행방을 알 수 없습니다.",
        en: "Early in 937, with his capital about to fall, Li Congke, the last emperor of Later Tang, climbed a tower with his family and set it alight. From then on the seal’s whereabouts are unknown.",
      },
      {
        ko: "그 뒤로도 송나라와 원나라에서 옥새를 찾았다는 보고가 올라왔습니다. 정통임을 보여 주고 싶은 조정에는 반가운 소식이었습니다. 명나라 군대가 원나라 황실의 도장을 손에 넣었을 때, 전국옥새는 그 안에 없었습니다.",
        en: "Reports of its discovery still reached the Song and Yuan courts, welcome news for rulers who wanted proof of their right to rule. When Ming troops captured seals of the Yuan house, the heirloom seal was not among them.",
      },
    ],
    trail: [
      {
        when: {
          ko: "9년",
          en: "AD 9",
        },
        what: {
          ko: "왕망이 태후에게서 옥새를 빼앗는다.",
          en: "Wang Mang forces the dowager empress to give it up.",
        },
      },
      {
        when: {
          ko: "220년",
          en: "220",
        },
        what: {
          ko: "한나라가 끝나고 위나라로 넘어간다.",
          en: "The Han ends and the seal passes to Wei.",
        },
      },
      {
        when: {
          ko: "937년 초",
          en: "Early 937",
        },
        what: {
          ko: "후당의 마지막 황제가 불 속에서 죽는다. 옥새의 행방이 끊긴다.",
          en: "The last Later Tang emperor dies in the fire. The trail stops.",
        },
      },
      {
        when: {
          ko: "1369~1370년",
          en: "1369–1370",
        },
        what: {
          ko: "명나라가 원나라 황실의 도장을 얻지만 전국옥새는 없다.",
          en: "Ming armies take Yuan seals, but not this one.",
        },
      },
    ],
    question: {
      ko: "나중에 나타난 옥새를 조정이 진짜로 받아들인 까닭은 도장에 있었을까요, 조정에 있었을까요?",
      en: "When a court declared a newly found seal genuine, was the proof in the seal or in the court’s need?",
    },
    sources: {
      ko: "반고 『한서』, 『신오대사』",
      en: "Ban Gu, Book of Han; New History of the Five Dynasties",
    },
  },
  {
    slug: "kusanagi",
    title: {
      ko: "바다에 가라앉은 검",
      en: "The sword that sank",
    },
    lead: {
      ko: "1185년 여덟 살 난 천황과 함께 바다에 빠진 검. 그런데 신사는 진짜가 따로 있다고 말합니다.",
      en: "In 1185 a sword went into the sea with a child emperor. A shrine says the real one was never there.",
    },
    body: [
      {
        ko: "단노우라 바다에서 다이라 가문의 배가 밀리기 시작하자, 안토쿠 천황의 외할머니가 어린 천황을 안고 세 신기 가운데 검과 구슬을 지닌 채 물에 뛰어들었습니다. 『헤이케 이야기』는 물 밑에도 도읍이 있다고 아이를 달랬다고 전합니다.",
        en: "As the Taira fleet gave way in the straits of Dan-no-ura, the grandmother of the child emperor Antoku took him in her arms, with the sacred sword and jewel, and leapt. The Tale of the Heike says she told him there was a capital beneath the waves too.",
      },
      {
        ko: "구슬은 상자째 떠올라 건졌지만 검은 찾지 못했습니다. 잠수부를 들여보내고 신사마다 빌어도 소용이 없었습니다.",
        en: "The jewel floated up in its casket and was saved. The sword was not found, though divers went down and prayers went up.",
      },
      {
        ko: "그러나 그 검은 궁에 두던 본뜬 검이고, 진짜는 오래전부터 나고야의 아쓰타 신궁에 있다는 것이 신궁의 설명입니다. 『일본서기』에도 686년 천황이 병든 까닭이 이 검의 저주라고 하여 아쓰타로 보냈다는 기록이 있습니다. 신궁은 검을 공개하지 않습니다.",
        en: "Atsuta Shrine in Nagoya explains it differently: the sword that sank was the palace replica, and the original had long been at Atsuta. The Nihon Shoki does record that in 686 the sword was blamed for the emperor’s illness and sent there. The shrine does not show it.",
      },
    ],
    trail: [
      {
        when: {
          ko: "686년",
          en: "686",
        },
        what: {
          ko: "검을 아쓰타로 보냈다고 『일본서기』가 적는다.",
          en: "The Nihon Shoki records the sword being sent to Atsuta.",
        },
      },
      {
        when: {
          ko: "1185년",
          en: "1185",
        },
        what: {
          ko: "단노우라에서 궁의 검이 바다에 가라앉는다.",
          en: "The palace sword sinks at Dan-no-ura.",
        },
      },
      {
        when: {
          ko: "2019년",
          en: "2019",
        },
        what: {
          ko: "새 천황의 즉위 의식에 싸개로 감싼 검이 나온다. 안은 보여 주지 않는다.",
          en: "A wrapped sword appears at the new emperor’s accession. The wrapping stays on.",
        },
      },
    ],
    question: {
      ko: "본뜬 검으로 즉위한 천황들에게, 그 검은 가짜였을까요?",
      en: "For the emperors enthroned with a replica, was that sword a fake?",
    },
    sources: {
      ko: "『고사기』, 『일본서기』, 『헤이케 이야기』 11권",
      en: "Kojiki; Nihon Shoki; The Tale of the Heike 11",
    },
  },
  {
    slug: "true-cross",
    title: {
      ko: "싸움터에 들고 나간 십자가",
      en: "The cross carried into battle",
    },
    lead: {
      ko: "예루살렘 왕국은 싸울 때마다 십자가를 앞세웠습니다. 1187년 여름까지는요.",
      en: "The kingdom of Jerusalem carried the cross into every battle, until the summer of 1187.",
    },
    body: [
      {
        ko: "4세기 말의 역사가들은 콘스탄티누스의 어머니 헬레나가 예루살렘에서 십자가를 찾았다고 적었습니다. 조각은 곧 세상 곳곳의 성당으로 퍼졌고, 가장 큰 조각은 예루살렘에 남았습니다.",
        en: "Writers of the late 4th century say that Helena, the mother of Constantine, found the cross in Jerusalem. Splinters soon spread to churches across the world, while the largest piece stayed in the city.",
      },
      {
        ko: "614년 페르시아의 왕 호스로 2세가 그 조각을 가져갔지만 헤라클리우스 황제가 되찾아 왔습니다. 십자군이 세운 예루살렘 왕국은 그것을 금과 보석으로 꾸며 싸움터에 들고 나갔습니다.",
        en: "The Persian king Khosrow II carried it off in 614, and the emperor Heraclius won it back. The crusader kingdom of Jerusalem set it in gold and jewels and took it to war.",
      },
      {
        ko: "1187년 7월 하틴에서 물이 떨어진 왕국군을 살라딘이 에워쌌습니다. 십자가를 들고 있던 아크레의 주교가 쓰러지고 십자가도 빼앗겼습니다. 왕들이 몸값을 내겠다고 했고 1221년에는 돌려준다는 약속까지 있었지만, 끝내 돌아오지 않았습니다.",
        en: "In July 1187, at Hattin, Saladin surrounded the kingdom’s army as its water ran out. The bishop of Acre, who bore the cross, was killed and the cross was taken. Kings offered ransom, and in 1221 its return was even agreed, but it never came back.",
      },
    ],
    trail: [
      {
        when: {
          ko: "326~328년",
          en: "326–328",
        },
        what: {
          ko: "헬레나가 예루살렘을 찾는다. 십자가를 찾았다는 이야기는 그 뒤에 생겼다.",
          en: "Helena visits Jerusalem. The story of the finding comes later.",
        },
      },
      {
        when: {
          ko: "614~630년 무렵",
          en: "614 to about 630",
        },
        what: {
          ko: "페르시아가 가져갔다가 헤라클리우스가 되찾는다.",
          en: "Taken by the Persians, recovered by Heraclius.",
        },
      },
      {
        when: {
          ko: "1187년 7월",
          en: "July 1187",
        },
        what: {
          ko: "하틴 전투에서 살라딘에게 빼앗긴다.",
          en: "Captured by Saladin at Hattin.",
        },
      },
      {
        when: {
          ko: "1221년",
          en: "1221",
        },
        what: {
          ko: "다미에타를 내주는 조건에 반환이 들어갔지만 이루어지지 않는다.",
          en: "Its return is part of the terms for Damietta, but never happens.",
        },
      },
    ],
    question: {
      ko: "세상에 흩어진 조각들은 모두 그 한 그루에서 나왔을까요?",
      en: "Did all the splinters scattered across the world come from one tree?",
    },
    sources: {
      ko: "루피누스 『교회사』, 소크라테스 『교회사』, 『에게리아의 순례기』, 이븐 알아시르 『완전한 역사』",
      en: "Rufinus and Socrates, Church Histories; The Travels of Egeria; Ibn al-Athir, The Complete History",
    },
  },
  {
    slug: "holy-ampulla",
    title: {
      ko: "망치로 깨뜨린 기름병",
      en: "The vial broken with a hammer",
    },
    lead: {
      ko: "왕을 만드는 기름이 담긴 병이라서, 왕을 없앤 사람들은 병부터 깨뜨렸습니다.",
      en: "It held the oil that made kings, so the people who had done away with kings broke it.",
    },
    body: [
      {
        ko: "클로비스가 세례를 받던 날 비둘기가 물고 왔다는 작은 유리병입니다. 1131년부터 프랑스 왕들은 랭스에서 이 기름을 바르고 왕이 되었습니다. 병은 손가락 길이만 했고, 기름은 줄지 않는다고 했습니다.",
        en: "A small glass vial, said to have been brought by a dove on the day Clovis was baptized. From 1131 the kings of France were anointed from it at Reims. It was barely the length of a finger, and its oil was said never to run low.",
      },
      {
        ko: "1793년 10월 국민공회가 보낸 필리프 륄은 랭스의 광장에서 루이 15세 동상의 받침대에 병을 놓고 망치로 내리쳤습니다. 공화국에는 왕을 만드는 기름이 필요하지 않다는 뜻이었습니다.",
        en: "In October 1793 Philippe Rühl, sent by the National Convention, set the vial on the pedestal of a statue of Louis XV in Reims and brought down a hammer. A republic had no use for the oil that made kings.",
      },
      {
        ko: "그런데 몇 사람이 유리 조각과 굳은 기름을 몰래 챙겨 두었습니다. 1825년 샤를 10세의 대관식을 앞두고 대주교가 조각들을 모아 새 그릇에 담았습니다. 그가 이 기름을 바른 마지막 왕이 되었습니다.",
        en: "But a few people had quietly kept shards of glass and scraps of the dried balm. In 1825, days before the coronation of Charles X, the archbishop gathered them into a new reliquary. Charles was the last king to be anointed with it.",
      },
    ],
    trail: [
      {
        when: {
          ko: "1131년",
          en: "1131",
        },
        what: {
          ko: "루이 7세의 대관식에 병이 쓰인다. 확실한 첫 기록이다.",
          en: "Used at the coronation of Louis VII, its first certain record.",
        },
      },
      {
        when: {
          ko: "1775년",
          en: "1775",
        },
        what: {
          ko: "루이 16세가 이 기름을 바르고 왕이 된다.",
          en: "Louis XVI is anointed from it.",
        },
      },
      {
        when: {
          ko: "1793년 10월",
          en: "October 1793",
        },
        what: {
          ko: "랭스의 광장에서 망치에 깨진다.",
          en: "Smashed with a hammer in a square in Reims.",
        },
      },
      {
        when: {
          ko: "1825년 5월",
          en: "May 1825",
        },
        what: {
          ko: "모은 조각과 기름으로 샤를 10세가 대관식을 치른다. 그 그릇은 랭스의 토 궁전에 있다.",
          en: "Charles X is crowned with the gathered remains. The reliquary is now in the Palace of Tau in Reims.",
        },
      },
    ],
    question: {
      ko: "조각을 모아 만든 그릇에 담긴 것은 같은 기름일까요, 같은 이야기일까요?",
      en: "Does the new reliquary hold the same oil, or only the same story?",
    },
    sources: {
      ko: "힝크마르 『레미기우스 전기』, 1793년과 1825년 랭스의 기록",
      en: "Hincmar, Life of St Remigius; records from Reims of 1793 and 1825",
    },
  },
];

export const lostStoryOf = (slug: string) => LOST_STORIES.find((story) => story.slug === slug);
