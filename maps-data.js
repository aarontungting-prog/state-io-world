/**
 * State.io 領土爭霸：世界國家城市戰（旗艦升級版）
 * 15 國高精度地理資料庫（涵蓋台灣、美、中、日、英、法、俄、德、義、韓、印、加、澳、巴、西）
 * - 每張地圖為單一國家，細分為 18～48 座真實代表城市
 * - 支援等積圓錐投影（Albers Conic）與墨卡托投影，含俄羅斯跨國際換日線處理
 * - 內建離線高精簡備援海岸線，斷網仍可流暢遊玩
 */
(function (global) {
  'use strict';

  /* ============================================================================
   * 1. FACTIONS (10 Distinct Authentic State.io Flat Vector Factions)
   * ============================================================================ */
  const FACTIONS = {
    neutral: {
      id: 'neutral', name: '中立',
      lightRGB: [172, 176, 180], darkRGB: [158, 162, 166],
      emblemColor: '#FFFFFF', emblem: 'circle', unitShape: 'dot', barColor: '#A6A9AC'
    },
    player: {
      id: 'player', name: '天空藍（你）',
      lightRGB: [142, 206, 246], darkRGB: [48, 158, 236],
      emblemColor: '#1E4E68', emblem: 'circle', unitShape: 'dot', barColor: '#3BA7F0'
    },
    coral_red: {
      id: 'coral_red', name: '珊瑚紅軍',
      lightRGB: [248, 170, 155], darkRGB: [238, 68, 46],
      emblemColor: '#6E160E', emblem: 'vshield', unitShape: 'dot', barColor: '#F04A32'
    },
    sakura_pink: {
      id: 'sakura_pink', name: '櫻花粉軍',
      lightRGB: [246, 184, 222], darkRGB: [232, 108, 184],
      emblemColor: '#7B1148', emblem: 'crown', unitShape: 'chevron', barColor: '#EB77BE'
    },
    amber_gold: {
      id: 'amber_gold', name: '琥珀金軍',
      lightRGB: [253, 226, 158], darkRGB: [242, 168, 36],
      emblemColor: '#784A06', emblem: 'flower5', unitShape: 'dot', barColor: '#F5AF2E'
    },
    sapphire_indigo: {
      id: 'sapphire_indigo', name: '寶石藍軍',
      lightRGB: [172, 184, 242], darkRGB: [72, 102, 224],
      emblemColor: '#2E1C6B', emblem: 'rook', unitShape: 'chevron', barColor: '#4B6AE0'
    },
    emerald_mint: {
      id: 'emerald_mint', name: '翡翠綠軍',
      lightRGB: [156, 232, 206], darkRGB: [46, 194, 146],
      emblemColor: '#0A553A', emblem: 'lion', unitShape: 'dot', barColor: '#3EC99B'
    },
    lilac_purple: {
      id: 'lilac_purple', name: '丁香紫軍',
      lightRGB: [216, 186, 248], darkRGB: [152, 92, 232],
      emblemColor: '#461A73', emblem: 'gear', unitShape: 'diamond', barColor: '#9C64EB'
    },
    warm_orange: {
      id: 'warm_orange', name: '暖橘飛鷹軍',
      lightRGB: [252, 198, 150], darkRGB: [240, 118, 34],
      emblemColor: '#7A2F08', emblem: 'eagle', unitShape: 'bird', barColor: '#F27B29'
    },
    teal_cyan: {
      id: 'teal_cyan', name: '碧海青軍',
      lightRGB: [148, 226, 232], darkRGB: [20, 168, 184],
      emblemColor: '#0B4B54', emblem: 'anchor', unitShape: 'diamond', barColor: '#14A8B8'
    },
    crimson_wine: {
      id: 'crimson_wine', name: '緋紅戰斧軍',
      lightRGB: [236, 162, 178], darkRGB: [190, 36, 74],
      emblemColor: '#5C0B22', emblem: 'star6', unitShape: 'bird', barColor: '#BE244A'
    }
  };

  /* ============================================================================
   * 2. US 48 CONTIGUOUS STATES -> TRADITIONAL CHINESE METROPOLISES
   * ============================================================================ */
  const US_STATE_CITIES = {
    '01': { city: '伯明罕', state: '阿拉巴馬' },
    '04': { city: '鳳凰城', state: '亞利桑那', fortress: true },
    '05': { city: '小岩城', state: '阿肯色' },
    '06': { city: '洛杉磯', state: '加州', capital: true, owner: 'player', troops: 36 },
    '08': { city: '丹佛', state: '科羅拉多', fortress: true, owner: 'lilac_purple', troops: 30 },
    '09': { city: '哈特福', state: '康乃狄克' },
    '10': { city: '威明頓', state: '德拉瓦' },
    '12': { city: '邁阿密', state: '佛羅里達', capital: true, owner: 'sakura_pink', troops: 34 },
    '13': { city: '亞特蘭大', state: '喬治亞', owner: 'sakura_pink', troops: 18 },
    '16': { city: '波夕', state: '愛達荷' },
    '17': { city: '芝加哥', state: '伊利諾', capital: true, owner: 'amber_gold', troops: 34 },
    '18': { city: '印第安納波利斯', state: '印第安納' },
    '19': { city: '狄蒙', state: '愛荷華' },
    '20': { city: '威奇托', state: '堪薩斯' },
    '21': { city: '路易維爾', state: '肯塔基' },
    '22': { city: '紐奧良', state: '路易斯安那', port: true },
    '23': { city: '波特蘭(東)', state: '緬因' },
    '24': { city: '華府·巴爾的摩', state: '馬里蘭與華府', capital: true, owner: 'warm_orange', troops: 32 },
    '25': { city: '波士頓', state: '麻薩諸塞', port: true },
    '26': { city: '底特律', state: '密西根', owner: 'amber_gold', troops: 18 },
    '27': { city: '明尼亞波利斯', state: '明尼蘇達', fortress: true },
    '28': { city: '傑克遜', state: '密西西比' },
    '29': { city: '聖路易', state: '密蘇里' },
    '30': { city: '比靈斯', state: '蒙大拿' },
    '31': { city: '奧馬哈', state: '內布拉斯加' },
    '32': { city: '拉斯維加斯', state: '內華達', owner: 'player', troops: 20 },
    '33': { city: '曼徹斯特', state: '新罕布夏' },
    '34': { city: '紐華克', state: '紐澤西' },
    '35': { city: '阿布奎基', state: '新墨西哥' },
    '36': { city: '紐約', state: '紐約州', capital: true, owner: 'sapphire_indigo', troops: 36 },
    '37': { city: '夏洛特', state: '北卡羅來納' },
    '38': { city: '法戈', state: '北達科他' },
    '39': { city: '哥倫布', state: '俄亥俄' },
    '40': { city: '奧克拉荷馬城', state: '奧克拉荷馬', owner: 'coral_red', troops: 18 },
    '41': { city: '波特蘭', state: '奧勒岡', owner: 'emerald_mint', troops: 18 },
    '42': { city: '費城', state: '賓州', owner: 'sapphire_indigo', troops: 20 },
    '44': { city: '普羅維登斯', state: '羅德島' },
    '45': { city: '查爾斯頓', state: '南卡羅來納' },
    '46': { city: '蘇瀑', state: '南達科他' },
    '47': { city: '納許維爾', state: '田納西' },
    '48': { city: '達拉斯·休士頓', state: '德州', capital: true, owner: 'coral_red', troops: 36 },
    '49': { city: '鹽湖城', state: '猶他', owner: 'lilac_purple', troops: 18 },
    '50': { city: '伯靈頓', state: '佛蒙特' },
    '51': { city: '里奇蒙', state: '維吉尼亞', owner: 'warm_orange', troops: 18 },
    '53': { city: '西雅圖', state: '華盛頓州', port: true, owner: 'emerald_mint', troops: 30 },
    '54': { city: '查爾斯頓(西)', state: '西維吉尼亞' },
    '55': { city: '密爾瓦基', state: '威斯康辛' },
    '56': { city: '夏延', state: '懷俄明' }
  };

  const US_FALLBACK_CITIES = [
    { name: '西雅圖', lon: -122.3, lat: 47.6, port: true, owner: 'emerald_mint', troops: 30 },
    { name: '波特蘭', lon: -122.6, lat: 45.2, owner: 'emerald_mint', troops: 18 },
    { name: '洛杉磯', lon: -119.5, lat: 36.2, capital: true, owner: 'player', troops: 36 },
    { name: '拉斯維加斯', lon: -116.5, lat: 39.2, owner: 'player', troops: 20 },
    { name: '鳳凰城', lon: -111.8, lat: 34.0, fortress: true },
    { name: '鹽湖城', lon: -111.7, lat: 39.6, owner: 'lilac_purple', troops: 18 },
    { name: '丹佛', lon: -105.5, lat: 39.0, fortress: true, owner: 'lilac_purple', troops: 30 },
    { name: '阿布奎基', lon: -106.0, lat: 34.4 },
    { name: '比靈斯', lon: -109.5, lat: 46.8 },
    { name: '達拉斯·休士頓', lon: -99.2, lat: 31.4, capital: true, owner: 'coral_red', troops: 36 },
    { name: '奧克拉荷馬城', lon: -97.5, lat: 35.5, owner: 'coral_red', troops: 18 },
    { name: '奧馬哈', lon: -99.5, lat: 41.5 },
    { name: '明尼亞波利斯', lon: -94.5, lat: 46.0, fortress: true },
    { name: '芝加哥', lon: -89.2, lat: 40.2, capital: true, owner: 'amber_gold', troops: 34 },
    { name: '底特律', lon: -84.6, lat: 43.2, owner: 'amber_gold', troops: 18 },
    { name: '聖路易', lon: -92.5, lat: 38.4 },
    { name: '紐奧良', lon: -92.0, lat: 31.0, port: true },
    { name: '納許維爾', lon: -86.5, lat: 35.8 },
    { name: '亞特蘭大', lon: -83.5, lat: 32.8, owner: 'sakura_pink', troops: 18 },
    { name: '邁阿密', lon: -81.5, lat: 28.0, capital: true, owner: 'sakura_pink', troops: 34 },
    { name: '夏洛特', lon: -79.4, lat: 35.5 },
    { name: '華府·巴爾的摩', lon: -77.2, lat: 38.9, capital: true, owner: 'warm_orange', troops: 32 },
    { name: '費城', lon: -77.5, lat: 40.9, owner: 'sapphire_indigo', troops: 20 },
    { name: '紐約', lon: -75.2, lat: 42.8, capital: true, owner: 'sapphire_indigo', troops: 36 },
    { name: '波士頓', lon: -71.5, lat: 42.4, port: true },
    { name: '波特蘭(東)', lon: -69.2, lat: 45.2 }
  ];

  /* ============================================================================
   * 3. OFFLINE FALLBACK COASTLINES (Detailed Real Silhouettes for All 15 Nations)
   * ============================================================================ */
  const FALLBACK_COASTLINES = {
    taiwan: [
      [[121.55,25.29],[121.85,25.18],[122.00,25.01],[121.88,24.62],[121.73,24.22],[121.62,23.95],[121.52,23.52],[121.40,23.08],[121.15,22.74],[120.92,22.32],[120.86,21.90],[120.72,21.95],[120.66,22.26],[120.43,22.46],[120.24,22.64],[120.14,22.98],[120.06,23.22],[120.15,23.62],[120.26,23.98],[120.46,24.22],[120.68,24.52],[120.92,24.84],[121.18,25.10],[121.42,25.24]],
      [[119.50,23.68],[119.68,23.64],[119.65,23.48],[119.48,23.52]]
    ],
    usa: [
      [[-124.7,48.4],[-122.7,49.0],[-117.0,49.0],[-104.0,49.0],[-95.2,49.0],[-90.0,48.0],[-84.5,46.5],[-82.4,45.5],[-83.0,42.3],[-79.0,43.2],[-75.0,45.0],[-71.5,45.0],[-69.0,47.4],[-67.0,45.0],[-70.0,43.0],[-70.0,41.6],[-74.0,40.5],[-75.5,38.5],[-75.5,35.2],[-78.5,33.8],[-81.2,31.0],[-80.1,25.8],[-81.8,25.0],[-82.8,28.0],[-84.5,30.0],[-89.2,29.0],[-93.8,29.7],[-97.2,26.0],[-99.5,27.5],[-103.5,29.0],[-106.5,31.8],[-111.0,31.3],[-114.7,32.7],[-117.2,32.5],[-120.6,34.5],[-122.5,37.8],[-124.4,40.4],[-124.5,43.0],[-124.0,46.2]]
    ],
    china: [
      [[75.0,39.5],[79.5,41.2],[80.5,45.0],[85.5,47.2],[87.8,49.1],[91.0,47.0],[96.0,42.8],[105.0,42.0],[112.0,45.0],[116.0,46.5],[118.0,49.5],[122.5,53.4],[127.0,51.0],[131.0,47.8],[135.0,48.3],[133.2,45.0],[130.6,42.6],[127.0,41.4],[124.2,39.9],[121.6,38.8],[122.2,40.8],[119.5,39.8],[117.8,38.8],[119.0,37.5],[122.5,37.3],[120.5,35.8],[119.5,34.4],[121.8,31.5],[122.0,29.8],[120.8,27.6],[119.5,25.5],[117.2,23.6],[114.2,22.2],[111.0,21.4],[108.5,21.5],[106.5,22.6],[102.0,22.5],[99.0,21.5],[97.5,24.5],[97.8,28.2],[92.0,27.8],[86.0,28.0],[81.0,30.3],[78.5,34.5],[74.0,37.0]],
      [[108.6,19.8],[110.5,20.1],[111.0,19.5],[110.2,18.4],[109.2,18.2],[108.6,18.8]]
    ],
    japan: [
      [[141.6,45.5],[144.2,44.1],[145.6,43.3],[144.0,42.9],[143.2,42.0],[141.0,42.3],[140.1,41.4],[140.0,42.8],[141.3,43.4]],
      [[141.3,41.4],[142.0,39.6],[141.0,38.0],[140.8,36.2],[140.4,35.1],[139.0,35.0],[137.0,34.6],[135.8,33.5],[135.1,34.4],[133.2,34.5],[130.9,33.9],[131.6,34.6],[133.4,35.5],[135.4,35.7],[136.8,37.3],[139.0,37.9],[140.0,39.9],[140.4,41.2]],
      [[134.6,34.2],[134.1,33.3],[132.7,32.8],[132.4,33.5],[133.4,34.2]],
      [[131.0,33.9],[131.8,33.0],[131.4,31.6],[130.6,31.0],[130.1,31.4],[130.3,32.5],[129.6,33.3]]
    ],
    uk: [
      [[-3.0,58.6],[-1.8,57.6],[-2.2,56.0],[-1.2,54.8],[0.1,53.5],[1.7,52.6],[1.4,51.1],[-1.5,50.7],[-5.7,50.1],[-4.5,51.2],[-3.2,51.4],[-5.2,51.8],[-4.6,53.3],[-3.1,53.4],[-3.6,54.5],[-5.0,54.7],[-5.8,56.8],[-5.0,58.5]],
      [[-6.2,55.2],[-5.4,54.4],[-6.8,54.1],[-8.0,54.5],[-7.3,55.1]]
    ],
    france: [
      [[2.5,51.1],[4.8,50.0],[8.2,49.0],[7.5,47.6],[6.1,46.2],[7.5,44.0],[5.2,43.3],[3.1,42.4],[-1.8,43.4],[-1.2,45.8],[-4.8,48.4],[-1.8,48.8],[-1.8,49.7],[1.6,50.8]],
      [[9.4,43.0],[9.5,41.4],[8.6,41.9],[8.8,42.7]]
    ],
    russia: [
      [[28.0,60.2],[31.0,69.5],[41.0,67.0],[44.0,68.0],[58.0,69.5],[68.0,72.5],[82.0,73.5],[104.0,77.5],[114.0,73.5],[126.0,73.0],[142.0,73.0],[162.0,69.8],[178.0,66.2],[173.0,62.5],[162.0,60.0],[157.0,51.5],[155.0,57.0],[141.0,59.0],[137.0,54.0],[141.0,51.0],[135.5,44.0],[131.0,42.6],[134.8,48.5],[128.0,50.5],[121.0,53.2],[116.0,49.8],[108.0,50.0],[98.0,50.5],[88.0,49.5],[82.0,51.0],[74.0,53.5],[65.0,54.5],[58.0,51.0],[50.0,50.5],[47.5,46.0],[40.0,43.5],[37.5,45.5],[38.8,47.2],[36.0,50.2],[32.0,52.2],[28.0,56.5]]
    ],
    germany: [
      [[8.6,54.9],[10.0,54.8],[11.1,54.1],[13.8,54.0],[14.7,52.5],[15.0,50.9],[12.2,50.3],[13.8,48.8],[13.0,47.5],[10.2,47.3],[7.6,47.6],[8.2,49.0],[6.4,49.5],[6.0,50.8],[6.9,52.3],[7.2,53.5]]
    ],
    italy: [
      [[7.0,45.8],[9.5,46.5],[12.2,47.0],[13.8,46.5],[13.8,45.6],[12.4,45.3],[12.6,44.0],[14.2,42.4],[16.1,41.9],[18.5,40.1],[17.9,39.8],[16.6,40.3],[17.1,39.0],[15.7,37.9],[15.6,38.3],[16.0,39.9],[14.1,40.8],[12.2,41.8],[10.3,43.6],[8.9,44.4],[7.5,43.8],[6.7,45.0]],
      [[12.5,37.9],[15.6,38.2],[15.1,36.7],[13.5,37.2]],
      [[8.2,41.2],[9.7,41.1],[9.6,39.1],[8.4,39.0]]
    ],
    korea: [
      [[126.2,37.8],[127.2,38.3],[128.4,38.6],[129.1,37.6],[129.5,36.1],[129.3,35.1],[128.4,34.8],[127.4,34.6],[126.4,34.4],[126.1,35.2],[126.5,36.0],[126.2,36.9],[126.6,37.4]],
      [[126.16,33.36],[126.55,33.54],[126.95,33.48],[126.82,33.24],[126.30,33.22]]
    ],
    india: [
      [[73.8,34.8],[77.8,35.5],[79.2,32.5],[78.8,30.4],[81.0,28.8],[84.5,27.4],[88.2,27.8],[91.8,27.6],[96.5,28.4],[95.0,25.5],[93.0,22.2],[91.4,24.2],[88.8,22.0],[86.5,20.5],[84.5,18.8],[80.5,15.8],[80.2,12.5],[79.0,9.6],[77.5,8.1],[76.2,10.2],[74.8,13.2],[73.0,17.5],[72.7,20.5],[70.0,21.0],[68.6,23.5],[70.5,26.8],[73.5,29.8],[74.5,32.5]]
    ],
    canada: [
      [[-141.0,69.6],[-133.0,69.5],[-120.0,69.5],[-105.0,68.5],[-94.0,68.5],[-82.0,66.0],[-78.0,62.5],[-78.5,55.0],[-82.0,52.0],[-89.0,56.5],[-94.5,59.0],[-94.0,63.0],[-80.0,63.5],[-66.0,61.5],[-64.0,58.0],[-56.0,52.5],[-60.0,50.0],[-65.5,48.5],[-60.0,46.0],[-66.0,44.0],[-67.5,47.3],[-71.5,45.0],[-75.0,45.0],[-79.0,43.2],[-83.0,42.3],[-84.5,46.5],[-90.0,48.0],[-95.2,49.0],[-117.0,49.0],[-123.0,49.0],[-128.0,52.0],[-130.5,55.0],[-139.0,60.0],[-141.0,60.2]],
      [[-59.2,47.8],[-55.5,51.5],[-52.8,47.5],[-55.5,46.8],[-58.5,47.6]],
      [[-128.0,50.8],[-124.5,49.8],[-123.3,48.4],[-125.8,49.0]]
    ],
    australia: [
      [[114.0,-22.0],[119.5,-20.0],[122.2,-17.8],[125.5,-14.0],[129.0,-14.8],[131.0,-12.0],[136.5,-12.3],[136.0,-15.5],[141.0,-17.5],[142.5,-10.8],[145.5,-15.5],[149.5,-21.0],[153.5,-26.5],[153.2,-31.5],[151.0,-34.5],[149.8,-37.5],[145.0,-38.5],[140.0,-37.5],[138.0,-35.0],[135.5,-34.5],[131.0,-31.8],[124.0,-33.5],[118.0,-35.0],[115.0,-34.2],[114.5,-29.0],[113.5,-25.5]],
      [[144.8,-40.8],[148.2,-40.8],[147.8,-43.2],[146.0,-43.5],[144.8,-42.0]]
    ],
    brazil: [
      [[-60.5,4.8],[-51.5,1.8],[-48.0,-0.8],[-41.5,-2.8],[-35.0,-5.8],[-34.8,-8.8],[-38.5,-13.0],[-39.0,-18.0],[-41.0,-22.8],[-44.5,-23.2],[-48.5,-26.5],[-49.8,-29.8],[-53.4,-33.7],[-57.5,-30.2],[-54.5,-25.5],[-58.0,-20.5],[-60.0,-16.5],[-65.4,-11.5],[-70.0,-9.8],[-73.8,-7.5],[-70.0,-4.2],[-67.0,1.5],[-64.0,3.5]]
    ],
    spain: [
      [[-9.2,43.0],[-6.0,43.6],[-1.8,43.4],[0.5,42.7],[3.2,42.4],[1.8,41.2],[0.5,40.5],[-0.4,39.4],[0.2,38.6],[-0.8,37.6],[-2.0,36.8],[-4.5,36.6],[-5.6,36.0],[-7.4,37.2],[-7.2,39.2],[-6.8,40.3],[-6.6,41.8],[-8.9,41.9]],
      [[2.4,39.6],[3.4,39.9],[3.2,39.3],[2.5,39.4]]
    ],
    mexico: [
      [[-117.1,32.5],[-114.8,32.7],[-111.0,31.3],[-106.5,31.8],[-103.5,29.0],[-99.5,27.5],[-97.2,26.0],[-97.8,22.2],[-96.0,19.1],[-93.8,18.2],[-90.5,19.8],[-89.6,21.4],[-86.8,21.5],[-87.6,18.5],[-89.2,17.8],[-90.5,17.8],[-92.2,14.6],[-95.5,16.1],[-99.8,16.8],[-104.2,19.0],[-105.6,20.5],[-106.5,23.2],[-109.5,26.0],[-112.2,29.2],[-114.5,31.5],[-114.6,28.0],[-110.0,23.0],[-111.5,24.5],[-115.2,28.5]]
    ],
    turkey: [
      [[26.4,41.9],[28.9,41.2],[31.8,41.6],[35.2,42.0],[38.4,41.0],[41.5,41.5],[44.5,39.8],[44.2,37.3],[41.2,37.1],[37.2,36.8],[36.1,36.0],[34.0,36.6],[32.0,36.5],[30.0,36.3],[27.2,37.0],[26.8,39.5],[26.1,40.2],[27.4,40.9],[26.3,41.0]]
    ],
    ukraine: [
      [[22.2,48.5],[24.0,51.5],[28.5,51.6],[32.0,52.3],[35.5,50.8],[38.8,49.8],[40.2,48.5],[38.2,47.1],[35.2,46.2],[33.5,46.2],[36.5,45.3],[34.0,44.4],[32.6,45.4],[33.5,46.1],[31.2,46.6],[29.5,45.3],[28.6,46.6],[26.8,48.4],[25.0,47.8],[23.0,48.0]]
    ],
    poland: [
      [[14.2,53.9],[16.8,54.4],[18.8,54.7],[20.0,54.4],[22.8,54.3],[23.8,53.0],[23.6,51.6],[24.1,50.5],[22.8,49.0],[20.0,49.2],[18.8,49.6],[17.0,50.3],[14.8,51.0],[14.6,52.5]]
    ],
    egypt: [
      [[25.0,31.6],[27.2,31.3],[29.8,31.2],[31.8,31.5],[34.2,31.2],[34.9,29.5],[34.2,27.8],[32.8,29.9],[33.6,27.5],[35.5,24.2],[36.8,22.0],[31.5,22.0],[25.0,22.0],[25.0,27.0]]
    ]
  };

  /* ============================================================================
   * 4. FIFTEEN SINGLE-COUNTRY CITY-BASED CAMPAIGNS (Zero Duplicates!)
   *    Regions: 'asia' | 'europe' | 'americas_oceania'
   *    Projection: 'mercator' | 'albers'
   * ============================================================================ */
  const COUNTRY_MAPS = [
    // 1. 🇹🇼 台灣 (18 縣市，官方真實縣市界)
    {
      id: 'taiwan',
      flag: '🇹🇼',
      name: '台灣',
      region: 'asia',
      tierLabel: '經典',
      cityCountLabel: '18 縣市',
      subtitle: '官方真實縣市界・南北東四雄統一戰',
      type: 'taiwan_atlas',
      worldIso: '158',
      fallbackKey: 'taiwan',
      projection: 'mercator',
      graticuleStep: 1,
      viewport: { lonMin: 119.25, lonMax: 122.25, latMin: 21.78, latMax: 25.42 },
      aiBaseInterval: 2.15,
      enemies: ['amber_gold', 'coral_red', 'emerald_mint'],
      cityStarts: {
        '台北': { owner: 'player', troops: 30, capital: true },
        '新北': { owner: 'player', troops: 18 },
        '台中': { owner: 'amber_gold', troops: 28, capital: true },
        '高雄': { owner: 'coral_red', troops: 30, capital: true, port: true },
        '屏東': { owner: 'coral_red', troops: 14 },
        '花蓮': { owner: 'emerald_mint', troops: 24, fortress: true },
        '基隆': { troops: 8, port: true },
        '桃園': { troops: 11 },
        '新竹': { troops: 10 },
        '苗栗': { troops: 9 },
        '彰化': { troops: 10 },
        '南投': { troops: 13, fortress: true },
        '雲林': { troops: 9 },
        '嘉義': { troops: 10 },
        '台南': { troops: 14 },
        '台東': { troops: 10 },
        '宜蘭': { troops: 10 },
        '澎湖': { troops: 8, port: true }
      },
      cities: [
        { name: '台北', lon: 121.55, lat: 25.06, capital: true, owner: 'player', troops: 30 },
        { name: '基隆', lon: 121.74, lat: 25.13, port: true, troops: 8 },
        { name: '新北', lon: 121.48, lat: 24.92, owner: 'player', troops: 18 },
        { name: '桃園', lon: 121.24, lat: 24.94, troops: 11 },
        { name: '新竹', lon: 121.05, lat: 24.74, troops: 10 },
        { name: '宜蘭', lon: 121.70, lat: 24.66, troops: 10 },
        { name: '苗栗', lon: 120.84, lat: 24.51, troops: 9 },
        { name: '台中', lon: 120.76, lat: 24.22, capital: true, owner: 'amber_gold', troops: 28 },
        { name: '彰化', lon: 120.51, lat: 23.98, troops: 10 },
        { name: '南投', lon: 120.94, lat: 23.86, fortress: true, troops: 13 },
        { name: '雲林', lon: 120.42, lat: 23.70, troops: 9 },
        { name: '嘉義', lon: 120.46, lat: 23.46, troops: 10 },
        { name: '台南', lon: 120.28, lat: 23.12, troops: 14 },
        { name: '高雄', lon: 120.42, lat: 22.74, capital: true, port: true, owner: 'coral_red', troops: 30 },
        { name: '屏東', lon: 120.62, lat: 22.46, owner: 'coral_red', troops: 14 },
        { name: '花蓮', lon: 121.46, lat: 23.78, fortress: true, owner: 'emerald_mint', troops: 24 },
        { name: '台東', lon: 121.08, lat: 22.84, troops: 10 },
        { name: '澎湖', lon: 119.58, lat: 23.57, port: true, troops: 8 }
      ],
      seaLanes: [
        ['澎湖', '雲林'],
        ['澎湖', '嘉義'],
        ['澎湖', '台南'],
        ['澎湖', '高雄']
      ]
    },

    // 2. 🇺🇸 美國 (48 州大城，官方 48 州疆界，Albers 圓錐投影)
    {
      id: 'usa',
      flag: '🇺🇸',
      name: '美國',
      region: 'americas_oceania',
      tierLabel: '史詩',
      cityCountLabel: '48 州大城',
      subtitle: '官方 48 州真實疆界・八方爭霸超大型大圖',
      type: 'us_atlas',
      worldIso: '840',
      fallbackKey: 'usa',
      projection: 'albers',
      albers: { lon0: -96, lat0: 38, lat1: 29.5, lat2: 45.5 },
      graticuleStep: 10,
      viewport: { lonMin: -125.2, lonMax: -66.5, latMin: 24.2, latMax: 49.6 },
      aiBaseInterval: 1.95,
      enemies: ['coral_red', 'sapphire_indigo', 'amber_gold', 'emerald_mint', 'sakura_pink', 'lilac_purple', 'warm_orange'],
      cities: US_FALLBACK_CITIES,
      seaLanes: []
    },

    // 3. 🇨🇳 中國 (34 大都會，Albers 等積圓錐投影 + 華北華東川渝華南大混戰)
    {
      id: 'china',
      flag: '🇨🇳',
      name: '中國',
      region: 'asia',
      tierLabel: '史詩',
      cityCountLabel: '34 大都會',
      subtitle: '神州大地七強逐鹿・從塞北高原到南海瓊州',
      type: 'world_voronoi',
      worldIso: '156',
      fallbackKey: 'china',
      projection: 'albers',
      albers: { lon0: 104, lat0: 35, lat1: 25, lat2: 47 },
      graticuleStep: 10,
      viewport: { lonMin: 73.2, lonMax: 135.4, latMin: 17.8, latMax: 53.8 },
      aiBaseInterval: 1.95,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo', 'lilac_purple', 'warm_orange'],
      cities: [
        { name: '上海', lon: 121.25, lat: 31.22, capital: true, port: true, owner: 'player', troops: 34 },
        { name: '杭州', lon: 120.15, lat: 29.85, owner: 'player', troops: 18 },
        { name: '南京', lon: 118.80, lat: 32.15, troops: 14 },
        { name: '合肥', lon: 117.15, lat: 31.70, troops: 11 },
        { name: '北京', lon: 116.40, lat: 39.95, capital: true, owner: 'coral_red', troops: 34 },
        { name: '天津', lon: 117.45, lat: 38.95, owner: 'coral_red', troops: 16 },
        { name: '石家莊', lon: 114.50, lat: 37.95, troops: 12 },
        { name: '太原', lon: 112.40, lat: 37.85, fortress: true, troops: 13 },
        { name: '濟南', lon: 117.10, lat: 36.60, troops: 12 },
        { name: '青島', lon: 120.30, lat: 36.25, port: true, troops: 12 },
        { name: '鄭州', lon: 113.65, lat: 34.75, troops: 14 },
        { name: '武漢', lon: 114.30, lat: 30.60, capital: true, troops: 18 },
        { name: '長沙', lon: 112.85, lat: 28.10, troops: 12 },
        { name: '南昌', lon: 115.85, lat: 28.55, troops: 11 },
        { name: '福州', lon: 119.20, lat: 26.20, troops: 11 },
        { name: '廈門', lon: 118.00, lat: 24.55, port: true, troops: 10 },
        { name: '廣州', lon: 113.35, lat: 23.35, capital: true, port: true, owner: 'emerald_mint', troops: 32 },
        { name: '深圳', lon: 114.50, lat: 22.85, owner: 'emerald_mint', troops: 16 },
        { name: '南寧', lon: 108.35, lat: 22.90, troops: 12 },
        { name: '海口', lon: 109.85, lat: 19.35, port: true, troops: 10 },
        { name: '成都', lon: 104.05, lat: 30.65, capital: true, owner: 'amber_gold', troops: 32 },
        { name: '重慶', lon: 106.85, lat: 29.75, fortress: true, owner: 'amber_gold', troops: 18 },
        { name: '貴陽', lon: 106.70, lat: 26.60, troops: 11 },
        { name: '昆明', lon: 102.40, lat: 25.05, troops: 13 },
        { name: '西安', lon: 108.95, lat: 34.35, fortress: true, troops: 16 },
        { name: '蘭州', lon: 103.65, lat: 36.15, troops: 12 },
        { name: '呼和浩特', lon: 111.65, lat: 41.20, troops: 12 },
        { name: '瀋陽', lon: 123.45, lat: 41.80, owner: 'sapphire_indigo', troops: 28 },
        { name: '長春', lon: 125.45, lat: 43.95, owner: 'sapphire_indigo', troops: 16 },
        { name: '哈爾濱', lon: 127.60, lat: 46.85, fortress: true, troops: 15 },
        { name: '西寧', lon: 98.80, lat: 36.20, troops: 10 },
        { name: '拉薩', lon: 90.80, lat: 30.20, fortress: true, owner: 'lilac_purple', troops: 24 },
        { name: '烏魯木齊', lon: 87.60, lat: 43.80, owner: 'warm_orange', troops: 28 },
        { name: '喀什', lon: 78.20, lat: 39.20, owner: 'warm_orange', troops: 15 }
      ],
      seaLanes: [
        ['海口', '廣州'],
        ['海口', '南寧']
      ]
    },

    // 4. 🇯🇵 日本 (25 大都市，四島與沖繩跨海聯動)
    {
      id: 'japan',
      flag: '🇯🇵',
      name: '日本',
      region: 'asia',
      tierLabel: '大型',
      cityCountLabel: '25 大都市',
      subtitle: '北海道至九州四島聯動・戰國列島大統一',
      type: 'world_voronoi',
      worldIso: '392',
      fallbackKey: 'japan',
      projection: 'mercator',
      graticuleStep: 4,
      viewport: { lonMin: 128.5, lonMax: 146.2, latMin: 30.2, latMax: 45.8 },
      aiBaseInterval: 2.0,
      enemies: ['coral_red', 'amber_gold', 'sakura_pink', 'emerald_mint', 'sapphire_indigo'],
      cities: [
        { name: '札幌', lon: 141.35, lat: 43.06, capital: true, owner: 'sapphire_indigo', troops: 30 },
        { name: '旭川', lon: 142.85, lat: 43.85, owner: 'sapphire_indigo', troops: 16 },
        { name: '釧路', lon: 144.35, lat: 43.10, troops: 10 },
        { name: '函館', lon: 140.73, lat: 41.80, port: true, troops: 10 },
        { name: '青森', lon: 140.75, lat: 40.76, port: true, troops: 10 },
        { name: '秋田', lon: 140.15, lat: 39.68, troops: 10 },
        { name: '仙台', lon: 140.88, lat: 38.26, fortress: true, owner: 'emerald_mint', troops: 26 },
        { name: '新潟', lon: 139.04, lat: 37.80, troops: 11 },
        { name: '長野', lon: 138.18, lat: 36.56, fortress: true, troops: 13 },
        { name: '金澤', lon: 136.66, lat: 36.56, troops: 10 },
        { name: '東京', lon: 139.69, lat: 35.80, capital: true, owner: 'player', troops: 34 },
        { name: '橫濱', lon: 139.42, lat: 35.38, port: true, owner: 'player', troops: 18 },
        { name: '千葉', lon: 140.32, lat: 35.56, troops: 10 },
        { name: '靜岡', lon: 138.38, lat: 35.02, troops: 10 },
        { name: '名古屋', lon: 136.91, lat: 35.18, owner: 'amber_gold', troops: 28 },
        { name: '京都', lon: 135.76, lat: 35.18, troops: 13 },
        { name: '大阪', lon: 135.55, lat: 34.56, capital: true, port: true, owner: 'sakura_pink', troops: 30 },
        { name: '神戶', lon: 134.96, lat: 34.86, owner: 'sakura_pink', troops: 14 },
        { name: '鳥取', lon: 133.90, lat: 35.42, troops: 9 },
        { name: '岡山', lon: 133.92, lat: 34.72, troops: 10 },
        { name: '廣島', lon: 132.46, lat: 34.42, port: true, troops: 12 },
        { name: '高松', lon: 134.04, lat: 34.14, port: true, troops: 10 },
        { name: '松山', lon: 132.85, lat: 33.66, port: true, troops: 10 },
        { name: '福岡', lon: 130.45, lat: 33.48, capital: true, port: true, owner: 'coral_red', troops: 30 },
        { name: '鹿兒島', lon: 130.65, lat: 31.78, owner: 'coral_red', troops: 16 }
      ],
      seaLanes: [
        ['函館', '青森'],
        ['高松', '岡山'],
        ['高松', '大阪'],
        ['松山', '廣島'],
        ['福岡', '廣島']
      ]
    },

    // 5. 🇬🇧 英國 (20 大城市，英格蘭、威爾斯、蘇格蘭與北愛)
    {
      id: 'uk',
      flag: '🇬🇧',
      name: '英國',
      region: 'europe',
      tierLabel: '標準',
      cityCountLabel: '20 大城市',
      subtitle: '不列顛四境爭鋒・倫敦愛丁堡與北愛渡海戰',
      type: 'world_voronoi',
      worldIso: '826',
      fallbackKey: 'uk',
      projection: 'mercator',
      graticuleStep: 2,
      viewport: { lonMin: -8.5, lonMax: 2.0, latMin: 49.8, latMax: 59.0 },
      aiBaseInterval: 2.05,
      enemies: ['coral_red', 'sapphire_indigo', 'emerald_mint', 'amber_gold'],
      cities: [
        { name: '倫敦', lon: -0.12, lat: 51.52, capital: true, owner: 'player', troops: 32 },
        { name: '布萊頓', lon: 0.18, lat: 51.02, owner: 'player', troops: 16 },
        { name: '南安普敦', lon: -1.42, lat: 51.05, port: true, troops: 10 },
        { name: '布里斯托', lon: -2.55, lat: 51.45, troops: 11 },
        { name: '普利茅斯', lon: -4.15, lat: 50.55, port: true, troops: 10 },
        { name: '牛津', lon: -1.25, lat: 51.85, troops: 11 },
        { name: '劍橋', lon: 0.15, lat: 52.22, troops: 10 },
        { name: '諾里奇', lon: 1.25, lat: 52.68, troops: 10 },
        { name: '伯明罕', lon: -1.85, lat: 52.48, capital: true, troops: 16 },
        { name: '諾丁漢', lon: -0.95, lat: 53.05, troops: 10 },
        { name: '卡地夫', lon: -3.55, lat: 52.10, fortress: true, owner: 'emerald_mint', troops: 26 },
        { name: '曼徹斯特', lon: -2.25, lat: 53.52, owner: 'coral_red', troops: 28 },
        { name: '利物浦', lon: -2.95, lat: 53.35, port: true, troops: 11 },
        { name: '里茲', lon: -1.35, lat: 53.95, owner: 'coral_red', troops: 16 },
        { name: '紐卡索', lon: -1.75, lat: 55.02, fortress: true, troops: 12 },
        { name: '愛丁堡', lon: -3.15, lat: 55.88, capital: true, owner: 'sapphire_indigo', troops: 28 },
        { name: '格拉斯哥', lon: -4.45, lat: 55.82, port: true, owner: 'sapphire_indigo', troops: 16 },
        { name: '亞伯丁', lon: -2.35, lat: 57.15, troops: 12 },
        { name: '因弗內斯', lon: -4.45, lat: 57.55, fortress: true, troops: 11 },
        { name: '貝爾法斯特', lon: -6.55, lat: 54.65, port: true, owner: 'amber_gold', troops: 26 }
      ],
      seaLanes: [
        ['貝爾法斯特', '格拉斯哥'],
        ['貝爾法斯特', '利物浦'],
        ['貝爾法斯特', '卡地夫']
      ]
    },

    // 6. 🇫🇷 法國 (22 大城市，六角法蘭西與科西嘉島)
    {
      id: 'france',
      flag: '🇫🇷',
      name: '法國',
      region: 'europe',
      tierLabel: '標準',
      cityCountLabel: '22 大城市',
      subtitle: '六角法蘭西與科西嘉島・巴黎爭霸戰',
      type: 'world_voronoi',
      worldIso: '250',
      fallbackKey: 'france',
      projection: 'mercator',
      graticuleStep: 3,
      viewport: { lonMin: -5.3, lonMax: 9.8, latMin: 41.2, latMax: 51.3 },
      aiBaseInterval: 2.05,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo'],
      cities: [
        { name: '巴黎', lon: 2.35, lat: 48.85, capital: true, owner: 'player', troops: 32 },
        { name: '里爾', lon: 3.06, lat: 50.52, owner: 'sapphire_indigo', troops: 24 },
        { name: '盧昂', lon: 1.09, lat: 49.44, owner: 'player', troops: 16 },
        { name: '漢斯', lon: 4.10, lat: 49.25, troops: 11 },
        { name: '布雷斯特', lon: -4.15, lat: 48.35, port: true, troops: 10 },
        { name: '雷恩', lon: -1.68, lat: 48.11, troops: 11 },
        { name: '南特', lon: -1.55, lat: 47.22, troops: 11 },
        { name: '奧爾良', lon: 1.90, lat: 47.82, troops: 11 },
        { name: '史特拉斯堡', lon: 7.45, lat: 48.45, fortress: true, owner: 'amber_gold', troops: 28 },
        { name: '梅斯', lon: 5.95, lat: 49.10, owner: 'amber_gold', troops: 15 },
        { name: '第戎', lon: 5.04, lat: 47.32, troops: 12 },
        { name: '波爾多', lon: -0.58, lat: 44.84, port: true, owner: 'coral_red', troops: 28 },
        { name: '利摩日', lon: 1.26, lat: 45.83, troops: 10 },
        { name: '克萊蒙費朗', lon: 3.08, lat: 45.78, fortress: true, troops: 12 },
        { name: '里昂', lon: 4.84, lat: 45.76, capital: true, troops: 17 },
        { name: '格勒諾布爾', lon: 5.95, lat: 45.18, fortress: true, troops: 11 },
        { name: '土魯斯', lon: 1.44, lat: 43.60, owner: 'coral_red', troops: 16 },
        { name: '比亞里茨', lon: -1.25, lat: 43.45, troops: 10 },
        { name: '蒙佩利爾', lon: 3.88, lat: 43.65, troops: 10 },
        { name: '馬賽', lon: 5.45, lat: 43.42, port: true, owner: 'emerald_mint', troops: 28 },
        { name: '尼斯', lon: 7.12, lat: 43.82, port: true, owner: 'emerald_mint', troops: 15 },
        { name: '阿雅克肖', lon: 9.05, lat: 42.15, port: true, troops: 10 }
      ],
      seaLanes: [
        ['阿雅克肖', '尼斯'],
        ['阿雅克肖', '馬賽']
      ]
    },

    // 7. 🇷🇺 俄羅斯 (30 大城市橫跨歐亞，Albers 圓錐投影 + 跨換日線展開！)
    {
      id: 'russia',
      flag: '🇷🇺',
      name: '俄羅斯',
      region: 'europe',
      tierLabel: '史詩',
      cityCountLabel: '30 大城市',
      subtitle: '橫跨歐亞十一時區・莫斯科至遠東極地征途',
      type: 'world_voronoi',
      worldIso: '643',
      fallbackKey: 'russia',
      projection: 'albers',
      albers: { lon0: 100, lat0: 62, lat1: 52, lat2: 72 },
      unwrapEast: true, // Maps lon < 0 (Chukotka -179..-169) -> 181..191!
      graticuleStep: 15,
      viewport: { lonMin: 26.0, lonMax: 191.0, latMin: 41.2, latMax: 77.8 },
      aiBaseInterval: 1.95,
      enemies: ['coral_red', 'amber_gold', 'sapphire_indigo', 'emerald_mint', 'lilac_purple', 'crimson_wine'],
      cities: [
        { name: '莫斯科', lon: 37.62, lat: 55.75, capital: true, owner: 'player', troops: 36 },
        { name: '聖彼得堡', lon: 30.35, lat: 59.95, port: true, owner: 'player', troops: 22 },
        { name: '莫曼斯克', lon: 34.50, lat: 68.50, port: true, troops: 11 },
        { name: '阿爾漢格爾斯克', lon: 42.50, lat: 64.50, troops: 11 },
        { name: '沃羅涅日', lon: 39.20, lat: 51.70, troops: 12 },
        { name: '羅斯托夫', lon: 40.50, lat: 47.40, troops: 13 },
        { name: '索契', lon: 42.50, lat: 44.20, fortress: true, troops: 12 },
        { name: '伏爾加格勒', lon: 44.50, lat: 48.75, fortress: true, troops: 15 },
        { name: '下諾夫哥羅德', lon: 44.00, lat: 56.30, troops: 12 },
        { name: '喀山', lon: 49.20, lat: 55.80, owner: 'coral_red', troops: 28 },
        { name: '薩馬拉', lon: 50.20, lat: 53.20, owner: 'coral_red', troops: 16 },
        { name: '烏法', lon: 56.00, lat: 54.70, troops: 12 },
        { name: '彼爾姆', lon: 56.30, lat: 58.60, troops: 11 },
        { name: '沃爾庫塔', lon: 62.00, lat: 67.00, troops: 10 },
        { name: '葉卡捷琳堡', lon: 61.00, lat: 56.85, capital: true, fortress: true, owner: 'amber_gold', troops: 32 },
        { name: '車里雅賓斯克', lon: 61.50, lat: 54.80, owner: 'amber_gold', troops: 16 },
        { name: '秋明', lon: 66.50, lat: 57.50, troops: 12 },
        { name: '蘇爾古特', lon: 73.40, lat: 62.50, troops: 12 },
        { name: '鄂木斯克', lon: 73.40, lat: 55.00, troops: 13 },
        { name: '新西伯利亞', lon: 83.00, lat: 55.05, capital: true, owner: 'sapphire_indigo', troops: 32 },
        { name: '克拉斯諾亞爾斯克', lon: 93.00, lat: 56.20, owner: 'sapphire_indigo', troops: 18 },
        { name: '諾里爾斯克', lon: 89.00, lat: 69.20, fortress: true, troops: 12 },
        { name: '伊爾庫茨克', lon: 104.30, lat: 52.80, owner: 'emerald_mint', troops: 28 },
        { name: '赤塔', lon: 114.50, lat: 52.50, owner: 'emerald_mint', troops: 15 },
        { name: '雅庫茨克', lon: 129.70, lat: 62.50, fortress: true, owner: 'lilac_purple', troops: 26 },
        { name: '提克西', lon: 126.00, lat: 71.00, troops: 10 },
        { name: '伯力', lon: 135.10, lat: 49.00, owner: 'crimson_wine', troops: 26 },
        { name: '海參崴', lon: 132.20, lat: 43.60, port: true, owner: 'crimson_wine', troops: 20 },
        { name: '馬加丹', lon: 150.80, lat: 60.50, owner: 'lilac_purple', troops: 16 },
        { name: '堪察加', lon: 159.00, lat: 54.50, port: true, troops: 12 }
      ],
      seaLanes: [
        ['堪察加', '馬加丹'],
        ['堪察加', '伯力']
      ]
    },

    // 8. 🇩🇪 德國 (20 大城市，柏林至慕尼黑萊茵走廊)
    {
      id: 'germany',
      flag: '🇩🇪',
      name: '德國',
      region: 'europe',
      tierLabel: '標準',
      cityCountLabel: '20 大城市',
      subtitle: '柏林慕尼黑萊茵工業區・德意志群雄會戰',
      type: 'world_voronoi',
      worldIso: '276',
      fallbackKey: 'germany',
      projection: 'mercator',
      graticuleStep: 2,
      viewport: { lonMin: 5.7, lonMax: 15.2, latMin: 47.2, latMax: 55.2 },
      aiBaseInterval: 2.0,
      enemies: ['coral_red', 'amber_gold', 'sapphire_indigo', 'lilac_purple'],
      cities: [
        { name: '柏林', lon: 13.40, lat: 52.52, capital: true, owner: 'player', troops: 32 },
        { name: '漢堡', lon: 10.00, lat: 53.55, port: true, owner: 'sapphire_indigo', troops: 28 },
        { name: '不來梅', lon: 8.55, lat: 53.15, owner: 'sapphire_indigo', troops: 15 },
        { name: '基爾', lon: 9.90, lat: 54.30, port: true, troops: 10 },
        { name: '羅斯托克', lon: 12.40, lat: 53.85, owner: 'player', troops: 16 },
        { name: '漢諾威', lon: 9.74, lat: 52.38, troops: 12 },
        { name: '馬德堡', lon: 11.63, lat: 52.12, troops: 11 },
        { name: '多特蒙德', lon: 7.55, lat: 51.65, owner: 'lilac_purple', troops: 26 },
        { name: '杜塞道夫', lon: 6.55, lat: 51.30, troops: 11 },
        { name: '科隆', lon: 7.05, lat: 50.80, owner: 'lilac_purple', troops: 16 },
        { name: '法蘭克福', lon: 8.85, lat: 50.35, capital: true, troops: 17 },
        { name: '薩爾布呂肯', lon: 7.15, lat: 49.45, fortress: true, troops: 10 },
        { name: '卡塞爾', lon: 9.55, lat: 51.25, troops: 11 },
        { name: '萊比錫', lon: 12.38, lat: 51.34, troops: 11 },
        { name: '德勒斯登', lon: 13.85, lat: 51.05, troops: 12 },
        { name: '埃爾福特', lon: 10.95, lat: 50.90, troops: 10 },
        { name: '司徒加特', lon: 9.20, lat: 48.78, owner: 'amber_gold', troops: 26 },
        { name: '紐倫堡', lon: 11.15, lat: 49.50, fortress: true, troops: 13 },
        { name: '慕尼黑', lon: 11.75, lat: 48.18, capital: true, owner: 'coral_red', troops: 30 },
        { name: '弗萊堡', lon: 8.15, lat: 48.02, owner: 'amber_gold', troops: 15 }
      ],
      seaLanes: []
    },

    // 9. 🇮🇹 義大利 (22 大城市，靴型半島與西西里薩丁尼亞)
    {
      id: 'italy',
      flag: '🇮🇹',
      name: '義大利',
      region: 'europe',
      tierLabel: '標準',
      cityCountLabel: '22 大城市',
      subtitle: '羅馬米蘭與西西里雙島・亞平寧決戰',
      type: 'world_voronoi',
      worldIso: '380',
      fallbackKey: 'italy',
      projection: 'mercator',
      graticuleStep: 3,
      viewport: { lonMin: 6.5, lonMax: 18.8, latMin: 36.5, latMax: 47.2 },
      aiBaseInterval: 2.05,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sakura_pink'],
      cities: [
        { name: '羅馬', lon: 12.60, lat: 41.92, capital: true, owner: 'player', troops: 32 },
        { name: '米蘭', lon: 9.25, lat: 45.55, capital: true, owner: 'coral_red', troops: 30 },
        { name: '杜林', lon: 7.75, lat: 45.05, fortress: true, owner: 'coral_red', troops: 16 },
        { name: '熱那亞', lon: 8.93, lat: 44.45, port: true, troops: 11 },
        { name: '威尼斯', lon: 12.25, lat: 45.65, port: true, owner: 'amber_gold', troops: 28 },
        { name: '第里雅斯特', lon: 13.35, lat: 46.15, owner: 'amber_gold', troops: 14 },
        { name: '維羅納', lon: 10.98, lat: 45.48, troops: 11 },
        { name: '波隆那', lon: 11.34, lat: 44.50, troops: 12 },
        { name: '佛羅倫斯', lon: 11.25, lat: 43.65, troops: 13 },
        { name: '佩魯賈', lon: 12.48, lat: 43.05, owner: 'player', troops: 15 },
        { name: '安科納', lon: 13.45, lat: 43.48, troops: 10 },
        { name: '佩斯卡拉', lon: 14.15, lat: 42.35, troops: 10 },
        { name: '拿坡里', lon: 14.45, lat: 40.95, port: true, troops: 15 },
        { name: '巴里', lon: 16.90, lat: 41.02, port: true, owner: 'emerald_mint', troops: 26 },
        { name: '塔蘭托', lon: 17.55, lat: 40.45, troops: 11 },
        { name: '波坦察', lon: 15.80, lat: 40.55, fortress: true, troops: 11 },
        { name: '雷焦卡拉布里亞', lon: 16.35, lat: 38.95, owner: 'emerald_mint', troops: 15 },
        { name: '巴勒莫', lon: 13.45, lat: 37.90, port: true, owner: 'sakura_pink', troops: 26 },
        { name: '卡塔尼亞', lon: 14.70, lat: 37.35, owner: 'sakura_pink', troops: 15 },
        { name: '梅西納', lon: 15.10, lat: 38.05, port: true, troops: 10 },
        { name: '卡利亞里', lon: 9.10, lat: 39.45, port: true, troops: 12 },
        { name: '薩薩里', lon: 8.95, lat: 40.65, port: true, troops: 10 }
      ],
      seaLanes: [
        ['梅西納', '雷焦卡拉布里亞'],
        ['巴勒莫', '拿坡里'],
        ['卡利亞里', '巴勒莫'],
        ['薩薩里', '羅馬'],
        ['薩薩里', '熱那亞']
      ]
    },

    // 10. 🇰🇷 韓國 (18 大城市，首爾釜山光州與濟州島跨海登陸)
    {
      id: 'korea',
      flag: '🇰🇷',
      name: '韓國',
      region: 'asia',
      tierLabel: '經典',
      cityCountLabel: '18 大城市',
      subtitle: '漢江至釜山港與濟州島・朝鮮半島南部大戰',
      type: 'world_voronoi',
      worldIso: '410',
      fallbackKey: 'korea',
      projection: 'mercator',
      graticuleStep: 2,
      viewport: { lonMin: 125.4, lonMax: 130.1, latMin: 33.0, latMax: 38.8 },
      aiBaseInterval: 2.05,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo'],
      cities: [
        { name: '首爾', lon: 127.00, lat: 37.56, capital: true, owner: 'player', troops: 30 },
        { name: '仁川', lon: 126.55, lat: 37.45, port: true, owner: 'player', troops: 16 },
        { name: '水原', lon: 127.08, lat: 37.18, troops: 11 },
        { name: '春川', lon: 127.78, lat: 37.90, fortress: true, troops: 11 },
        { name: '江陵', lon: 128.80, lat: 37.72, owner: 'sapphire_indigo', troops: 24 },
        { name: '原州', lon: 128.05, lat: 37.30, owner: 'sapphire_indigo', troops: 14 },
        { name: '天安', lon: 126.85, lat: 36.72, troops: 10 },
        { name: '清州', lon: 127.65, lat: 36.75, troops: 11 },
        { name: '大田', lon: 127.38, lat: 36.32, capital: true, troops: 15 },
        { name: '安東', lon: 128.75, lat: 36.60, fortress: true, troops: 12 },
        { name: '全州', lon: 127.12, lat: 35.78, troops: 11 },
        { name: '光州', lon: 126.85, lat: 35.15, owner: 'emerald_mint', troops: 26 },
        { name: '木浦', lon: 126.55, lat: 34.72, port: true, owner: 'emerald_mint', troops: 14 },
        { name: '麗水', lon: 127.65, lat: 34.92, port: true, troops: 10 },
        { name: '大邱', lon: 128.55, lat: 35.88, owner: 'amber_gold', troops: 28 },
        { name: '浦項', lon: 129.25, lat: 36.08, owner: 'amber_gold', troops: 14 },
        { name: '釜山', lon: 129.00, lat: 35.22, capital: true, port: true, owner: 'coral_red', troops: 30 },
        { name: '濟州', lon: 126.55, lat: 33.38, port: true, troops: 12 }
      ],
      seaLanes: [
        ['濟州', '木浦'],
        ['濟州', '麗水'],
        ['濟州', '釜山']
      ]
    },

    // 11. 🇮🇳 印度 (28 大城市，恆河平原至德干高原六雄爭霸)
    {
      id: 'india',
      flag: '🇮🇳',
      name: '印度',
      region: 'asia',
      tierLabel: '大型',
      cityCountLabel: '28 大城市',
      subtitle: '德里孟買班加羅爾・次大陸六強全面戰役',
      type: 'world_voronoi',
      worldIso: '356',
      fallbackKey: 'india',
      projection: 'mercator',
      graticuleStep: 6,
      viewport: { lonMin: 67.8, lonMax: 97.6, latMin: 7.5, latMax: 36.2 },
      aiBaseInterval: 1.98,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo', 'warm_orange'],
      cities: [
        { name: '新德里', lon: 77.22, lat: 28.62, capital: true, owner: 'player', troops: 34 },
        { name: '昌迪加爾', lon: 76.78, lat: 30.85, owner: 'player', troops: 18 },
        { name: '斯利那加', lon: 75.80, lat: 33.80, fortress: true, troops: 13 },
        { name: '齋浦爾', lon: 75.78, lat: 26.85, troops: 13 },
        { name: '焦特布爾', lon: 72.60, lat: 26.60, troops: 11 },
        { name: '勒克瑙', lon: 80.95, lat: 26.85, troops: 14 },
        { name: '坎普爾', lon: 79.40, lat: 26.40, troops: 12 },
        { name: '巴特那', lon: 85.15, lat: 25.60, troops: 12 },
        { name: '蘭契', lon: 85.30, lat: 23.35, troops: 11 },
        { name: '加爾各答', lon: 88.35, lat: 22.65, capital: true, port: true, owner: 'emerald_mint', troops: 32 },
        { name: '古瓦哈提', lon: 92.60, lat: 26.20, fortress: true, owner: 'emerald_mint', troops: 18 },
        { name: '布巴內什瓦爾', lon: 85.80, lat: 20.40, troops: 11 },
        { name: '賴布爾', lon: 81.80, lat: 21.30, troops: 11 },
        { name: '博帕爾', lon: 77.60, lat: 23.40, fortress: true, troops: 14 },
        { name: '印多爾', lon: 75.85, lat: 22.80, troops: 12 },
        { name: '阿默達巴德', lon: 72.55, lat: 23.10, owner: 'warm_orange', troops: 26 },
        { name: '拉傑果德', lon: 70.60, lat: 22.40, owner: 'warm_orange', troops: 15 },
        { name: '孟買', lon: 72.95, lat: 19.25, capital: true, port: true, owner: 'coral_red', troops: 34 },
        { name: '浦那', lon: 74.20, lat: 18.40, owner: 'coral_red', troops: 17 },
        { name: '那格浦爾', lon: 79.10, lat: 21.15, troops: 13 },
        { name: '海德拉巴', lon: 78.50, lat: 17.45, capital: true, owner: 'amber_gold', troops: 30 },
        { name: '維沙卡帕特南', lon: 82.80, lat: 17.85, port: true, troops: 11 },
        { name: '維傑亞瓦達', lon: 80.50, lat: 16.20, owner: 'amber_gold', troops: 15 },
        { name: '果阿', lon: 74.15, lat: 15.40, port: true, troops: 10 },
        { name: '班加羅爾', lon: 77.60, lat: 13.05, capital: true, owner: 'sapphire_indigo', troops: 32 },
        { name: '清奈', lon: 80.05, lat: 13.10, port: true, owner: 'sapphire_indigo', troops: 18 },
        { name: '馬杜賴', lon: 78.20, lat: 10.10, troops: 12 },
        { name: '科欽', lon: 76.40, lat: 10.20, port: true, troops: 11 }
      ],
      seaLanes: []
    },

    // 12. 🇨🇦 加拿大 (24 大城市，Albers 等積圓錐投影橫跨楓葉國)
    {
      id: 'canada',
      flag: '🇨🇦',
      name: '加拿大',
      region: 'americas_oceania',
      tierLabel: '大型',
      cityCountLabel: '24 大城市',
      subtitle: '多倫多溫哥華蒙特婁・北美楓葉大陸戰役',
      type: 'world_voronoi',
      worldIso: '124',
      fallbackKey: 'canada',
      projection: 'albers',
      albers: { lon0: -96, lat0: 58, lat1: 49, lat2: 68 },
      graticuleStep: 10,
      viewport: { lonMin: -141.5, lonMax: -52.2, latMin: 41.5, latMax: 74.5 },
      aiBaseInterval: 2.0,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo', 'lilac_purple', 'teal_cyan'],
      cities: [
        { name: '多倫多', lon: -79.40, lat: 43.80, capital: true, owner: 'player', troops: 34 },
        { name: '渥太華', lon: -75.70, lat: 45.45, owner: 'player', troops: 20 },
        { name: '倫敦(加)', lon: -81.30, lat: 43.00, troops: 11 },
        { name: '薩德伯里', lon: -81.00, lat: 46.80, troops: 11 },
        { name: '桑德貝', lon: -88.80, lat: 49.00, fortress: true, troops: 13 },
        { name: '蒙特婁', lon: -73.60, lat: 45.70, capital: true, owner: 'sapphire_indigo', troops: 32 },
        { name: '魁北克市', lon: -71.20, lat: 47.00, owner: 'sapphire_indigo', troops: 18 },
        { name: '希庫蒂米', lon: -71.00, lat: 51.20, troops: 11 },
        { name: '蒙克頓', lon: -65.40, lat: 46.60, troops: 11 },
        { name: '哈利法克斯', lon: -63.50, lat: 44.80, port: true, owner: 'teal_cyan', troops: 26 },
        { name: '聖約翰斯', lon: -54.50, lat: 48.20, port: true, owner: 'teal_cyan', troops: 16 },
        { name: '拉布拉多城', lon: -63.50, lat: 53.60, troops: 10 },
        { name: '溫尼伯', lon: -97.20, lat: 50.00, fortress: true, owner: 'amber_gold', troops: 28 },
        { name: '邱吉爾', lon: -94.20, lat: 58.00, troops: 10 },
        { name: '雷吉納', lon: -104.60, lat: 50.60, owner: 'amber_gold', troops: 15 },
        { name: '薩斯卡通', lon: -106.80, lat: 53.50, troops: 12 },
        { name: '卡加利', lon: -114.10, lat: 51.20, owner: 'coral_red', troops: 28 },
        { name: '艾德蒙頓', lon: -113.50, lat: 54.40, owner: 'coral_red', troops: 18 },
        { name: '溫哥華', lon: -122.80, lat: 49.40, capital: true, port: true, owner: 'emerald_mint', troops: 32 },
        { name: '維多利亞', lon: -125.40, lat: 49.40, port: true, owner: 'emerald_mint', troops: 15 },
        { name: '喬治王子城', lon: -123.50, lat: 54.40, fortress: true, troops: 13 },
        { name: '白馬市', lon: -135.00, lat: 61.50, troops: 11 },
        { name: '黃刀鎮', lon: -114.50, lat: 62.80, fortress: true, owner: 'lilac_purple', troops: 24 },
        { name: '伊魁特', lon: -72.00, lat: 63.50, port: true, troops: 12 }
      ],
      seaLanes: [
        ['聖約翰斯', '哈利法克斯'],
        ['聖約翰斯', '拉布拉多城'],
        ['維多利亞', '溫哥華'],
        ['伊魁特', '希庫蒂米'],
        ['伊魁特', '邱吉爾']
      ]
    },

    // 13. 🇦🇺 澳洲 (20 大城市，Albers 圓錐投影 + 塔斯馬尼亞跨海登陸)
    {
      id: 'australia',
      flag: '🇦🇺',
      name: '澳洲',
      region: 'americas_oceania',
      tierLabel: '標準',
      cityCountLabel: '20 大城市',
      subtitle: '雪梨墨爾本伯斯與塔斯馬尼亞・南方大陸爭霸',
      type: 'world_voronoi',
      worldIso: '036',
      fallbackKey: 'australia',
      projection: 'albers',
      albers: { lon0: 134, lat0: -26, lat1: -18, lat2: -36 },
      graticuleStep: 8,
      viewport: { lonMin: 112.5, lonMax: 154.5, latMin: -44.2, latMax: -10.2 },
      aiBaseInterval: 2.05,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo'],
      cities: [
        { name: '雪梨', lon: 150.80, lat: -33.75, capital: true, port: true, owner: 'player', troops: 32 },
        { name: '坎培拉', lon: 148.80, lat: -35.20, owner: 'player', troops: 18 },
        { name: '紐卡索(澳)', lon: 151.60, lat: -31.80, troops: 11 },
        { name: '布里斯本', lon: 152.20, lat: -27.40, capital: true, port: true, owner: 'coral_red', troops: 30 },
        { name: '黃金海岸', lon: 152.80, lat: -28.80, owner: 'coral_red', troops: 14 },
        { name: '羅克漢普頓', lon: 149.80, lat: -23.60, troops: 11 },
        { name: '湯斯維爾', lon: 146.50, lat: -19.50, troops: 11 },
        { name: '凱恩斯', lon: 145.00, lat: -16.20, port: true, troops: 10 },
        { name: '芒特艾薩', lon: 139.80, lat: -21.00, fortress: true, troops: 12 },
        { name: '墨爾本', lon: 144.90, lat: -37.60, capital: true, port: true, owner: 'sapphire_indigo', troops: 30 },
        { name: '米爾杜拉', lon: 142.80, lat: -34.20, troops: 11 },
        { name: '荷巴特', lon: 147.20, lat: -42.60, port: true, troops: 12 },
        { name: '朗塞斯頓', lon: 146.40, lat: -41.40, port: true, troops: 10 },
        { name: '阿德雷德', lon: 138.60, lat: -34.60, owner: 'amber_gold', troops: 26 },
        { name: '愛麗絲泉', lon: 133.80, lat: -23.70, fortress: true, troops: 15 },
        { name: '達爾文', lon: 131.20, lat: -12.80, port: true, owner: 'amber_gold', troops: 20 },
        { name: '布魯姆', lon: 122.80, lat: -18.20, troops: 11 },
        { name: '伯斯', lon: 116.20, lat: -31.80, capital: true, port: true, owner: 'emerald_mint', troops: 30 },
        { name: '傑拉爾頓', lon: 115.20, lat: -27.20, owner: 'emerald_mint', troops: 15 },
        { name: '卡爾古利', lon: 121.80, lat: -30.50, fortress: true, troops: 13 }
      ],
      seaLanes: [
        ['朗塞斯頓', '墨爾本'],
        ['荷巴特', '雪梨']
      ]
    },

    // 14. 🇧🇷 巴西 (26 大城市，亞馬遜雨林至里約聖保羅五雄爭霸)
    {
      id: 'brazil',
      flag: '🇧🇷',
      name: '巴西',
      region: 'americas_oceania',
      tierLabel: '大型',
      cityCountLabel: '26 大城市',
      subtitle: '聖保羅里約與亞馬遜雨林・森巴大陸全境大戰',
      type: 'world_voronoi',
      worldIso: '076',
      fallbackKey: 'brazil',
      projection: 'mercator',
      graticuleStep: 8,
      viewport: { lonMin: -74.5, lonMax: -34.2, latMin: -34.2, latMax: 5.8 },
      aiBaseInterval: 2.0,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo', 'warm_orange'],
      cities: [
        { name: '聖保羅', lon: -46.80, lat: -23.40, capital: true, owner: 'player', troops: 34 },
        { name: '里約熱內盧', lon: -43.30, lat: -22.70, port: true, owner: 'player', troops: 20 },
        { name: '貝洛奧里藏特', lon: -44.00, lat: -19.80, fortress: true, troops: 14 },
        { name: '維多利亞(巴)', lon: -40.50, lat: -20.10, port: true, troops: 10 },
        { name: '巴西利亞', lon: -47.90, lat: -15.80, capital: true, troops: 18 },
        { name: '戈亞尼亞', lon: -49.50, lat: -16.80, troops: 12 },
        { name: '古里提巴', lon: -49.50, lat: -25.40, troops: 12 },
        { name: '弗洛里亞諾波利斯', lon: -49.20, lat: -27.50, troops: 11 },
        { name: '阿雷格里港', lon: -51.50, lat: -30.20, owner: 'sapphire_indigo', troops: 28 },
        { name: '佩洛塔斯', lon: -53.20, lat: -31.80, owner: 'sapphire_indigo', troops: 15 },
        { name: '大坎普', lon: -54.60, lat: -20.50, troops: 12 },
        { name: '庫亞巴', lon: -56.00, lat: -15.40, fortress: true, owner: 'amber_gold', troops: 26 },
        { name: '帕爾馬斯', lon: -48.30, lat: -10.20, troops: 11 },
        { name: '薩爾瓦多', lon: -39.20, lat: -13.00, port: true, owner: 'coral_red', troops: 28 },
        { name: '勒西菲', lon: -35.80, lat: -8.20, port: true, owner: 'coral_red', troops: 18 },
        { name: '福塔雷薩', lon: -38.80, lat: -4.20, port: true, owner: 'warm_orange', troops: 26 },
        { name: '特雷西納', lon: -42.80, lat: -5.50, troops: 11 },
        { name: '聖路易斯', lon: -44.60, lat: -3.20, owner: 'warm_orange', troops: 15 },
        { name: '貝倫', lon: -48.80, lat: -1.80, port: true, troops: 14 },
        { name: '馬卡帕', lon: -51.40, lat: 0.80, troops: 10 },
        { name: '聖塔倫', lon: -55.00, lat: -3.00, troops: 11 },
        { name: '瑪瑙斯', lon: -60.50, lat: -3.20, capital: true, fortress: true, owner: 'emerald_mint', troops: 30 },
        { name: '博阿維斯塔', lon: -61.00, lat: 2.50, troops: 10 },
        { name: '韋柳港', lon: -63.80, lat: -9.20, owner: 'emerald_mint', troops: 16 },
        { name: '里約布蘭科', lon: -68.20, lat: -9.60, troops: 11 },
        { name: '塔巴廷加', lon: -68.50, lat: -4.40, troops: 10 }
      ],
      seaLanes: []
    },

    // 15. 🇪🇸 西班牙 (20 大城市，伊比利亞半島與巴利阿里群島)
    {
      id: 'spain',
      flag: '🇪🇸',
      name: '西班牙',
      region: 'europe',
      tierLabel: '標準',
      cityCountLabel: '20 大城市',
      subtitle: '馬德里巴塞隆納塞維亞・伊比利亞半島大統一',
      type: 'world_voronoi',
      worldIso: '724',
      fallbackKey: 'spain',
      projection: 'mercator',
      graticuleStep: 3,
      viewport: { lonMin: -9.6, lonMax: 4.4, latMin: 35.8, latMax: 44.0 },
      aiBaseInterval: 2.05,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo'],
      cities: [
        { name: '馬德里', lon: -3.70, lat: 40.42, capital: true, owner: 'player', troops: 32 },
        { name: '托雷多', lon: -3.95, lat: 39.65, owner: 'player', troops: 16 },
        { name: '瓦拉多利德', lon: -4.72, lat: 41.65, troops: 12 },
        { name: '薩拉曼卡', lon: -5.85, lat: 40.95, troops: 10 },
        { name: '巴達霍斯', lon: -6.40, lat: 38.90, troops: 11 },
        { name: '拉科魯尼亞', lon: -8.30, lat: 43.10, port: true, owner: 'sapphire_indigo', troops: 24 },
        { name: '維戈', lon: -8.35, lat: 42.20, owner: 'sapphire_indigo', troops: 14 },
        { name: '希洪', lon: -5.85, lat: 43.35, fortress: true, troops: 12 },
        { name: '畢爾包', lon: -2.90, lat: 43.20, port: true, owner: 'emerald_mint', troops: 26 },
        { name: '潘普洛納', lon: -1.65, lat: 42.75, fortress: true, owner: 'emerald_mint', troops: 14 },
        { name: '薩拉戈薩', lon: -0.90, lat: 41.65, troops: 14 },
        { name: '巴塞隆納', lon: 2.15, lat: 41.45, capital: true, port: true, owner: 'coral_red', troops: 32 },
        { name: '瓦倫西亞', lon: -0.45, lat: 39.48, port: true, owner: 'coral_red', troops: 17 },
        { name: '阿利坎特', lon: -0.60, lat: 38.40, troops: 11 },
        { name: '莫西亞', lon: -1.35, lat: 37.90, troops: 11 },
        { name: '阿爾巴塞特', lon: -2.00, lat: 39.00, troops: 11 },
        { name: '塞維亞', lon: -5.95, lat: 37.40, capital: true, owner: 'amber_gold', troops: 30 },
        { name: '哥多華', lon: -4.75, lat: 37.95, troops: 12 },
        { name: '馬拉加', lon: -4.40, lat: 36.75, port: true, owner: 'amber_gold', troops: 16 },
        { name: '帕爾馬', lon: 2.95, lat: 39.60, port: true, troops: 11 }
      ],
      seaLanes: [
        ['帕爾馬', '巴塞隆納'],
        ['帕爾馬', '瓦倫西亞'],
        ['帕爾馬', '阿利坎特']
      ]
    },

    // 16. 🇲🇽 墨西哥 (20 大城市，阿茲特克高原至猶加敦半島)
    {
      id: 'mexico',
      flag: '🇲🇽',
      name: '墨西哥',
      region: 'americas_oceania',
      tierLabel: '標準',
      cityCountLabel: '20 大城市',
      subtitle: '墨西哥城瓜達拉哈拉與猶加敦・仙人掌帝國大戰',
      type: 'world_voronoi',
      worldIso: '484',
      fallbackKey: 'mexico',
      projection: 'albers',
      albers: { lon0: -102, lat0: 23, lat1: 17, lat2: 29 },
      graticuleStep: 5,
      viewport: { lonMin: -117.6, lonMax: -86.4, latMin: 14.3, latMax: 32.9 },
      aiBaseInterval: 2.02,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo'],
      cities: [
        { name: '墨西哥城', lon: -99.13, lat: 19.43, capital: true, owner: 'player', troops: 32 },
        { name: '普埃布拉', lon: -98.10, lat: 18.80, owner: 'player', troops: 16 },
        { name: '克雷塔羅', lon: -100.40, lat: 20.65, troops: 12 },
        { name: '萊昂(墨)', lon: -101.65, lat: 21.15, troops: 11 },
        { name: '瓜達拉哈拉', lon: -103.35, lat: 20.65, capital: true, owner: 'amber_gold', troops: 28 },
        { name: '阿卡普科', lon: -99.85, lat: 17.20, port: true, troops: 11 },
        { name: '瓦哈卡', lon: -96.70, lat: 17.05, fortress: true, troops: 12 },
        { name: '韋拉克魯斯', lon: -96.15, lat: 19.20, port: true, troops: 12 },
        { name: '維亞埃爾莫薩', lon: -93.00, lat: 18.00, troops: 11 },
        { name: '梅里達', lon: -89.60, lat: 20.80, owner: 'emerald_mint', troops: 24 },
        { name: '坎昆', lon: -87.40, lat: 20.40, port: true, owner: 'emerald_mint', troops: 16 },
        { name: '聖路易斯波托西', lon: -100.90, lat: 22.30, troops: 12 },
        { name: '坦皮科', lon: -98.00, lat: 22.40, port: true, troops: 10 },
        { name: '蒙特雷', lon: -100.30, lat: 25.68, capital: true, owner: 'coral_red', troops: 30 },
        { name: '托雷翁', lon: -103.40, lat: 25.55, owner: 'coral_red', troops: 15 },
        { name: '杜蘭戈', lon: -104.70, lat: 24.05, fortress: true, troops: 12 },
        { name: '庫利亞坎', lon: -107.30, lat: 24.90, troops: 11 },
        { name: '契瓦瓦', lon: -106.10, lat: 28.65, fortress: true, owner: 'sapphire_indigo', troops: 26 },
        { name: '埃莫西約', lon: -110.95, lat: 29.10, owner: 'sapphire_indigo', troops: 16 },
        { name: '蒂華納', lon: -116.20, lat: 31.60, port: true, troops: 12 }
      ],
      seaLanes: [
        ['蒂華納', '庫利亞坎'],
        ['韋拉克魯斯', '梅里達']
      ]
    },

    // 17. 🇹🇷 土耳其 (20 大城市，安納托利亞高原與博斯普魯斯海峽)
    {
      id: 'turkey',
      flag: '🇹🇷',
      name: '土耳其',
      region: 'europe',
      tierLabel: '標準',
      cityCountLabel: '20 大城市',
      subtitle: '伊斯坦堡安卡拉與黑海地中海・歐亞橋頭堡之戰',
      type: 'world_voronoi',
      worldIso: '792',
      fallbackKey: 'turkey',
      projection: 'mercator',
      graticuleStep: 4,
      viewport: { lonMin: 25.6, lonMax: 45.0, latMin: 35.6, latMax: 42.4 },
      aiBaseInterval: 2.02,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo'],
      cities: [
        { name: '伊斯坦堡', lon: 29.00, lat: 41.05, capital: true, port: true, owner: 'player', troops: 32 },
        { name: '布爾薩', lon: 29.10, lat: 40.15, owner: 'player', troops: 16 },
        { name: '埃迪爾內', lon: 26.80, lat: 41.45, fortress: true, troops: 11 },
        { name: '伊茲密爾', lon: 27.35, lat: 38.45, port: true, owner: 'sapphire_indigo', troops: 26 },
        { name: '丹尼茲利', lon: 29.10, lat: 37.80, owner: 'sapphire_indigo', troops: 14 },
        { name: '安塔利亞', lon: 30.70, lat: 37.05, port: true, troops: 12 },
        { name: '埃斯基謝希爾', lon: 30.55, lat: 39.75, troops: 11 },
        { name: '宗古爾達克', lon: 32.00, lat: 41.25, troops: 10 },
        { name: '安卡拉', lon: 32.85, lat: 39.92, capital: true, fortress: true, troops: 18 },
        { name: '孔亞', lon: 32.60, lat: 37.90, troops: 13 },
        { name: '梅爾辛', lon: 34.40, lat: 36.85, port: true, troops: 11 },
        { name: '阿達納', lon: 35.50, lat: 37.20, owner: 'amber_gold', troops: 26 },
        { name: '開塞利', lon: 35.50, lat: 38.75, troops: 12 },
        { name: '薩姆松', lon: 36.30, lat: 41.10, port: true, troops: 11 },
        { name: '錫瓦斯', lon: 37.20, lat: 39.75, fortress: true, troops: 12 },
        { name: '加濟安泰普', lon: 37.40, lat: 37.15, owner: 'amber_gold', troops: 16 },
        { name: '馬拉蒂亞', lon: 38.50, lat: 38.40, troops: 11 },
        { name: '特拉布宗', lon: 39.75, lat: 40.85, port: true, owner: 'emerald_mint', troops: 24 },
        { name: '迪亞巴克爾', lon: 40.30, lat: 37.95, owner: 'coral_red', troops: 26 },
        { name: '凡城', lon: 43.20, lat: 38.55, fortress: true, owner: 'coral_red', troops: 16 }
      ],
      seaLanes: [
        ['伊斯坦堡', '薩姆松'],
        ['伊茲密爾', '安塔利亞']
      ]
    },

    // 18. 🇺🇦 烏克蘭 (20 大城市，第聶伯河谷與黑海草原)
    {
      id: 'ukraine',
      flag: '🇺🇦',
      name: '烏克蘭',
      region: 'europe',
      tierLabel: '標準',
      cityCountLabel: '20 大城市',
      subtitle: '基輔利維夫哈爾科夫與黑海・東歐大糧倉爭奪戰',
      type: 'world_voronoi',
      worldIso: '804',
      fallbackKey: 'ukraine',
      projection: 'mercator',
      graticuleStep: 4,
      viewport: { lonMin: 21.8, lonMax: 40.6, latMin: 44.2, latMax: 52.6 },
      aiBaseInterval: 2.02,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo'],
      cities: [
        { name: '基輔', lon: 30.52, lat: 50.45, capital: true, owner: 'player', troops: 32 },
        { name: '切爾尼戈夫', lon: 31.30, lat: 51.45, owner: 'player', troops: 16 },
        { name: '日托米爾', lon: 28.65, lat: 50.30, troops: 11 },
        { name: '里夫內', lon: 26.25, lat: 50.65, troops: 11 },
        { name: '利維夫', lon: 24.03, lat: 49.84, capital: true, owner: 'sapphire_indigo', troops: 28 },
        { name: '烏日霍羅德', lon: 22.80, lat: 48.55, fortress: true, owner: 'sapphire_indigo', troops: 15 },
        { name: '伊萬諾', lon: 24.80, lat: 48.85, troops: 11 },
        { name: '文尼察', lon: 28.48, lat: 49.23, troops: 12 },
        { name: '切爾卡瑟', lon: 32.05, lat: 49.40, troops: 11 },
        { name: '波爾塔瓦', lon: 34.55, lat: 49.60, troops: 12 },
        { name: '蘇梅', lon: 34.80, lat: 50.90, troops: 11 },
        { name: '哈爾科夫', lon: 36.25, lat: 50.00, capital: true, fortress: true, owner: 'coral_red', troops: 30 },
        { name: '盧甘斯克', lon: 39.20, lat: 48.75, owner: 'coral_red', troops: 16 },
        { name: '頓涅茨克', lon: 37.80, lat: 48.05, fortress: true, owner: 'amber_gold', troops: 26 },
        { name: '第聶伯羅', lon: 35.05, lat: 48.46, troops: 15 },
        { name: '札波羅熱', lon: 35.20, lat: 47.70, troops: 12 },
        { name: '克里維里赫', lon: 33.40, lat: 47.95, troops: 11 },
        { name: '赫爾松', lon: 32.65, lat: 46.75, port: true, troops: 11 },
        { name: '奧德薩', lon: 30.72, lat: 46.48, port: true, owner: 'emerald_mint', troops: 28 },
        { name: '辛菲羅波爾', lon: 34.10, lat: 45.10, port: true, owner: 'amber_gold', troops: 18 }
      ],
      seaLanes: [
        ['奧德薩', '辛菲羅波爾'],
        ['奧德薩', '赫爾松']
      ]
    },

    // 19. 🇵🇱 波蘭 (18 大城市，維斯瓦河平原與波羅的海)
    {
      id: 'poland',
      flag: '🇵🇱',
      name: '波蘭',
      region: 'europe',
      tierLabel: '經典',
      cityCountLabel: '18 大城市',
      subtitle: '華沙克拉科夫格但斯克・白鷹騎士團統一戰',
      type: 'world_voronoi',
      worldIso: '616',
      fallbackKey: 'poland',
      projection: 'mercator',
      graticuleStep: 2,
      viewport: { lonMin: 13.9, lonMax: 24.4, latMin: 48.8, latMax: 55.1 },
      aiBaseInterval: 2.05,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo'],
      cities: [
        { name: '華沙', lon: 21.01, lat: 52.23, capital: true, owner: 'player', troops: 30 },
        { name: '羅茲', lon: 19.45, lat: 51.76, owner: 'player', troops: 16 },
        { name: '比亞韋斯托克', lon: 23.16, lat: 53.13, troops: 11 },
        { name: '奧爾什丁', lon: 20.48, lat: 53.78, troops: 10 },
        { name: '格但斯克', lon: 18.65, lat: 54.30, port: true, owner: 'sapphire_indigo', troops: 26 },
        { name: '比得哥什', lon: 18.00, lat: 53.12, owner: 'sapphire_indigo', troops: 14 },
        { name: '什切青', lon: 14.80, lat: 53.43, port: true, troops: 12 },
        { name: '科沙林', lon: 16.20, lat: 54.15, troops: 10 },
        { name: '波茲南', lon: 16.93, lat: 52.41, fortress: true, owner: 'emerald_mint', troops: 26 },
        { name: '綠山城', lon: 15.50, lat: 51.94, owner: 'emerald_mint', troops: 14 },
        { name: '弗羅茨瓦夫', lon: 17.03, lat: 51.11, owner: 'amber_gold', troops: 26 },
        { name: '奧波萊', lon: 17.92, lat: 50.67, troops: 11 },
        { name: '卡托維茲', lon: 19.02, lat: 50.26, fortress: true, troops: 14 },
        { name: '克拉科夫', lon: 19.94, lat: 50.06, capital: true, owner: 'coral_red', troops: 28 },
        { name: '凱爾采', lon: 20.63, lat: 50.87, troops: 10 },
        { name: '盧布林', lon: 22.57, lat: 51.25, troops: 12 },
        { name: '熱舒夫', lon: 22.00, lat: 50.04, owner: 'coral_red', troops: 15 },
        { name: '拉多姆', lon: 21.15, lat: 51.40, troops: 10 }
      ],
      seaLanes: []
    },

    // 20. 🇪🇬 埃及 (18 大城市，尼羅河三角洲、西奈半島與紅海走廊)
    {
      id: 'egypt',
      flag: '🇪🇬',
      name: '埃及',
      region: 'africa_mideast',
      tierLabel: '經典',
      cityCountLabel: '18 大城市',
      subtitle: '開羅亞歷山大路克索與西奈・法老王尼羅河爭霸',
      type: 'world_voronoi',
      worldIso: '818',
      fallbackKey: 'egypt',
      projection: 'mercator',
      graticuleStep: 3,
      viewport: { lonMin: 24.6, lonMax: 37.2, latMin: 21.8, latMax: 31.9 },
      aiBaseInterval: 2.05,
      enemies: ['coral_red', 'amber_gold', 'emerald_mint', 'sapphire_indigo'],
      cities: [
        { name: '開羅', lon: 31.24, lat: 30.05, capital: true, owner: 'player', troops: 32 },
        { name: '吉薩', lon: 30.80, lat: 29.70, owner: 'player', troops: 16 },
        { name: '亞歷山大', lon: 29.92, lat: 31.15, capital: true, port: true, owner: 'sapphire_indigo', troops: 28 },
        { name: '馬特魯港', lon: 27.20, lat: 31.10, owner: 'sapphire_indigo', troops: 14 },
        { name: '錫瓦綠洲', lon: 25.70, lat: 29.10, fortress: true, troops: 11 },
        { name: '塞得港', lon: 32.30, lat: 31.15, port: true, troops: 12 },
        { name: '蘇伊士', lon: 32.55, lat: 29.95, port: true, fortress: true, troops: 14 },
        { name: '阿里什', lon: 33.80, lat: 31.05, owner: 'emerald_mint', troops: 22 },
        { name: '沙姆沙伊赫', lon: 34.10, lat: 28.20, port: true, owner: 'emerald_mint', troops: 16 },
        { name: '法尤姆', lon: 30.40, lat: 29.05, troops: 11 },
        { name: '明亞', lon: 30.75, lat: 28.10, troops: 12 },
        { name: '阿斯尤特', lon: 31.18, lat: 27.18, troops: 12 },
        { name: '洪加達', lon: 33.65, lat: 27.15, port: true, troops: 12 },
        { name: '法拉夫拉', lon: 27.95, lat: 27.05, troops: 10 },
        { name: '哈爾加', lon: 30.30, lat: 25.45, fortress: true, owner: 'amber_gold', troops: 24 },
        { name: '路克索', lon: 32.65, lat: 25.70, capital: true, owner: 'coral_red', troops: 28 },
        { name: '阿斯旺', lon: 32.90, lat: 24.08, owner: 'coral_red', troops: 16 },
        { name: '阿布辛貝', lon: 31.60, lat: 22.50, owner: 'amber_gold', troops: 15 }
      ],
      seaLanes: [
        ['沙姆沙伊赫', '洪加達'],
        ['蘇伊士', '沙姆沙伊赫']
      ]
    }
  ];

  // Dynamic Procedural Faction Generator for Unlimited Players (Seats 11..3492!)
  const EMBLEM_POOL = ['circle','vshield','crown','flower5','rook','lion','gear','eagle','anchor','star6'];
  const UNIT_POOL = ['dot','chevron','diamond','bird'];

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }

  function rgbHex(rgb) {
    return '#' + rgb.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
  }

  function getFaction(id) {
    if (FACTIONS[id]) return FACTIONS[id];
    const match = /^dyn_(\d+)$/.exec(String(id || ''));
    if (!match) return FACTIONS.neutral;
    const num = Number(match[1]);
    const hue = (num * 137.508 + 23) % 360;
    const darkRGB = hslToRgb(hue, 0.72, 0.50);
    const lightRGB = hslToRgb(hue, 0.72, 0.74);
    const emblemRGB = hslToRgb(hue, 0.78, 0.24);
    const f = {
      id,
      name: `勢力 #${num + 1}`,
      lightRGB,
      darkRGB,
      emblemColor: rgbHex(emblemRGB),
      emblem: EMBLEM_POOL[num % EMBLEM_POOL.length],
      unitShape: UNIT_POOL[num % UNIT_POOL.length],
      barColor: rgbHex(darkRGB)
    };
    FACTIONS[id] = f;
    return f;
  }

  global.STATE_IO_DATA = {
    FACTIONS,
    getFaction,
    US_STATE_CITIES,
    FALLBACK_COASTLINES,
    COUNTRY_MAPS
  };
})(window);
