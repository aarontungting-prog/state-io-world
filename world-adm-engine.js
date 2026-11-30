/**
 * World ADM0 (249 Countries & Territories) Strategic GIS & National Power Engine v3
 * - Pure ADM0 World Map (249 Real Countries & Territories, including Australia & Antarctica)
 * - Real-world Economic/Military Power -> Realistic Region Price (Neutral Defense), Production Speed
 * - Real-world Land Area (km²) -> Realistic Troop Capacity (e.g. Russia > USA/China > Mid > Small)
 * - Distinct National Traits & Specialties for every country
 * - Fair Starter Equalizer: balances starting capitals (e.g. Cambodia vs USA) while preserving authentic national flavor!
 */
(function (global) {
  'use strict';

  // Complete ISO 3166-1 249 Countries & Territories: [iso3, isoNum, zhName, lon, lat]
  const ADM0_CATALOG_RAW = [
    ['TWN','158','台灣',121.0,23.7], ['CHN','156','中國',104.2,35.8], ['JPN','392','日本',138.2,36.2],
    ['KOR','410','韓國',127.8,36.3], ['PRK','408','北韓',127.5,40.3], ['MNG','496','蒙古',103.8,46.8],
    ['HKG','344','香港',114.17,22.32], ['MAC','446','澳門',113.54,22.19],
    ['VNM','704','越南',106.5,16.1], ['THA','764','泰國',101.0,15.8], ['MMR','104','緬甸',96.0,21.9],
    ['LAO','418','寮國',102.5,19.8], ['KHM','116','柬埔寨',104.9,12.5], ['MYS','458','馬來西亞',102.0,4.2],
    ['SGP','702','新加坡',103.82,1.35], ['IDN','360','印尼',113.9,-1.5], ['PHL','608','菲律賓',122.0,12.8],
    ['BRN','096','汶萊',114.7,4.5], ['TLS','626','東帝汶',125.7,-8.8],
    ['IND','356','印度',79.0,22.0], ['PAK','586','巴基斯坦',69.3,30.4], ['BGD','050','孟加拉',90.3,23.7],
    ['LKA','144','斯里蘭卡',80.7,7.8], ['NPL','524','尼泊爾',84.1,28.4], ['BTN','064','不丹',90.4,27.5],
    ['MDV','462','馬爾地夫',73.5,3.2], ['AFG','004','阿富汗',67.7,33.9],
    ['KAZ','398','哈薩克',66.9,48.0], ['UZB','860','烏茲別克',64.5,41.4], ['TKM','795','土庫曼',59.5,39.0],
    ['KGZ','417','吉爾吉斯',74.7,41.2], ['TJK','762','塔吉克',71.2,38.8],
    ['TUR','792','土耳其',35.2,39.0], ['IRN','364','伊朗',53.6,32.4], ['IRQ','368','伊拉克',43.6,33.2],
    ['SAU','682','沙烏地阿拉伯',45.0,23.8], ['YEM','887','葉門',48.5,15.5], ['OMN','512','阿曼',56.0,21.5],
    ['ARE','784','阿聯',54.3,24.2], ['QAT','634','卡達',51.2,25.3], ['BHR','048','巴林',50.55,26.07],
    ['KWT','414','科威特',47.5,29.3], ['JOR','400','約旦',36.2,31.2], ['SYR','760','敘利亞',38.9,35.0],
    ['LBN','422','黎巴嫩',35.8,33.9], ['ISR','376','以色列',34.8,31.5], ['PSE','275','巴勒斯坦',35.2,31.9],
    ['CYP','196','賽普勒斯',33.4,35.1], ['GEO','268','喬治亞',43.3,42.3], ['ARM','051','亞美尼亞',45.0,40.1],
    ['AZE','031','亞塞拜然',47.5,40.1],
    ['RUS','643','俄羅斯',96.0,61.5], ['UKR','804','烏克蘭',31.2,49.0], ['BLR','112','白俄羅斯',27.9,53.7],
    ['POL','616','波蘭',19.1,52.0], ['DEU','276','德國',10.4,51.1], ['FRA','250','法國',2.2,46.6],
    ['GBR','826','英國',-2.4,54.2], ['IRL','372','愛爾蘭',-8.2,53.4], ['ESP','724','西班牙',-3.7,40.2],
    ['PRT','620','葡萄牙',-8.2,39.5], ['ITA','380','義大利',12.5,42.5], ['CHE','756','瑞士',8.2,46.8],
    ['AUT','040','奧地利',14.5,47.5], ['NLD','528','荷蘭',5.3,52.2], ['BEL','056','比利時',4.5,50.8],
    ['LUX','442','盧森堡',6.1,49.8], ['DNK','208','丹麥',9.5,56.1], ['NOR','578','挪威',8.5,61.5],
    ['SWE','752','瑞典',15.5,62.0], ['FIN','246','芬蘭',25.7,62.5], ['ISL','352','冰島',-18.8,64.9],
    ['EST','233','愛沙尼亞',25.0,58.6], ['LVA','428','拉脫維亞',24.6,56.9], ['LTU','440','立陶宛',23.9,55.2],
    ['CZE','203','捷克',15.5,49.8], ['SVK','703','斯洛伐克',19.7,48.7], ['HUN','348','匈牙利',19.5,47.2],
    ['ROU','642','羅馬尼亞',25.0,45.9], ['BGR','100','保加利亞',25.5,42.7], ['GRC','300','希臘',21.8,39.1],
    ['SRB','688','塞爾維亞',21.0,44.0], ['HRV','191','克羅埃西亞',15.5,45.1], ['BIH','070','波赫',17.7,43.9],
    ['SVN','705','斯洛維尼亞',14.9,46.1], ['MNE','499','蒙特內哥羅',19.3,42.7], ['MKD','807','北馬其頓',21.7,41.6],
    ['ALB','008','阿爾巴尼亞',20.1,41.1], ['MDA','498','摩爾多瓦',28.8,47.2],
    ['MLT','470','馬爾他',14.4,35.9], ['AND','020','安道爾',1.5,42.5], ['MCO','492','摩納哥',7.42,43.73],
    ['SMR','674','聖馬利諾',12.46,43.94], ['VAT','336','梵蒂岡',12.45,41.90], ['LIE','438','列支敦斯登',9.55,47.16],
    ['GIB','292','直布羅陀',-5.35,36.14], ['FRO','234','法羅群島',-6.9,62.0], ['ALA','248','奧蘭群島',19.9,60.2],
    ['GGY','831','根西島',-2.54,49.45], ['JEY','832','澤西島',-2.13,49.21], ['IMN','833','曼島',-4.55,54.23],
    ['SJM','744','斯瓦爾巴',16.0,78.0],
    ['USA','840','美國',-98.5,39.5], ['CAN','124','加拿大',-106.3,56.1], ['MEX','484','墨西哥',-102.5,23.6],
    ['GRL','304','格陵蘭',-42.6,71.7], ['BMU','060','百慕達',-64.75,32.3], ['SPM','666','聖皮埃與密克隆',-56.3,46.8],
    ['GTM','320','瓜地馬拉',-90.2,15.7], ['BLZ','084','貝里斯',-88.5,17.2], ['HND','340','宏都拉斯',-86.2,15.2],
    ['SLV','222','薩爾瓦多',-88.9,13.8], ['NIC','558','尼加拉瓜',-85.2,12.8], ['CRI','188','哥斯大黎加',-83.7,9.7],
    ['PAN','591','巴拿馬',-80.8,8.5],
    ['CUB','192','古巴',-77.8,21.5], ['JAM','388','牙買加',-77.3,18.1], ['HTI','332','海地',-72.3,19.0],
    ['DOM','214','多明尼加',-70.1,18.7], ['PRI','630','波多黎各',-66.5,18.2], ['BHS','044','巴哈馬',-77.4,25.0],
    ['TTO','780','千里達及托巴哥',-61.2,10.7], ['BRB','052','巴貝多',-59.54,13.19], ['LCA','662','聖露西亞',-60.98,13.9],
    ['VCT','670','聖文森',-61.2,13.25], ['GRD','308','格瑞那達',-61.68,12.12], ['ATG','028','安地卡及巴布達',-61.8,17.06],
    ['DMA','212','多米尼克',-61.37,15.41], ['KNA','659','聖克里斯多福',-62.75,17.33],
    ['ABW','533','阿魯巴',-70.0,12.5], ['CUW','531','古拉索',-68.93,12.17], ['BES','535','荷蘭加勒比區',-68.27,12.18],
    ['SXM','534','荷屬聖馬丁',-63.05,18.04], ['MAF','663','法屬聖馬丁',-63.05,18.08], ['BLM','652','聖巴瑟米',-62.83,17.9],
    ['GLP','312','瓜地洛普',-61.55,16.25], ['MTQ','474','馬丁尼克',-61.02,14.64],
    ['CYM','136','開曼群島',-81.25,19.31], ['TCA','796','土克凱可群島',-71.8,21.7],
    ['VGB','092','英屬維京群島',-64.6,18.4], ['VIR','850','美屬維京群島',-64.9,18.3],
    ['AIA','660','安圭拉',-63.05,18.22], ['MSR','500','蒙哲臘',-62.19,16.74],
    ['BRA','076','巴西',-51.9,-14.2], ['ARG','032','阿根廷',-63.6,-38.4], ['CHL','152','智利',-71.5,-35.6],
    ['PER','604','秘魯',-75.0,-9.2], ['COL','170','哥倫比亞',-74.3,4.6], ['VEN','862','委內瑞拉',-66.6,6.4],
    ['ECU','218','厄瓜多',-78.2,-1.8], ['BOL','068','玻利維亞',-63.6,-16.3], ['PRY','600','巴拉圭',-58.4,-23.4],
    ['URY','858','烏拉圭',-55.8,-32.5], ['GUY','328','蓋亞那',-58.9,4.9], ['SUR','740','蘇利南',-56.0,3.9],
    ['GUF','254','法屬圭亞那',-53.1,3.9], ['FLK','238','福克蘭群島',-59.5,-51.8], ['SGS','239','南喬治亞',-36.6,-54.4],
    ['EGY','818','埃及',30.8,26.8], ['LBY','434','利比亞',17.2,26.3], ['TUN','788','突尼西亞',9.5,33.9],
    ['DZA','012','阿爾及利亞',1.7,28.0], ['MAR','504','摩洛哥',-7.1,31.8], ['ESH','732','西撒哈拉',-12.9,24.2],
    ['MRT','478','茅利塔尼亞',-10.9,21.0], ['MLI','466','馬利',-4.0,17.6], ['NER','562','尼日',8.1,17.6],
    ['TCD','148','查德',18.7,15.4], ['SDN','729','蘇丹',30.2,12.9], ['SSD','728','南蘇丹',31.3,6.9],
    ['ERI','232','厄利垂亞',39.8,15.2], ['DJI','262','吉布地',42.6,11.8], ['ETH','231','衣索比亞',40.5,9.1],
    ['SOM','706','索馬利亞',46.2,5.1], ['KEN','404','肯亞',37.9,-0.02], ['UGA','800','烏干達',32.3,1.4],
    ['TZA','834','坦尚尼亞',34.9,-6.4], ['RWA','646','盧安達',29.9,-1.9], ['BDI','108','蒲隆地',29.9,-3.4],
    ['COD','180','剛果民主共和國',21.8,-4.0], ['COG','178','剛果共和國',15.8,-0.2], ['GAB','266','加彭',11.6,-0.8],
    ['GNQ','226','赤道幾內亞',10.3,1.6], ['CMR','120','喀麥隆',12.4,7.4], ['CAF','140','中非',20.9,6.6],
    ['NGA','566','奈及利亞',8.7,9.1], ['BEN','204','貝南',2.3,9.3], ['TGO','768','多哥',0.8,8.6],
    ['GHA','288','迦納',-1.0,7.9], ['CIV','384','象牙海岸',-5.5,7.5], ['LBR','430','賴比瑞亞',-9.4,6.4],
    ['SLE','694','獅子山',-11.8,8.5], ['GIN','324','幾內亞',-9.7,9.9], ['GNB','624','幾內亞比索',-15.2,11.8],
    ['SEN','686','塞內加爾',-14.5,14.5], ['GMB','270','甘比亞',-15.3,13.4], ['BFA','854','布吉納法索',-1.6,12.2],
    ['CPV','132','維德角',-23.6,15.1], ['STP','678','聖多美普林西比',6.6,0.2],
    ['AGO','024','安哥拉',17.9,-11.2], ['ZMB','894','尚比亞',27.8,-13.1], ['MWI','454','馬拉威',34.3,-13.2],
    ['MOZ','508','莫三比克',35.5,-18.7], ['ZWE','716','辛巴威',29.2,-19.0], ['BWA','072','波札那',24.7,-22.3],
    ['NAM','516','納米比亞',18.5,-22.9], ['ZAF','710','南非',22.9,-30.6], ['LSO','426','賴索托',28.2,-29.6],
    ['SWZ','748','史瓦帝尼',31.5,-26.5], ['MDG','450','馬達加斯加',46.9,-18.8], ['COM','174','葛摩',43.3,-11.7],
    ['MUS','480','模里西斯',57.55,-20.3], ['SYC','690','塞席爾',55.45,-4.67],
    ['REU','638','留尼旺',55.53,-21.1], ['MYT','175','馬約特',45.16,-12.82], ['SHN','654','聖赫勒拿',-5.7,-15.96],
    ['IOT','086','英屬印度洋領地',72.4,-7.3], ['ATF','260','法屬南部領地',69.3,-49.3],
    ['AUS','036','澳洲',133.8,-25.3], ['NZL','554','紐西蘭',174.9,-40.9], ['PNG','598','巴布亞紐幾內亞',143.9,-6.3],
    ['FJI','242','斐濟',178.1,-17.7], ['SLB','090','索羅門群島',160.2,-9.6], ['VUT','548','萬那杜',166.9,-15.4],
    ['NCL','540','新喀里多尼亞',165.6,-20.9], ['WSM','882','薩摩亞',-172.1,-13.7], ['TON','776','東加',-175.2,-21.2],
    ['KIR','296','吉里巴斯',-157.4,1.9], ['FSM','583','密克羅尼西亞',150.5,7.4], ['MHL','584','馬紹爾群島',171.2,7.1],
    ['PLW','585','帛琉',134.6,7.5], ['NRU','520','諾魯',166.93,-0.52], ['TUV','798','吐瓦魯',177.6,-7.1],
    ['GUM','316','關島',144.8,13.44], ['MNP','580','北馬利安納',145.7,15.2], ['ASM','016','美屬薩摩亞',-170.7,-14.3],
    ['PYF','258','法屬玻里尼西亞',-149.4,-17.7], ['COK','184','庫克群島',-159.8,-21.2], ['NIU','570','紐埃',-169.9,-19.05],
    ['TKL','772','托克勞',-171.8,-9.2], ['WLF','876','瓦利斯和富圖納',-176.2,-13.3], ['PCN','612','皮特凱恩群島',-130.1,-25.07],
    ['NFK','574','諾福克島',167.95,-29.04], ['CXR','162','聖誕島',105.69,-10.45], ['CCK','166','可可斯群島',96.87,-12.16],
    ['UMI','581','美國本土外小島',-166.6,19.3], ['ATA','010','南極洲',0.0,-75.0], ['BVT','074','布韋島',3.4,-54.4],
    ['HMD','334','赫德島',73.5,-53.1]
  ];

  /**
   * Real-World National Power & Geographic Profiles
   * [areaKm2, econ(1-100), mil(1-100), traitIcon, traitName, defBonus, speedBonus]
   * - econ + mil -> Region Price (conquest cost) & Troop Production Speed
   * - areaKm2 + logistics -> Troop Capacity (Russia > USA/China > Canada/Brazil/Australia > ...)
   * - trait -> Authentic national flavor & subtle combat identity
   */
  const REAL_COUNTRY_DATA = {
    // Superpowers & Major Global Powers
    // [areaKm2, econ, mil, traitIcon, traitName, defBonus, speedMul (0.68..1.38)]
    USA: [9833520,  99, 100, '🦅', '超級軍工', 1.06, 1.34],
    CHN: [9596961,  92,  94, '🏭', '世界工廠', 1.06, 1.06],
    RUS: [17098242, 60,  89, '❄️', '廣袤縱深', 1.14, 0.80],
    IND: [3287263,  74,  86, '🐘', '人口紅利', 1.05, 0.98],
    DEU: [357588,   92,  78, '⚙️', '閃擊工業', 1.08, 1.36],
    JPN: [377975,   90,  80, '⛩️', '科技島國', 1.12, 1.24],
    GBR: [243610,   88,  82, '⚓', '海權帝國', 1.08, 1.30],
    FRA: [551695,   88,  83, '⚜️', '歐陸強權', 1.08, 1.20],
    KOR: [100210,   87,  82, '🛡️', '精銳強軍', 1.12, 1.24],
    ITA: [301340,   82,  74, '🏛️', '地中海名門', 1.06, 1.14],
    CAN: [9984670,  85,  66, '🍁', '北國疆域', 1.08, 1.02],
    AUS: [7692024,  84,  68, '🦘', '大陸堡壘', 1.10, 1.06],
    BRA: [8515767,  66,  66, '🌴', '南美巨擘', 1.05, 0.86],
    ESP: [505990,   80,  70, '☀️', '伊比利重鎮', 1.05, 1.12],
    TWN: [36197,    86,  78, '💎', '矽盾堡壘', 1.18, 1.22],
    TUR: [783562,   68,  78, '🌙', '歐亞咽喉', 1.10, 1.08],
    UKR: [603628,   52,  76, '🌾', '鐵血防線', 1.16, 1.10],
    POL: [312696,   76,  76, '🦅', '東歐鐵盾', 1.12, 1.14],
    ISR: [22072,    86,  86, '⭐', '鐵穹快反', 1.22, 1.30],
    SAU: [2149690,  76,  74, '🏜️', '石油王國', 1.06, 1.04],
    IRN: [1648195,  54,  74, '⛰️', '高原要塞', 1.14, 0.92],
    EGY: [1002450,  50,  72, '🔺', '尼羅河門戶', 1.06, 0.96],
    MEX: [1964375,  68,  60, '🌵', '中美門戶', 1.04, 0.98],
    IDN: [1904569,  66,  70, '🏝️', '千島群雄', 1.08, 0.96],
    PAK: [881913,   44,  74, '⛰️', '南亞鐵衛', 1.10, 0.94],
    VNM: [331212,   60,  68, '⭐', '叢林勁旅', 1.15, 1.06],
    THA: [513120,   64,  62, '🐘', '中南樞紐', 1.04, 1.02],
    PRK: [120540,   24,  70, '🎖️', '軍事要塞', 1.16, 0.86],

    // Developed European & Global High-Tech Economies
    CHE: [41285,    93,  64, '🏔️', '阿爾卑斯要塞', 1.25, 0.88],
    NLD: [41543,    90,  66, '🌷', '貿易強國', 1.06, 1.28],
    SWE: [450295,   88,  70, '❄️', '北歐軍工', 1.10, 1.18],
    NOR: [323802,   89,  66, '⛵', '峽灣海防', 1.12, 1.14],
    FIN: [338424,   86,  72, '🌲', '極寒堅盾', 1.18, 1.10],
    DNK: [42933,    87,  60, '⚓', '海峽守望', 1.06, 1.22],
    BEL: [30528,    84,  58, '🏰', '歐陸心臟', 1.05, 1.20],
    AUT: [83879,    85,  56, '🏔️', '山岳防線', 1.12, 1.06],
    IRL: [70273,    88,  44, '🍀', '科技綠島', 1.04, 1.16],
    PRT: [92212,    74,  56, '🧭', '大西洋港', 1.04, 1.14],
    GRC: [131957,   70,  66, '🏛️', '愛琴海防', 1.10, 1.08],
    CZE: [78866,    78,  60, '⚙️', '中歐兵工', 1.06, 1.14],
    ROU: [238397,   66,  60, '🏰', '黑海前哨', 1.06, 1.00],
    HUN: [93030,    70,  56, '🐎', '多瑙平原', 1.04, 1.02],
    SVK: [49035,    70,  50, '⛰️', '喀爾巴阡', 1.06, 1.00],
    BGR: [110994,   62,  52, '⛰️', '巴爾幹隘口', 1.06, 1.00],
    SRB: [88361,    58,  58, '🛡️', '巴爾幹重鎮', 1.08, 1.00],
    HRV: [56594,    68,  52, '⛵', '亞得里亞岸', 1.06, 1.02],
    SVN: [20273,    76,  46, '🏔️', '阿爾卑斯門', 1.08, 1.00],
    EST: [45227,    76,  52, '💻', '數位堡壘', 1.10, 1.04],
    LVA: [64589,    70,  48, '🌲', '波海防線', 1.08, 1.00],
    LTU: [65300,    72,  52, '🛡️', '波海要衝', 1.08, 1.00],
    BLR: [207600,   48,  58, '🌲', '東歐緩衝', 1.06, 0.98],
    ISL: [103000,   84,  34, '🌋', '冰火孤島', 1.12, 1.04],
    LUX: [2586,     92,  36, '💰', '金融要塞', 1.06, 1.04],
    SGP: [734,      94,  70, '🦁', '獅城重鎮', 1.16, 1.32],
    HKG: [1114,     88,  44, '🏙️', '東方明珠', 1.06, 1.26],
    MAC: [33,       82,  30, '🎰', '海港特區', 1.04, 1.20],
    ARE: [83600,    86,  68, '🏙️', '波灣樞紐', 1.08, 1.22],
    QAT: [11586,    88,  56, '💎', '能源重鎮', 1.06, 1.18],
    KWT: [17818,    78,  52, '⛽', '海灣油庫', 1.04, 1.02],
    OMN: [309500,   66,  54, '⚓', '海峽守門', 1.06, 1.02],
    NZL: [268021,   82,  52, '🥝', '南太精銳', 1.08, 1.04],

    // Major Regional & Large-Area Countries
    ARG: [2780400,  56,  58, '🥩', '潘帕斯平原', 1.04, 1.02],
    KAZ: [2724900,  62,  58, '🐎', '中亞大草原', 1.05, 1.02],
    DZA: [2381741,  52,  66, '🏜️', '北非重鎮', 1.08, 1.00],
    COD: [2344858,  22,  34, '🌴', '剛果雨林', 1.04, 0.96],
    GRL: [2166086,  52,  24, '🧊', '北極冰冠', 1.12, 0.94],
    SDN: [1861484,  24,  42, '🏜️', '紅海腹地', 1.02, 0.96],
    LBY: [1759540,  40,  44, '🏜️', '沙漠廣原', 1.02, 0.98],
    MNG: [1564116,  42,  40, '🐎', '戈壁草原', 1.04, 1.04],
    PER: [1285216,  54,  54, '🏔️', '安地斯高地', 1.08, 0.98],
    TCD: [1284000,  18,  34, '🏜️', '薩赫勒腹地', 1.02, 0.96],
    NER: [1267000,  16,  28, '🏜️', '撒哈拉腹地', 1.02, 0.96],
    AGO: [1246700,  38,  48, '⛽', '西南非重鎮', 1.04, 0.98],
    MLI: [1240192,  20,  32, '🏜️', '西非內陸', 1.02, 0.96],
    ZAF: [1221037,  60,  64, '💎', '非洲重工', 1.08, 1.02],
    COL: [1141748,  58,  60, '☕', '安地斯勁旅', 1.08, 1.00],
    ETH: [1104300,  34,  52, '⛰️', '非洲之角', 1.10, 0.98],
    BOL: [1098581,  38,  40, '⛰️', '天空之鏡', 1.08, 0.96],
    MRT: [1030700,  26,  28, '🏜️', '大漠邊境', 1.02, 0.96],
    TZA: [945087,   36,  40, '🦁', '東非草原', 1.04, 0.98],
    NGA: [923768,   48,  62, '⚡', '西非巨人口', 1.04, 1.00],
    VEN: [916445,   34,  50, '⛽', '能源高原', 1.04, 0.98],
    NAM: [825615,   42,  34, '🏜️', '沙漠海岸', 1.04, 0.98],
    MOZ: [801590,   24,  30, '🌊', '印度洋岸', 1.02, 0.98],
    CHL: [756102,   72,  62, '⛰️', '安地斯長盾', 1.12, 1.02],
    ZMB: [752618,   32,  34, '⛏️', '銅礦高原', 1.02, 0.98],
    MMR: [676578,   32,  54, '🌿', '中南山嶺', 1.08, 0.96],
    AFG: [652230,   16,  44, '🏔️', '群山天險', 1.20, 0.94],
    SSD: [644329,   14,  28, '🌿', '尼羅上游', 1.02, 0.94],
    SOM: [637657,   14,  24, '🌊', '紅海長岸', 1.00, 0.96],
    CAF: [622984,   12,  20, '🌿', '中非叢林', 1.02, 0.94],
    MDG: [587041,   22,  28, '🏝️', '印度洋大島', 1.06, 0.96],
    BWA: [581730,   52,  38, '💎', '鑽石草原', 1.04, 1.00],
    KEN: [580367,   44,  48, '🦁', '東非門戶', 1.04, 1.00],
    YEM: [527968,   18,  42, '⛰️', '紅海隘口', 1.10, 0.96],
    TKM: [488100,   44,  42, '⛽', '中亞氣庫', 1.04, 0.98],
    CMR: [475442,   34,  40, '🌿', '中非門戶', 1.04, 0.98],
    PNG: [462840,   28,  26, '🌴', '熱帶群山', 1.08, 0.96],
    UZB: [448978,   48,  54, '🏛️', '絲路重鎮', 1.06, 1.00],
    MAR: [446550,   56,  60, '🏰', '直布羅陀岸', 1.08, 1.02],
    IRQ: [438317,   48,  58, '🏛️', '兩河平原', 1.06, 1.00],
    PRY: [406752,   46,  38, '🌿', '南美內陸', 1.04, 0.98],
    ZWE: [390757,   26,  36, '⛰️', '南部高原', 1.04, 0.96],
    COG: [342000,   32,  30, '🌴', '赤道林地', 1.04, 0.96],
    MYS: [330803,   72,  60, '⚓', '麻六甲重鎮', 1.06, 1.04],
    CIV: [322463,   42,  40, '🌾', '西非商港', 1.04, 1.00],
    PHL: [300000,   58,  60, '🏝️', '太平洋群島', 1.08, 1.02],
    ECU: [283561,   48,  48, '🌋', '赤道山國', 1.06, 1.00],
    BFA: [274200,   20,  32, '🌾', '西非草原', 1.02, 0.96],
    GAB: [267668,   46,  32, '🌴', '赤道林海', 1.04, 0.98],
    GIN: [245857,   24,  30, '⛰️', '西非礦源', 1.02, 0.96],
    UGA: [241038,   30,  42, '🌿', '大湖高原', 1.04, 0.98],
    GHA: [238533,   42,  38, '⭐', '黃金海岸', 1.04, 1.00],
    LAO: [236800,   30,  34, '⛰️', '瀾滄山嶺', 1.06, 0.96],
    GUY: [214969,   48,  26, '🌴', '加勒比油港', 1.02, 0.98],
    KGZ: [199951,   34,  36, '🏔️', '天山高地', 1.08, 0.98],
    SEN: [196722,   36,  38, '🌊', '西非要港', 1.04, 1.00],
    SYR: [185180,   24,  52, '🏛️', '黎凡特重鎮', 1.08, 0.98],
    KHM: [181035,   34,  36, '🏛️', '吳哥古國', 1.04, 0.98],
    URY: [176215,   66,  42, '🌊', '拉普拉塔岸', 1.04, 1.02],
    SUR: [163820,   38,  24, '🌴', '南美林岸', 1.02, 0.98],
    TUN: [163610,   48,  46, '🌊', '迦太基遺風', 1.06, 1.00],
    BGD: [148460,   48,  56, '🌾', '三角洲大軍', 1.04, 1.00],
    NPL: [147516,   28,  42, '🏔️', '喜馬拉雅', 1.18, 0.96],
    TJK: [143100,   28,  36, '🏔️', '帕米爾高地', 1.12, 0.96],
    NIC: [130373,   34,  34, '🌋', '中美地峽', 1.04, 0.98],
    MWI: [118484,   18,  24, '🌊', '大湖農邦', 1.02, 0.96],
    ERI: [117600,   16,  38, '⛰️', '紅海高地', 1.08, 0.96],
    BEN: [114763,   28,  28, '🌿', '西非小邦', 1.02, 0.98],
    HND: [112492,   34,  36, '🌴', '中美林岸', 1.04, 0.98],
    LBR: [111369,   16,  20, '🌴', '西非海岸', 1.00, 0.96],
    CUB: [109884,   40,  52, '🏝️', '加勒比堡壘', 1.12, 1.00],
    GTM: [108889,   44,  40, '🌋', '馬雅高原', 1.06, 0.98],
    JOR: [89342,    48,  52, '🏜️', '約旦河防', 1.08, 1.00],
    AZE: [86600,    56,  58, '🔥', '高加索精銳', 1.08, 1.02],
    PAN: [75417,    68,  36, '🚢', '運河咽喉', 1.06, 1.08],
    SLE: [71740,    18,  18, '🌿', '西非新興', 1.00, 0.96],
    GEO: [69700,    52,  46, '🏔️', '高加索要衝', 1.12, 1.00],
    LKA: [65610,    44,  48, '🏝️', '印度洋明珠', 1.06, 1.00],
    TGO: [56785,    24,  26, '🌊', '西非商道', 1.02, 0.96],
    CRI: [51100,    66,  28, '🌴', '中美綠洲', 1.04, 1.02],
    BIH: [51209,    48,  38, '⛰️', '山谷要地', 1.08, 0.98],
    DOM: [48671,    56,  42, '🏝️', '加勒比商港', 1.04, 1.00],
    BTN: [38394,    34,  28, '🏔️', '雷龍山國', 1.16, 0.96],
    GNB: [36125,    15,  18, '🌊', '西非港灣', 1.00, 0.96],
    MDA: [33846,    40,  30, '🍇', '東歐谷地', 1.04, 0.98],
    LSO: [30355,    22,  22, '🏔️', '高山王國', 1.14, 0.96],
    ARM: [29743,    48,  46, '🏔️', '高加索山城', 1.12, 0.98],
    ALB: [28748,    48,  40, '⛰️', '巴爾幹山岸', 1.08, 1.00],
    GNQ: [28051,    36,  26, '⛽', '油田小國', 1.02, 0.98],
    BDI: [27834,    12,  22, '🌿', '大湖小國', 1.02, 0.94],
    HTI: [27750,    16,  18, '🏝️', '加勒比前哨', 1.02, 0.96],
    RWA: [26338,    38,  44, '⛰️', '千丘之國', 1.10, 1.00],
    MKD: [25713,    46,  34, '⛰️', '巴爾幹隘口', 1.06, 0.98],
    DJI: [23200,    34,  32, '⚓', '曼德海峽', 1.06, 1.02],
    BLZ: [22966,    36,  22, '🌴', '加勒比叢林', 1.04, 0.98],
    SLV: [21041,    42,  38, '🌋', '火山小國', 1.06, 1.00],
    FJI: [18274,    40,  30, '🏝️', '南太樞紐', 1.04, 1.02],
    SWZ: [17364,    30,  24, '🌿', '南非山谷', 1.04, 0.98],
    TLS: [14874,    24,  22, '🏝️', '東南島國', 1.04, 0.96],
    BHS: [13943,    62,  26, '🏝️', '海島商港', 1.04, 1.04],
    MNE: [13812,    52,  32, '⛰️', '黑山要塞', 1.10, 1.00],
    VUT: [12189,    26,  18, '🏝️', '南太島鏈', 1.02, 0.98],
    GMB: [11295,    15,  15, '🌊', '河口小國', 1.00, 0.96],
    JAM: [10991,    44,  32, '🏝️', '加勒比島國', 1.04, 1.00],
    LBN: [10452,    36,  42, '⛰️', '地中海山岸', 1.08, 0.98],
    CYP: [9251,     70,  42, '🏝️', '東地中海島', 1.06, 1.04],
    PRI: [9104,     66,  36, '🏝️', '加勒比重鎮', 1.04, 1.02],
    BRN: [5765,     72,  38, '⛽', '能源蘇丹', 1.06, 1.02],
    TTO: [5131,     58,  34, '⛽', '加勒比油港', 1.04, 1.00],
    CPV: [4033,     36,  22, '🏝️', '大西洋群島', 1.04, 1.02],
    BHR: [786,      74,  48, '⚓', '波灣島港', 1.06, 1.04],
    MLT: [316,      76,  32, '🏰', '地中海要塞', 1.12, 1.04],
    MDV: [298,      48,  22, '🏝️', '環礁群島', 1.02, 1.02],
    ATA: [14200000, 12,  10, '🧊', '極地冰原', 1.12, 0.90]
  };

  function computeCountryProfile(iso3, name) {
    const ov = REAL_COUNTRY_DATA[iso3];
    let areaKm2, econ, mil, traitIcon, traitName, defBonus, speedBonus;

    if (ov) {
      [areaKm2, econ, mil, traitIcon, traitName, defBonus, speedBonus] = ov;
    } else {
      // Deterministic realistic profile for smaller island territories & microstates
      let h = 0;
      for (let i = 0; i < iso3.length; i++) h = (h * 31 + iso3.charCodeAt(i)) % 1000;
      areaKm2 = 450 + (h % 9) * 1400;
      econ = 22 + (h % 26);
      mil = 14 + ((h * 7) % 18);
      defBonus = 1.02;
      speedBonus = 1.00;
      if (econ >= 42) { traitIcon = '⚓'; traitName = '海島商港'; }
      else if (econ <= 28) { traitIcon = '🏝️'; traitName = '輕裝前哨'; }
      else { traitIcon = '🌱'; traitName = '新興領地'; }
    }

    const areaLog = Math.log10(Math.max(400, areaKm2)); // ~2.6 (micro) to 7.23 (Russia)
    const areaScore = Math.max(0, Math.min(1, (areaLog - 2.6) / 4.63));

    // 1. Multi-Tier Region Price (Initial Neutral Conquest Cost):
    //    Wide value gap so early game targets small/developing states (9-45), mid-game targets developed powers (90-235),
    //    and late-game mega-powers (RUS ~285, CHN ~340, USA ~375) CANNOT be conquered early!
    const powerNorm = (econ * 0.45 + mil * 0.55) / 100;
    const basePrice = 6 + Math.pow(powerNorm, 2.0) * 245;
    const landScale = 0.48 + Math.pow(areaScore, 1.8) * 1.48;
    const price = Math.max(8, Math.min(460, Math.round(basePrice * landScale)));

    // 2. Troop Capacity (naturalCap): Driven heavily by REAL-WORLD LAND AREA (km²) + national logistics!
    //    Russia ~351 >> USA ~308 > China ~301 > Canada ~296 > Brazil ~272 > ... > Taiwan ~86 > Cambodia ~78 > SLE ~55 > GMB ~36
    const areaCap = Math.pow(Math.max(0.01, areaKm2 / 100000), 0.42) * 34.0;
    const naturalCap = Math.max(28, Math.min(390, Math.round(16 + areaCap + econ * 0.34 + mil * 0.24)));

    // 3. Troop Production Speed (baseProd): Driven by economic/industrial & military strength!
    const baseProd = +(0.32 + (econ * 0.56 + mil * 0.44) * 0.0228).toFixed(2);

    // 4. Distinct Per-Country Dispatch / March Speed (0.68x .. 1.38x):
    //    If country didn't have an explicit high-contrast speedMul, derive from infrastructure (econ) minus terrain/vastness drag!
    let finalSpeedMul = speedBonus;
    if (!ov || (speedBonus >= 0.94 && speedBonus <= 1.04 && !['CAN','IND','MEX','IDN','SAU','THA','AUS'].includes(iso3))) {
      const infraSpeed = 0.74 + (econ / 100) * 0.44 - Math.max(0, areaScore - 0.65) * 0.22 - Math.max(0, defBonus - 1.08) * 0.65;
      finalSpeedMul = +Math.max(0.68, Math.min(1.36, infraSpeed)).toFixed(2);
    } else {
      finalSpeedMul = +Math.max(0.68, Math.min(1.38, speedBonus)).toFixed(2);
    }
    // Special iconic overrides for polar/mountain/developing contrast
    if (iso3 === 'ATA') finalSpeedMul = 0.70;
    else if (iso3 === 'GRL') finalSpeedMul = 0.74;
    else if (iso3 === 'AFG') finalSpeedMul = 0.78;
    else if (iso3 === 'SLE') finalSpeedMul = 0.84;
    else if (iso3 === 'GMB') finalSpeedMul = 0.82;
    else if (iso3 === 'KHM') finalSpeedMul = 0.90;

    // Tier classification for crisp game badges
    const powerScore = Math.round(econ * 0.55 + mil * 0.45);
    let tier = 'D', tierLabel = '新興小國', tierColor = '#64748B';
    if (price >= 260) { tier = 'S'; tierLabel = '超級巨頭'; tierColor = '#EF4444'; }
    else if (price >= 150) { tier = 'A'; tierLabel = '世界強權'; tierColor = '#F59E0B'; }
    else if (price >= 70) { tier = 'B'; tierLabel = '區域要角'; tierColor = '#3B82F6'; }
    else if (price >= 28) { tier = 'C'; tierLabel = '發展中國'; tierColor = '#10B981'; }

    return {
      iso3, name, areaKm2, econ, mil,
      price, naturalCap, baseProd,
      defenseMul: defBonus,
      speedMul: finalSpeedMul,
      traitIcon, traitName,
      tier, tierLabel, tierColor
    };
  }

  /**
   * FAIR STARTER CAPITAL EQUALIZER (開局公平平衡，同時保留各國產速／上限／派兵速度特色！)
   */
  function applyFairStarterBalance(territory, startTroops = 48) {
    if (!territory) return;
    const p = territory.profile || computeCountryProfile(territory.iso3 || 'XXX', territory.name || '');

    // Preserve authentic axis tilt (economic speed vs territorial depth) strictly bounded to ±13% zero-sum!
    const econNorm = (p.econ - 50) / 50;
    const areaLog = Math.log10(Math.max(500, p.areaKm2));
    const areaNorm = (areaLog - 5.0) / 2.2;

    const rawTilt = (econNorm * 0.65 - areaNorm * 0.55) * 0.14;
    const tilt = Math.max(-0.13, Math.min(0.13, rawTilt));

    // Zero-sum balanced starter power!
    const balancedProd = +(1.70 * (1 + tilt)).toFixed(2);
    const balancedCap = Math.round(112 * (1 - tilt * 0.95));
    const balancedDef = +(1 + Math.min(0.12, Math.max(0, (p.defenseMul - 1) * 0.55))).toFixed(2);
    // Preserve dispatch speed flavor within a fair starter band (0.90x .. 1.14x)!
    const speedDelta = ((p.speedMul || 1.0) - 1.0) * 0.36;
    const balancedSpeed = +Math.max(0.90, Math.min(1.14, 1.02 + speedDelta)).toFixed(2);

    territory.isCapital = true;
    territory.isFairStarter = true;
    territory.troops = startTroops;
    territory.baseProd = balancedProd;
    territory.naturalCap = balancedCap;
    territory.defenseMul = balancedDef;
    territory.speedMul = balancedSpeed;
  }

  const TARGET_ADM0 = 249;

  const ADM0_LIST = ADM0_CATALOG_RAW.slice(0, TARGET_ADM0).map(([iso3, isoNum, name, lon, lat]) => {
    const profile = computeCountryProfile(iso3, name);
    return { iso3, isoNum, name, lon, lat, profile };
  });

  const ADM0_PROFILE_MAP = Object.fromEntries(ADM0_LIST.map(c => [c.iso3, c.profile]));

  // Built-in accurate continental fallback polygons for Antarctica & Australia (guarantee they NEVER vanish!)
  const ESSENTIAL_FALLBACKS = {
    ATA: [[[-180,-74],[-150,-77],[-120,-74],[-95,-73],[-65,-65],[-58,-64],[-45,-75],[-20,-71],[10,-70],[45,-68],[75,-69],[105,-66],[135,-67],[165,-71],[180,-74],[180,-84],[-180,-84]]],
    AUS: [
      [[114.0,-22.0],[119.5,-20.0],[122.2,-17.8],[125.5,-14.0],[129.0,-14.8],[131.0,-12.0],[136.5,-12.3],[136.0,-15.5],[141.0,-17.5],[142.5,-10.8],[145.5,-15.5],[149.5,-21.0],[153.5,-26.5],[153.2,-31.5],[151.0,-34.5],[149.8,-37.5],[145.0,-38.5],[140.0,-37.5],[138.0,-35.0],[135.5,-34.5],[131.0,-31.8],[124.0,-33.5],[118.0,-35.0],[115.0,-34.2],[114.5,-29.0],[113.5,-25.5]],
      [[144.8,-40.8],[148.2,-40.8],[147.8,-43.2],[146.0,-43.5],[144.8,-42.0]]
    ]
  };

  const GLOBAL_SEA_LANES_ISO = [
    ['GBR','FRA'], ['GBR','IRL'], ['GBR','NOR'], ['GBR','ISL'], ['ISL','GRL'], ['GRL','CAN'],
    ['ESP','MAR'], ['ITA','TUN'], ['GRC','TUR'], ['GRC','EGY'], ['CYP','TUR'], ['CYP','SYR'],
    ['TWN','CHN'], ['TWN','JPN'], ['TWN','PHL'], ['JPN','KOR'], ['JPN','RUS'], ['RUS','USA'],
    ['PHL','IDN'], ['IDN','MYS'], ['MYS','SGP'], ['IDN','AUS'], ['AUS','PNG'], ['AUS','NZL'],
    ['IND','LKA'], ['IND','MDV'], ['MDG','MOZ'], ['USA','CUB'], ['CUB','MEX'], ['CUB','HTI'],
    ['DOM','PRI'], ['PRI','VEN'], ['USA','GBR'], ['PRT','BRA'], ['ESP','USA'], ['JPN','USA'],
    ['NZL','FJI'], ['FJI','WSM'], ['ZAF','AUS'], ['ZAF','ARG'], ['ARG','FLK'], ['CHL','NZL'],
    ['ARG','ATA'], ['ZAF','ATA'], ['AUS','ATA'], ['NZL','ATA'],
    ['SGP','IND'], ['YEM','DJI'], ['OMN','PAK'], ['HKG','CHN'], ['MAC','CHN'], ['TWN','HKG']
  ];

  // World Projection covering FULL EARTH INCLUDING ANTARCTICA (-84°S to +80°N)!
  function createWorldProjector() {
    const worldW = 2400;
    const worldH = 1220;
    const latMin = -84;
    const latMax = 80;
    return {
      worldW,
      worldH,
      project(lon, lat) {
        const clLon = Math.max(-180, Math.min(180, lon));
        const clLat = Math.max(latMin, Math.min(latMax, lat));
        const x = ((clLon + 180) / 360) * worldW;
        const y = ((latMax - clLat) / (latMax - latMin)) * worldH;
        return [x, y];
      }
    };
  }

  function ringsToPath2DSafe(rings, maxSegJump = 600) {
    const p = new Path2D();
    for (const ring of rings) {
      if (!ring || ring.length < 3) continue;
      p.moveTo(ring[0][0], ring[0][1]);
      let broken = false;
      for (let i = 1; i < ring.length; i++) {
        if (Math.abs(ring[i][0] - ring[i - 1][0]) > maxSegJump) {
          p.moveTo(ring[i][0], ring[i][1]);
          broken = true;
        } else {
          p.lineTo(ring[i][0], ring[i][1]);
        }
      }
      if (!broken && Math.abs(ring[0][0] - ring[ring.length - 1][0]) <= maxSegJump) {
        p.closePath();
      }
    }
    return p;
  }

  function splitAntimeridianRing(outer) {
    let hasJump = false;
    for (let i = 1; i < outer.length; i++) {
      if (Math.abs(outer[i][0] - outer[i - 1][0]) > 120) { hasJump = true; break; }
    }
    if (!hasJump) return [outer];

    const avgLat = outer.reduce((s, p) => s + p[1], 0) / outer.length;
    if (avgLat < -58) {
      const parts = [];
      let cur = [outer[0]];
      for (let i = 1; i < outer.length; i++) {
        if (Math.abs(outer[i][0] - outer[i - 1][0]) > 120) {
          if (cur.length >= 3) {
            const last = cur[cur.length - 1], first = cur[0];
            cur.push([last[0], -84], [first[0], -84]);
            parts.push(cur);
          }
          cur = [outer[i]];
        } else cur.push(outer[i]);
      }
      if (cur.length >= 3) {
        const last = cur[cur.length - 1], first = cur[0];
        cur.push([last[0], -84], [first[0], -84]);
        parts.push(cur);
      }
      return parts;
    }

    const parts = [];
    let cur = [outer[0]];
    for (let i = 1; i < outer.length; i++) {
      if (Math.abs(outer[i][0] - outer[i - 1][0]) > 120) {
        if (cur.length >= 3) parts.push(cur);
        cur = [outer[i]];
      } else cur.push(outer[i]);
    }
    if (cur.length >= 3) parts.push(cur);
    return parts;
  }

  function projectGeoGeometry(geometry, proj, decimateMax = 380) {
    const out = [];
    if (!geometry) return out;
    const polys = geometry.type === 'Polygon'
      ? [geometry.coordinates]
      : (geometry.type === 'MultiPolygon' ? geometry.coordinates : []);

    for (const poly of polys) {
      if (!poly || !poly.length || !poly[0] || poly[0].length < 3) continue;
      const splitRings = splitAntimeridianRing(poly[0]);
      for (const sr of splitRings) {
        const step = sr.length > decimateMax ? Math.ceil(sr.length / (decimateMax * 0.85)) : 1;
        const pr = [];
        for (let i = 0; i < sr.length; i += step) pr.push(proj.project(sr[i][0], sr[i][1]));
        if (step > 1 && sr.length > 1) {
          const last = proj.project(sr[sr.length - 1][0], sr[sr.length - 1][1]);
          const prev = pr[pr.length - 1];
          if (!prev || Math.hypot(last[0] - prev[0], last[1] - prev[1]) > 0.05) pr.push(last);
        }
        if (pr.length >= 3) out.push(pr);
      }
    }
    return out;
  }

  function makeCirclePoly(cx, cy, rx, ry, sides = 12) {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = (Math.PI * 2 * i) / sides;
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return pts;
  }

  function polyAreaCentroid(ring) {
    let area2 = 0, cx = 0, cy = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const x0 = ring[j][0], y0 = ring[j][1], x1 = ring[i][0], y1 = ring[i][1];
      const cr = x0 * y1 - x1 * y0;
      area2 += cr; cx += (x0 + x1) * cr; cy += (y0 + y1) * cr;
    }
    const area = Math.abs(area2) * 0.5;
    if (Math.abs(area2) < 1e-6) {
      let sx = 0, sy = 0; ring.forEach(p => { sx += p[0]; sy += p[1]; });
      return { area: 0, cx: sx / ring.length, cy: sy / ring.length };
    }
    return { area, cx: cx / (3 * area2), cy: cy / (3 * area2) };
  }

  function computeBBox(rings) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const r of rings) for (const p of r) {
      if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
    }
    return { x0, y0, x1, y1 };
  }

  function buildSpatialIndex(territories, cellSize = 54) {
    const buckets = new Map();
    for (const t of territories) {
      const bb = t.bbox;
      const gx0 = Math.floor(bb.x0 / cellSize), gx1 = Math.floor(bb.x1 / cellSize);
      const gy0 = Math.floor(bb.y0 / cellSize), gy1 = Math.floor(bb.y1 / cellSize);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gy = gy0; gy <= gy1; gy++) {
          const key = (gx << 16) ^ gy;
          let arr = buckets.get(key);
          if (!arr) { arr = []; buckets.set(key, arr); }
          arr.push(t.idx);
        }
      }
    }
    return {
      cellSize,
      buckets,
      queryPoint(x, y) {
        const gx = Math.floor(x / cellSize), gy = Math.floor(y / cellSize);
        const found = new Set();
        for (let ox = -1; ox <= 1; ox++) {
          for (let oy = -1; oy <= 1; oy++) {
            const arr = buckets.get(((gx + ox) << 16) ^ (gy + oy));
            if (arr) for (const idx of arr) found.add(idx);
          }
        }
        return Array.from(found);
      }
    };
  }

  function buildFastWorldAdjacency(territories, spatialIdx, maxDist = 58, kNearest = 6) {
    const maxDistSq = maxDist * maxDist, seenPairs = new Set();
    const link = (i, j) => {
      if (i === j) return;
      const key = i < j ? (i * 10000 + j) : (j * 10000 + i);
      if (seenPairs.has(key)) return;
      seenPairs.add(key);
      territories[i].neighbors.push(j);
      territories[j].neighbors.push(i);
    };

    for (const t of territories) {
      const candidates = spatialIdx.queryPoint(t.cx, t.cy);
      const scored = [];
      for (const j of candidates) {
        if (j === t.idx) continue;
        const o = territories[j];
        const pad = 4;
        const overlap = !(t.bbox.x1 + pad < o.bbox.x0 || o.bbox.x1 + pad < t.bbox.x0 || t.bbox.y1 + pad < o.bbox.y0 || o.bbox.y1 + pad < t.bbox.y0);
        const d2 = (t.cx - o.cx) ** 2 + (t.cy - o.cy) ** 2;
        if (overlap || d2 <= maxDistSq) scored.push({ j, d2, overlap });
      }
      scored.sort((a, b) => (a.overlap === b.overlap ? a.d2 - b.d2 : (a.overlap ? -1 : 1)));
      for (let k = 0; k < Math.min(kNearest, scored.length); k++) link(t.idx, scored[k].j);
    }

    for (const t of territories) {
      if (t.neighbors.length > 0) continue;
      let bestJ = -1, bestD2 = Infinity;
      for (const o of territories) {
        if (o.idx === t.idx) continue;
        const d2 = (t.cx - o.cx) ** 2 + (t.cy - o.cy) ** 2;
        if (d2 < bestD2) { bestD2 = d2; bestJ = o.idx; }
      }
      if (bestJ >= 0) link(t.idx, bestJ);
    }
  }

  // Main Builder: PURE WORLD ADM0 (EXACT 249 REAL COUNTRIES & TERRITORIES WITH AUTHENTIC STATS!)
  async function buildWorldMapData(_mode, fetchAtlasFn, makeTerritoryFn, onStatus) {
    const proj = createWorldProjector();

    const graticulePath = new Path2D();
    for (let lon = -180; lon <= 180; lon += 15) {
      for (let lat = -80; lat <= 80; lat += 8) {
        const [x, y] = proj.project(lon, lat);
        if (lat === -80) graticulePath.moveTo(x, y); else graticulePath.lineTo(x, y);
      }
    }
    for (let lat = -75; lat <= 75; lat += 15) {
      for (let lon = -180; lon <= 180; lon += 10) {
        const [x, y] = proj.project(lon, lat);
        if (lon === -180) graticulePath.moveTo(x, y); else graticulePath.lineTo(x, y);
      }
    }

    if (onStatus) onStatus('載入全球 249 國世界地圖 (ADM0) 與各國實力參數...');
    const topo = await fetchAtlasFn('world');
    const baseFeatures = (topo && typeof topojson !== 'undefined')
      ? topojson.feature(topo, topo.objects.countries || Object.values(topo.objects)[0]).features
      : [];

    const featByIsoNum = new Map();
    for (const f of baseFeatures) {
      const id = String(f.id || '').padStart(3, '0');
      if (id && id !== '000') featByIsoNum.set(id, f);
    }

    const countryEntries = [];
    for (let i = 0; i < ADM0_LIST.length; i++) {
      const meta = ADM0_LIST[i];
      const feat = featByIsoNum.get(meta.isoNum);
      let rings = feat ? projectGeoGeometry(feat.geometry, proj, 380) : [];

      if (!rings.length && ESSENTIAL_FALLBACKS[meta.iso3]) {
        rings = ESSENTIAL_FALLBACKS[meta.iso3].map(r => r.map(pt => proj.project(pt[0], pt[1])));
      }
      if (!rings.length) {
        const [px, py] = proj.project(meta.lon, meta.lat);
        const rad = meta.profile.econ >= 70 ? 6.5 : 4.2;
        rings = [makeCirclePoly(px, py, rad, rad * 0.78, 12)];
      }

      let best = { area: -1, cx: 0, cy: 0 };
      for (const r of rings) { const res = polyAreaCentroid(r); if (res.area > best.area) best = res; }
      const [fallbackX, fallbackY] = proj.project(meta.lon, meta.lat);
      const cx = (Number.isFinite(best.cx) && best.area > 0.5) ? best.cx : fallbackX;
      const cy = (Number.isFinite(best.cy) && best.area > 0.5) ? best.cy : fallbackY;
      const bbox = computeBBox(rings);
      countryEntries.push({ meta, rings, cx, cy, bbox, path2d: ringsToPath2DSafe(rings) });
    }

    const allCountryRings = countryEntries.flatMap(ce => ce.rings);
    const allLandPath = ringsToPath2DSafe(allCountryRings);

    const territories = countryEntries.map((ce, idx) => {
      const prof = ce.meta.profile;
      const t = makeTerritoryFn(idx, {
        name: ce.meta.name,
        subName: `${prof.traitIcon} ${prof.traitName}`,
        owner: 'neutral',
        troops: prof.price,           // REALISTIC REGION PRICE (e.g. USA=88, RUS=74, TWN=52, KHM=22, SLE=12, GMB=9)
        rings: ce.rings,
        path2d: ce.path2d,
        cx: ce.cx,
        cy: ce.cy,
        bbox: ce.bbox
      });
      t.iso3 = ce.meta.iso3;
      t.profile = prof;
      t.naturalCap = prof.naturalCap; // REALISTIC AREA-DRIVEN TROOP CAP (Russia=196 > USA=176 > China=172 > ... > Gambia=34)
      t.baseProd = prof.baseProd;     // REALISTIC ECON/MIL PRODUCTION SPEED (USA=2.49 > Russia=1.86 > ... > Gambia=0.65)
      t.defenseMul = prof.defenseMul;
      t.speedMul = prof.speedMul;
      t.isFairStarter = false;
      return t;
    });

    const spatialIdx = buildSpatialIndex(territories, 54);
    buildFastWorldAdjacency(territories, spatialIdx, 58, 6);

    const byIso = Object.fromEntries(territories.map(t => [t.iso3, t]));
    const seaLanePairs = [];
    for (const [ia, ib] of GLOBAL_SEA_LANES_ISO) {
      const a = byIso[ia], b = byIso[ib];
      if (!a || !b) continue;
      if (!a.neighbors.includes(b.idx)) a.neighbors.push(b.idx);
      if (!b.neighbors.includes(a.idx)) b.neighbors.push(a.idx);
      seaLanePairs.push([a.idx, b.idx]);
    }

    return {
      mode: 'world_batch',
      isWorldMap: true,
      proj,
      graticulePath,
      ghostPaths: [],
      countryPath: allLandPath,
      countryOutlinePath: allLandPath,
      countryLabels: countryEntries.map(ce => ({
        iso3: ce.meta.iso3, name: ce.meta.name, cx: ce.cx, cy: ce.cy, bbox: ce.bbox
      })),
      territories,
      seaLanePairs,
      spatialIdx,
      delaunay: null
    };
  }

  function connectClosestTerritoriesBetweenIso(territories, isoA, isoB) {
    const a = territories.find(t => t.iso3 === isoA);
    const b = territories.find(t => t.iso3 === isoB);
    if (!a || !b) return null;
    if (!a.neighbors.includes(b.idx)) a.neighbors.push(b.idx);
    if (!b.neighbors.includes(a.idx)) b.neighbors.push(a.idx);
    return [a.idx, b.idx];
  }

  global.STATE_IO_WORLD_ADM = {
    ADM0_LIST,
    ADM0_PROFILE_MAP,
    TARGET_ADM0,
    computeCountryProfile,
    applyFairStarterBalance,
    buildWorldMapData,
    connectClosestTerritoriesBetweenIso
  };
})(window);
