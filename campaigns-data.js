/**
 * 單機故事模式：歷史戰役（Historical Campaigns - 沉浸史實版）
 * 固定規則：無技能｜AI 難度標準｜速度 0.8x｜後援補給自由選擇
 * 特色：真實歷史年月推演＋動態史實戰報電報＋史實城池與突發會戰事件
 */
(function (global) {
  'use strict';

  const HISTORICAL_CAMPAIGNS = [
    {
      id: 'hist_chinese_civil_war',
      stageNum: 1,
      title: '國共內戰：三大戰役與決戰神州',
      era: '1946 – 1949',
      startYear: 1946, startMonth: 6, monthsPerSec: 0.35,
      mapId: 'china',
      difficulty: 'normal',
      aiIntervalMul: 1.0,
      playerFactionTitle: '南京國軍主力',
      historicalQuote: '「中原逐鹿，鐵道縱橫；誰掌長江與津浦幹線，誰便握有神州命脈。」',
      factionLabels: {
        player: '南京國軍主力',
        coral_red: '東北／華北野戰軍',
        amber_gold: '西南地方軍系',
        warm_orange: '西北馬家邊防軍'
      },
      storyIntro: [
        '1946 年 6 月，中原與松花江畔的砲火宣告全面內戰爆發。國軍主力憑藉南京、上海、武漢與廣州的工業與交通樞紐掌控南方與鐵路大動脈；而東北與華北野戰軍則在哈爾濱、瀋陽與太行山麓迅速集結重兵。',
        '本戰役採【史實純戰術無技能規則・0.8x 沉浸節奏】。你必須在遼瀋、淮海與平津等級的長距離拉鋸戰中穩住鄭州、武漢與徐淮防線，防止北方重兵長驅直入，並逐步收復全國 34 座大都會！'
      ],
      objective: '守住長江防線並擊破東北、華北與西部戰區，完成全中國統一。',
      epilogue: '歷經三年橫跨萬里的戰略大決戰，長江南北的烽火終於止息。神州大地迎來歷史的轉折點，翻開了現代史全新的一頁。',
      enemies: ['coral_red', 'amber_gold', 'warm_orange'],
      cityOverrides: {
        '南京': { owner: 'player', troops: 34, capital: true },
        '上海': { owner: 'player', troops: 28, capital: true },
        '杭州': { owner: 'player', troops: 18 },
        '武漢': { owner: 'player', troops: 24, fortress: true },
        '廣州': { owner: 'player', troops: 22 },
        '鄭州': { owner: 'player', troops: 16 },
        '北京': { owner: 'coral_red', troops: 30, capital: true },
        '天津': { owner: 'coral_red', troops: 18 },
        '瀋陽': { owner: 'coral_red', troops: 28 },
        '哈爾濱': { owner: 'coral_red', troops: 26, fortress: true },
        '石家莊': { owner: 'coral_red', troops: 20 },
        '西安': { owner: 'coral_red', troops: 20, fortress: true },
        '重慶': { owner: 'amber_gold', troops: 26, fortress: true },
        '成都': { owner: 'amber_gold', troops: 24 },
        '昆明': { owner: 'amber_gold', troops: 16 },
        '烏魯木齊': { owner: 'warm_orange', troops: 24 },
        '蘭州': { owner: 'warm_orange', troops: 18 }
      },
      events: [
        {
          id: 'ccw_ev1', trigger: 'time', atSec: 16,
          headline: '【史實戰報】東北拉鋸戰白熱化！',
          detail: '松花江畔爆發激烈爭奪，哈爾濱與瀋陽獲得後方重裝備緊急補充（敵軍 +12 兵力），華北前線壓力驟增！',
          effect: { type: 'reinforceCities', cities: ['哈爾濱', '瀋陽'], owner: 'coral_red', amount: 12 }
        },
        {
          id: 'ccw_ev2', trigger: 'capture', cityName: '濟南',
          headline: '【史實戰報】津浦線北段暢通！',
          detail: '成功奪取山東重鎮濟南，貫通華東與華北鐵路動脈，上海與南京總部士氣大振（+14 增援）！',
          effect: { type: 'reinforceCities', cities: ['南京', '上海', '濟南'], owner: 'player', amount: 14 }
        },
        {
          id: 'ccw_ev3', trigger: 'time', atSec: 48,
          headline: '【史實戰報】三大戰役總攻序幕！',
          detail: '北方野戰軍發起全面南下總攻，同時長江總部啟動戰時緊急徵兵，雙方迎來決死會戰！',
          effect: { type: 'bothSurge', playerAmount: 10, enemyFaction: 'coral_red', enemyAmount: 12 }
        },
        {
          id: 'ccw_ev4', trigger: 'capture', cityName: '北京',
          headline: '【史實戰報】平津震動！',
          detail: '故都北京易手，華北戰局徹底逆轉，北方敵軍防線士氣大幅動搖（敵軍所有城市 -6 兵力）！',
          effect: { type: 'weakenFaction', faction: 'coral_red', amount: 6 }
        }
      ]
    },

    {
      id: 'hist_sengoku_japan',
      stageNum: 2,
      title: '日本戰國：桶狹間與天下布武',
      era: '1560 – 1600',
      startYear: 1560, startMonth: 5, monthsPerSec: 1.5,
      mapId: 'japan',
      difficulty: 'normal',
      aiIntervalMul: 0.98,
      playerFactionTitle: '織田・德川同盟',
      historicalQuote: '「人間五十年，與天相比，不過夢幻泡影！」—— 織田信長',
      factionLabels: {
        player: '織田・德川同盟',
        coral_red: '關東武田・北條軍',
        sakura_pink: '西國毛利水軍',
        amber_gold: '九州島津薩摩軍',
        sapphire_indigo: '奧羽伊達政宗軍'
      },
      storyIntro: [
        '永祿三年（1560 年），織田信長於桶狹間奇襲得勝，與德川家康締結清洲同盟，正式揮師上洛、高舉「天下布武」大旗。',
        '但日本列島仍處於群雄割據：東有甲斐之虎武田與關東北條鐵騎，西有毛利水軍封鎖瀨戶內海，南有島津「釣野伏」精兵，北有獨眼龍伊達虎視眈眈。唯有先奪京都與大阪商都，方能一統四島！'
      ],
      objective: '擊破關東、西國、九州與奧羽四大名，終結百年戰國亂世。',
      epilogue: '關原硝煙散盡，四島大名悉數臣服。長達百餘年的下剋上戰國時代落幕，列島步入和平統治的新紀元。',
      enemies: ['coral_red', 'sakura_pink', 'amber_gold', 'sapphire_indigo'],
      cityOverrides: {
        '名古屋': { owner: 'player', troops: 34, capital: true },
        '京都': { owner: 'player', troops: 24 },
        '靜岡': { owner: 'player', troops: 18 },
        '東京': { owner: 'coral_red', troops: 30, capital: true },
        '橫濱': { owner: 'coral_red', troops: 18 },
        '長野': { owner: 'coral_red', troops: 20, fortress: true },
        '大阪': { owner: 'sakura_pink', troops: 28, capital: true },
        '廣島': { owner: 'sakura_pink', troops: 22 },
        '福岡': { owner: 'amber_gold', troops: 26, capital: true },
        '鹿兒島': { owner: 'amber_gold', troops: 20 },
        '仙台': { owner: 'sapphire_indigo', troops: 26, fortress: true },
        '札幌': { owner: 'sapphire_indigo', troops: 22 }
      },
      events: [
        {
          id: 'jp_ev1', trigger: 'time', atSec: 18,
          headline: '【史實戰報】甲斐赤備騎兵出陣！',
          detail: '長野與關東集結「風林火山」精銳騎兵（關東軍 +11 兵力），東海道防線告急！',
          effect: { type: 'reinforceCities', cities: ['長野', '東京'], owner: 'coral_red', amount: 11 }
        },
        {
          id: 'jp_ev2', trigger: 'capture', cityName: '大阪',
          headline: '【史實戰報】掌握天下廚房・石山大阪！',
          detail: '奪下畿內最大商業港都大阪，鐵砲隊與軍糧源源不斷運往前線（大阪與名古屋 +16 增援）！',
          effect: { type: 'reinforceCities', cities: ['大阪', '名古屋', '京都'], owner: 'player', amount: 16 }
        },
        {
          id: 'jp_ev3', trigger: 'time', atSec: 52,
          headline: '【史實戰報】關原決戰前夜！',
          detail: '東西諸侯傾巢而出，全列島進入總動員決戰時刻！',
          effect: { type: 'bothSurge', playerAmount: 10, enemyFaction: 'sakura_pink', enemyAmount: 10 }
        }
      ]
    },

    {
      id: 'hist_us_civil_war',
      stageNum: 3,
      title: '美國南北戰爭：蟒蛇計畫與蓋茨堡',
      era: '1861 – 1865',
      startYear: 1861, startMonth: 4, monthsPerSec: 0.45,
      mapId: 'usa',
      difficulty: 'normal',
      aiIntervalMul: 0.98,
      playerFactionTitle: '北方聯邦軍 (Union)',
      historicalQuote: '「一棟自我分裂的房子無法屹立不搖。」—— 亞伯拉罕・林肯',
      factionLabels: {
        player: '北方聯邦軍 (Union)',
        coral_red: '南方邦聯軍 (CSA)',
        amber_gold: '西部拓荒邊防團'
      },
      storyIntro: [
        '1861 年 4 月，南卡羅來納桑特堡砲響，美國爆發建國以來最慘烈的南北內戰。南方邦聯定都維吉尼亞里奇蒙，在羅伯特・李將軍率領下節節頑抗。',
        '你統帥北方聯邦軍，坐擁紐約、費城、波士頓與芝加哥強大的工業動員網。請執行「蟒蛇計畫」：南下攻克里奇蒙與亞特蘭大，沿密西西比河腰斬南方邦聯，守護美利堅合眾國的完整！'
      ],
      objective: '擊敗南方邦聯軍並整合西部諸州，恢復全美 48 州聯邦統一。',
      epilogue: '1865 年春，邦聯軍於阿波馬托克斯放下武器。合眾國得以保全、奴隸制走入歷史，美國自此崛起為世界工業巨擘。',
      enemies: ['coral_red', 'amber_gold'],
      cityOverrides: {
        '紐約': { owner: 'player', troops: 36, capital: true },
        '費城': { owner: 'player', troops: 26 },
        '華府·巴爾的摩': { owner: 'player', troops: 32, capital: true },
        '波士頓': { owner: 'player', troops: 22 },
        '芝加哥': { owner: 'player', troops: 28, capital: true },
        '底特律': { owner: 'player', troops: 18 },
        '哥倫布': { owner: 'player', troops: 18 },
        '里奇蒙': { owner: 'coral_red', troops: 36, capital: true, fortress: true },
        '亞特蘭大': { owner: 'coral_red', troops: 32 },
        '達拉斯·休士頓': { owner: 'coral_red', troops: 34, capital: true },
        '紐奧良': { owner: 'coral_red', troops: 24 },
        '邁阿密': { owner: 'coral_red', troops: 22 },
        '查爾斯頓': { owner: 'coral_red', troops: 22 },
        '納許維爾': { owner: 'coral_red', troops: 22 },
        '伯明罕': { owner: 'coral_red', troops: 20 },
        '洛杉磯': { owner: 'amber_gold', troops: 26 },
        '丹佛': { owner: 'amber_gold', troops: 22, fortress: true }
      },
      events: [
        {
          id: 'us_ev1', trigger: 'time', atSec: 20,
          headline: '【史實戰報】林肯頒布《解放黑奴宣言》！',
          detail: '北方工業諸州群情激昂，紐約、華府與芝加哥湧入大批志願軍（+14 兵力），同時南方邦聯在里奇蒙集結精銳反擊！',
          effect: { type: 'bothSurge', playerAmount: 10, enemyFaction: 'coral_red', enemyAmount: 9 }
        },
        {
          id: 'us_ev2', trigger: 'capture', cityName: '亞特蘭大',
          headline: '【史實戰報】謝爾曼向大海進軍！',
          detail: '攻克南方鐵路心臟亞特蘭大！邦聯補給徹底斷裂，全線南方守軍士氣崩潰（邦聯全城 -7 兵力）！',
          effect: { type: 'weakenFaction', faction: 'coral_red', amount: 7 }
        },
        {
          id: 'us_ev3', trigger: 'capture', cityName: '里奇蒙',
          headline: '【史實戰報】邦聯首都里奇蒙陷落！',
          detail: '聯邦星條旗升上里奇蒙議會大廈！全聯邦士氣達到巔峰！',
          effect: { type: 'reinforceCities', cities: ['里奇蒙', '華府·巴爾的摩'], owner: 'player', amount: 18 }
        }
      ]
    },

    {
      id: 'hist_napoleon_france',
      stageNum: 4,
      title: '拿破崙崛起：霧月政變與法蘭西一統',
      era: '1799 – 1804',
      startYear: 1799, startMonth: 11, monthsPerSec: 0.55,
      mapId: 'france',
      difficulty: 'normal',
      aiIntervalMul: 0.96,
      playerFactionTitle: '法蘭西第一執政軍',
      historicalQuote: '「不想當將軍的士兵，不是好士兵！」—— 拿破崙・波拿巴',
      factionLabels: {
        player: '法蘭西第一執政軍',
        coral_red: '西南保皇派聯軍',
        amber_gold: '萊茵反法同盟軍',
        emerald_mint: '土倫・地中海艦隊',
        sapphire_indigo: '北方佛蘭德斯軍'
      },
      storyIntro: [
        '1799 年霧月政變後，拿破崙出任第一執政。此時的法蘭西內憂外患交迫：萊茵河畔反法同盟陳兵史特拉斯堡，西南保皇派佔據波爾多，地中海港都馬賽與北方里爾各懷異志。',
        '發揚拿破崙式「集中兵力、各個擊破」的內線作戰藝術，迅速統一六角法蘭西本土並渡海收復故鄉科西嘉島！'
      ],
      objective: '平定四方割據與反法同盟，統一法蘭西全境 22 座城市。',
      epilogue: '1804 年巴黎聖母院鐘聲響徹歐洲，法蘭西從革命動盪浴火重生，大軍團威震歐陸！',
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo'],
      cityOverrides: {
        '巴黎': { owner: 'player', troops: 36, capital: true },
        '奧爾良': { owner: 'player', troops: 20 },
        '盧昂': { owner: 'player', troops: 18 },
        '波爾多': { owner: 'coral_red', troops: 28 },
        '土魯斯': { owner: 'coral_red', troops: 20 },
        '史特拉斯堡': { owner: 'amber_gold', troops: 30, fortress: true },
        '梅斯': { owner: 'amber_gold', troops: 18 },
        '馬賽': { owner: 'emerald_mint', troops: 28 },
        '尼斯': { owner: 'emerald_mint', troops: 18 },
        '里爾': { owner: 'sapphire_indigo', troops: 26 }
      },
      events: [
        {
          id: 'fr_ev1', trigger: 'time', atSec: 18,
          headline: '【史實戰報】拿破崙近衛軍成軍！',
          detail: '巴黎近衛軍精銳編練完成（巴黎 +15 兵力），但萊茵反法同盟亦於史特拉斯堡增兵！',
          effect: { type: 'reinforceCities', cities: ['巴黎'], owner: 'player', amount: 15 }
        },
        {
          id: 'fr_ev2', trigger: 'capture', cityName: '里昂',
          headline: '【史實戰報】隆河谷地倒向共和！',
          detail: '奪取法國第二大戰略樞紐里昂，貫通南下馬賽通道（里昂 +14 增援）！',
          effect: { type: 'reinforceCities', cities: ['里昂'], owner: 'player', amount: 14 }
        },
        {
          id: 'fr_ev3', trigger: 'time', atSec: 50,
          headline: '【史實戰報】萊茵河大反撲！',
          detail: '反法同盟孤注一擲發起總攻，法蘭西東部面臨嚴峻考驗！',
          effect: { type: 'reinforceCities', cities: ['史特拉斯堡', '梅斯'], owner: 'amber_gold', amount: 12 }
        }
      ]
    },

    {
      id: 'hist_german_unification',
      stageNum: 5,
      title: '鐵血宰相：普魯士與德意志統一',
      era: '1866 – 1871',
      startYear: 1866, startMonth: 6, monthsPerSec: 0.5,
      mapId: 'germany',
      difficulty: 'normal',
      aiIntervalMul: 0.94,
      playerFactionTitle: '普魯士王國軍',
      historicalQuote: '「當代重大問題不是靠演說決定，而是要靠鐵與血！」—— 俾斯麥',
      factionLabels: {
        player: '普魯士王國軍',
        coral_red: '巴伐利亞南德邦聯',
        sapphire_indigo: '漢諾威・漢薩同盟',
        lilac_purple: '萊茵工業諸邦',
        amber_gold: '符騰堡防禦同盟'
      },
      storyIntro: [
        '1866 年普奧戰爭爆發，普魯士憑藉後膛針發槍與嚴密的鐵路動員體系席捲北德。但在柏林之外，漢諾威、萊茵工業區與強大的巴伐利亞王國仍在頑強抵禦普魯士霸權。',
        '以柏林為軸心，迅速整合北德與萊茵工業重鎮，再揮師南下突破紐倫堡要塞，於巴伐利亞完成德意志的鐵血統一！'
      ],
      objective: '統一北德、萊茵與南德全部 20 座城市，宣告德意志帝國成立。',
      epilogue: '1871 年德意志諸邦完成歷史性統一，中歐工業與軍事強權自此改寫歐洲均勢。',
      enemies: ['coral_red', 'sapphire_indigo', 'lilac_purple', 'amber_gold'],
      cityOverrides: {
        '柏林': { owner: 'player', troops: 36, capital: true },
        '羅斯托克': { owner: 'player', troops: 18 },
        '馬德堡': { owner: 'player', troops: 18 },
        '慕尼黑': { owner: 'coral_red', troops: 34, capital: true },
        '紐倫堡': { owner: 'coral_red', troops: 20, fortress: true },
        '漢堡': { owner: 'sapphire_indigo', troops: 28 },
        '漢諾威': { owner: 'sapphire_indigo', troops: 18 },
        '多特蒙德': { owner: 'lilac_purple', troops: 26 },
        '科隆': { owner: 'lilac_purple', troops: 20 },
        '司徒加特': { owner: 'amber_gold', troops: 26 }
      },
      events: [
        {
          id: 'de_ev1', trigger: 'time', atSec: 16,
          headline: '【史實戰報】毛奇總參謀部啟動鐵路動員！',
          detail: '普魯士鐵路網滿載運轉，柏林與馬德堡前線獲得大批後備精銳（+14 兵力）！',
          effect: { type: 'reinforceCities', cities: ['柏林', '馬德堡'], owner: 'player', amount: 14 }
        },
        {
          id: 'de_ev2', trigger: 'capture', cityName: '法蘭克福',
          headline: '【史實戰報】北德意志邦聯正式成立！',
          detail: '攻克帝國金融中心法蘭克福，中部小邦紛紛倒戈歸附（法蘭克福 +15 兵力）！',
          effect: { type: 'reinforceCities', cities: ['法蘭克福'], owner: 'player', amount: 15 }
        }
      ]
    },

    {
      id: 'hist_italian_risorgimento',
      stageNum: 6,
      title: '義大利復興：千人紅衫軍北伐',
      era: '1859 – 1861',
      startYear: 1859, startMonth: 4, monthsPerSec: 0.35,
      mapId: 'italy',
      difficulty: 'normal',
      aiIntervalMul: 0.94,
      playerFactionTitle: '薩丁尼亞・紅衫聯軍',
      historicalQuote: '「在這裡，我們要嘛締造義大利，要嘛戰死沙場！」—— 加里波底',
      factionLabels: {
        player: '薩丁尼亞・紅衫聯軍',
        coral_red: '教宗國羅馬防線',
        amber_gold: '威尼托奧地利駐軍',
        emerald_mint: '兩西西里波旁軍',
        sakura_pink: '西西里島守備軍'
      },
      storyIntro: [
        '1859 年的義大利半島四分五裂：東北威尼斯由奧地利帝國重兵把守，中部羅馬為教宗國核心，南方拿坡里與西西里島則受波旁王朝統治。',
        '你自西北杜林、米蘭與熱那亞啟程，必須同時應對奧軍與教宗國的頑抗，並跨越海峽解放西西里與薩丁尼亞，完成千年來的義大利民族復興！'
      ],
      objective: '解放威尼斯、羅馬與兩西西里全境 22 座城市。',
      epilogue: '當綠白紅三色旗飄揚在羅馬古城與西西里海峽之上，統一的義大利王國正式誕生！',
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sakura_pink'],
      cityOverrides: {
        '杜林': { owner: 'player', troops: 30, fortress: true },
        '米蘭': { owner: 'player', troops: 30, capital: true },
        '熱那亞': { owner: 'player', troops: 18 },
        '羅馬': { owner: 'coral_red', troops: 34, capital: true },
        '佛羅倫斯': { owner: 'coral_red', troops: 18 },
        '威尼斯': { owner: 'amber_gold', troops: 30 },
        '第里雅斯特': { owner: 'amber_gold', troops: 18 },
        '拿坡里': { owner: 'emerald_mint', troops: 28 },
        '巴里': { owner: 'emerald_mint', troops: 20 },
        '巴勒莫': { owner: 'sakura_pink', troops: 26 },
        '卡塔尼亞': { owner: 'sakura_pink', troops: 18 }
      },
      events: [
        {
          id: 'it_ev1', trigger: 'time', atSec: 18,
          headline: '【史實戰報】千人紅衫軍熱血響應！',
          detail: '熱那亞與米蘭湧入大批愛國志願者（+14 兵力），解放半島的浪潮勢不可擋！',
          effect: { type: 'reinforceCities', cities: ['米蘭', '熱那亞'], owner: 'player', amount: 14 }
        },
        {
          id: 'it_ev2', trigger: 'capture', cityName: '羅馬',
          headline: '【史實戰報】永恆之城羅馬光復！',
          detail: '三色旗升上羅馬古城！南方兩西西里防線聞風喪膽（敵軍 -6 兵力）！',
          effect: { type: 'weakenFaction', faction: 'emerald_mint', amount: 6 }
        }
      ]
    },

    {
      id: 'hist_wars_of_roses',
      stageNum: 7,
      title: '英國玫瑰戰爭：博斯沃思原野',
      era: '1455 – 1485',
      startYear: 1455, startMonth: 5, monthsPerSec: 1.2,
      mapId: 'uk',
      difficulty: 'normal',
      aiIntervalMul: 0.92,
      playerFactionTitle: '都鐸・蘭開斯特聯軍',
      historicalQuote: '「一匹馬！一匹馬！用我的王國換一匹馬！」—— 莎士比亞《理查三世》',
      factionLabels: {
        player: '都鐸・蘭開斯特聯軍',
        coral_red: '北方約克白玫瑰軍',
        sapphire_indigo: '蘇格蘭高地王國',
        emerald_mint: '威爾斯長弓軍團',
        amber_gold: '北愛爾蘭渡海艦隊'
      },
      storyIntro: [
        '百年戰爭甫一結束，英格蘭兩大王室支系——紅玫瑰蘭開斯特與白玫瑰約克隨即展開三十年的血腥內戰，蘇格蘭與威爾斯也趁勢擴張。',
        '固守倫敦與泰晤士河谷，北上擊潰約克白玫瑰，防範愛爾蘭海跨海奇襲，並最終揮師愛丁堡統一不列顛群島！'
      ],
      objective: '平定約克、威爾斯、蘇格蘭與北愛爾蘭全部 20 座城市。',
      epilogue: '紅白玫瑰合二為一，都鐸王朝誕生，英倫群島由此開啟邁向日不落海上帝國的傳奇！',
      enemies: ['coral_red', 'sapphire_indigo', 'emerald_mint', 'amber_gold'],
      cityOverrides: {
        '倫敦': { owner: 'player', troops: 34, capital: true },
        '牛津': { owner: 'player', troops: 18 },
        '布萊頓': { owner: 'player', troops: 16 },
        '里茲': { owner: 'coral_red', troops: 30 },
        '曼徹斯特': { owner: 'coral_red', troops: 24 },
        '愛丁堡': { owner: 'sapphire_indigo', troops: 30, capital: true },
        '格拉斯哥': { owner: 'sapphire_indigo', troops: 20 },
        '卡地夫': { owner: 'emerald_mint', troops: 26, fortress: true },
        '貝爾法斯特': { owner: 'amber_gold', troops: 26 }
      },
      events: [
        {
          id: 'uk_ev1', trigger: 'time', atSec: 20,
          headline: '【史實戰報】蘇格蘭高地勇士南下！',
          detail: '愛丁堡集結高地精銳揮師南進（蘇格蘭軍 +12 兵力），北方戰線風雲突變！',
          effect: { type: 'reinforceCities', cities: ['愛丁堡', '格拉斯哥'], owner: 'sapphire_indigo', amount: 12 }
        },
        {
          id: 'uk_ev2', trigger: 'capture', cityName: '伯明罕',
          headline: '【史實戰報】博斯沃思原野大捷！',
          detail: '掌握英格蘭心臟伯明罕，都鐸軍士氣高漲（伯明罕與倫敦 +14 兵力）！',
          effect: { type: 'reinforceCities', cities: ['伯明罕', '倫敦'], owner: 'player', amount: 14 }
        }
      ]
    },

    {
      id: 'hist_turkish_independence',
      stageNum: 8,
      title: '安納托利亞大反攻：共和國黎明',
      era: '1919 – 1923',
      startYear: 1919, startMonth: 5, monthsPerSec: 0.45,
      mapId: 'turkey',
      difficulty: 'normal',
      aiIntervalMul: 0.90,
      playerFactionTitle: '安卡拉國民軍',
      historicalQuote: '「我不是命令你們進攻，我是命令你們赴死！」—— 凱末爾',
      factionLabels: {
        player: '安卡拉國民軍',
        sapphire_indigo: '愛琴海登陸聯軍',
        coral_red: '東部高原防線',
        amber_gold: '南方地中海駐軍',
        emerald_mint: '黑海沿岸軍團'
      },
      storyIntro: [
        '一戰後的 1919 年，奧斯曼帝國瀕臨解體，列強勢力瓜分愛琴海、黑海與地中海沿岸。凱末爾將軍退守安納托利亞高原心臟——安卡拉，在四面受敵的絕境中吹響民族獨立反攻號角！',
        '這是 8 大歷史戰役的最終考驗：憑藉安卡拉與錫瓦斯的堅固要塞，打贏薩卡里亞河防禦戰，逐一收復伊茲密爾與伊斯坦堡！'
      ],
      objective: '自中央高原四面突圍，收復全土耳其 20 座城市完成最終史詩反攻！',
      epilogue: '奇蹟般的大反攻震撼世界，現代土耳其共和國於 1923 年宣告誕生——恭喜你完成全部 8 大歷史戰役！',
      enemies: ['sapphire_indigo', 'coral_red', 'amber_gold', 'emerald_mint'],
      cityOverrides: {
        '安卡拉': { owner: 'player', troops: 38, capital: true, fortress: true },
        '錫瓦斯': { owner: 'player', troops: 24, fortress: true },
        '開塞利': { owner: 'player', troops: 20 },
        '伊茲密爾': { owner: 'sapphire_indigo', troops: 30 },
        '伊斯坦堡': { owner: 'sapphire_indigo', troops: 28, capital: true },
        '迪亞巴克爾': { owner: 'coral_red', troops: 28 },
        '凡城': { owner: 'coral_red', troops: 20, fortress: true },
        '阿達納': { owner: 'amber_gold', troops: 28 },
        '加濟安泰普': { owner: 'amber_gold', troops: 18 },
        '特拉布宗': { owner: 'emerald_mint', troops: 26 }
      },
      events: [
        {
          id: 'tr_ev1', trigger: 'time', atSec: 18,
          headline: '【史實戰報】薩卡里亞河決死動員！',
          detail: '全國婦孺日夜運送砲彈至前線，安卡拉與錫瓦斯守軍士氣沸騰（+16 增援）！',
          effect: { type: 'reinforceCities', cities: ['安卡拉', '錫瓦斯'], owner: 'player', amount: 16 }
        },
        {
          id: 'tr_ev2', trigger: 'capture', cityName: '伊茲密爾',
          headline: '【史實戰報】收復愛琴海明珠・伊茲密爾！',
          detail: '西方防線徹底瓦解，全軍凱歌高奏直指博斯普魯斯海峽！',
          effect: { type: 'reinforceCities', cities: ['伊茲密爾', '安卡拉'], owner: 'player', amount: 16 }
        }
      ]
    }
  ];

  global.STATE_IO_CAMPAIGNS = {
    HISTORICAL_CAMPAIGNS
  };
})(window);
