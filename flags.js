/**
 * Crisp Offline Vector SVG Flag Library for all 20 Countries
 * Solves Windows Chrome/Edge emoji flag fallback (rendering "TW"/"US" text instead of flags).
 */
(function (global) {
  'use strict';

  const FLAG_SVGS = {
    // 🇹🇼 Taiwan (ROC)
    taiwan: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#FE0000"/>
      <rect width="15" height="10" fill="#000095"/>
      <g transform="translate(7.5,5)" fill="#FFFFFF">
        <polygon points="0,-3.8 0.7,-1.7 2.7,-2.7 1.7,-0.7 3.8,0 1.7,0.7 2.7,2.7 0.7,1.7 0,3.8 -0.7,1.7 -2.7,2.7 -1.7,0.7 -3.8,0 -1.7,-0.7 -2.7,-2.7 -0.7,-1.7"/>
        <circle r="1.95" fill="#000095"/>
        <circle r="1.55" fill="#FFFFFF"/>
      </g>
    </svg>`,

    // 🇺🇸 United States
    usa: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#B22234"/>
      <g fill="#FFFFFF">
        <rect y="1.54" width="30" height="1.54"/><rect y="4.62" width="30" height="1.54"/>
        <rect y="7.69" width="30" height="1.54"/><rect y="10.77" width="30" height="1.54"/>
        <rect y="13.85" width="30" height="1.54"/><rect y="16.92" width="30" height="1.54"/>
      </g>
      <rect width="12.6" height="10.77" fill="#3C3B6E"/>
      <g fill="#FFFFFF">
        <circle cx="2.1" cy="2.1" r="0.65"/><circle cx="4.9" cy="2.1" r="0.65"/><circle cx="7.7" cy="2.1" r="0.65"/><circle cx="10.5" cy="2.1" r="0.65"/>
        <circle cx="3.5" cy="4.2" r="0.65"/><circle cx="6.3" cy="4.2" r="0.65"/><circle cx="9.1" cy="4.2" r="0.65"/>
        <circle cx="2.1" cy="6.3" r="0.65"/><circle cx="4.9" cy="6.3" r="0.65"/><circle cx="7.7" cy="6.3" r="0.65"/><circle cx="10.5" cy="6.3" r="0.65"/>
        <circle cx="3.5" cy="8.4" r="0.65"/><circle cx="6.3" cy="8.4" r="0.65"/><circle cx="9.1" cy="8.4" r="0.65"/>
      </g>
    </svg>`,

    // 🇨🇳 China
    china: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#DE2910"/>
      <polygon fill="#FFDE00" points="5,2.2 5.7,4.3 7.9,4.3 6.1,5.6 6.8,7.7 5,6.4 3.2,7.7 3.9,5.6 2.1,4.3 4.3,4.3"/>
      <g fill="#FFDE00">
        <circle cx="10" cy="2.2" r="0.85"/><circle cx="11.8" cy="4.2" r="0.85"/>
        <circle cx="11.8" cy="6.8" r="0.85"/><circle cx="10" cy="8.8" r="0.85"/>
      </g>
    </svg>`,

    // 🇯🇵 Japan
    japan: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#FFFFFF"/>
      <circle cx="15" cy="10" r="5.6" fill="#BC002D"/>
    </svg>`,

    // 🇬🇧 United Kingdom
    uk: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#012169"/>
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" stroke-width="4"/>
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" stroke-width="1.8"/>
      <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" stroke-width="6"/>
      <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" stroke-width="3.6"/>
    </svg>`,

    // 🇫🇷 France
    france: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="10" height="20" fill="#002395"/>
      <rect x="10" width="10" height="20" fill="#FFFFFF"/>
      <rect x="20" width="10" height="20" fill="#ED2939"/>
    </svg>`,

    // 🇷🇺 Russia
    russia: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="6.67" fill="#FFFFFF"/>
      <rect y="6.67" width="30" height="6.67" fill="#0039A6"/>
      <rect y="13.33" width="30" height="6.67" fill="#D52B1E"/>
    </svg>`,

    // 🇩🇪 Germany
    germany: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="6.67" fill="#111111"/>
      <rect y="6.67" width="30" height="6.67" fill="#DD0000"/>
      <rect y="13.33" width="30" height="6.67" fill="#FFCE00"/>
    </svg>`,

    // 🇮🇹 Italy
    italy: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="10" height="20" fill="#009246"/>
      <rect x="10" width="10" height="20" fill="#FFFFFF"/>
      <rect x="20" width="10" height="20" fill="#CE2B37"/>
    </svg>`,

    // 🇰🇷 South Korea
    korea: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#FFFFFF"/>
      <circle cx="15" cy="10" r="4.6" fill="#CD2E3A"/>
      <path d="M10.4,10 A4.6,4.6 0 0,0 19.6,10 A2.3,2.3 0 0,0 15,10 A2.3,2.3 0 0,1 10.4,10 Z" fill="#0047A0"/>
      <g stroke="#111111" stroke-width="1.05" stroke-linecap="butt">
        <path d="M5,4.5 L8.2,2.4 M5.8,5.7 L9,3.6 M6.6,6.9 L9.8,4.8"/>
        <path d="M21.8,2.4 L25,4.5 M21,3.6 L24.2,5.7 M20.2,4.8 L23.4,6.9"/>
        <path d="M5,15.5 L8.2,17.6 M5.8,14.3 L9,16.4 M6.6,13.1 L9.8,15.2"/>
        <path d="M21.8,17.6 L25,15.5 M21,16.4 L24.2,14.3 M20.2,15.2 L23.4,13.1"/>
      </g>
    </svg>`,

    // 🇮🇳 India
    india: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="6.67" fill="#FF9933"/>
      <rect y="6.67" width="30" height="6.67" fill="#FFFFFF"/>
      <rect y="13.33" width="30" height="6.67" fill="#138808"/>
      <circle cx="15" cy="10" r="2.4" fill="none" stroke="#000080" stroke-width="0.7"/>
      <circle cx="15" cy="10" r="0.6" fill="#000080"/>
    </svg>`,

    // 🇨🇦 Canada
    canada: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="7.5" height="20" fill="#FF0000"/>
      <rect x="7.5" width="15" height="20" fill="#FFFFFF"/>
      <rect x="22.5" width="7.5" height="20" fill="#FF0000"/>
      <path fill="#FF0000" d="M15,4 L16.2,7.2 L18.6,6.4 L17.6,9.5 L20,10.2 L18.8,11.6 L19.4,13.2 L15.7,12.6 L15.7,16 L14.3,16 L14.3,12.6 L10.6,13.2 L11.2,11.6 L10,10.2 L12.4,9.5 L11.4,6.4 L13.8,7.2 Z"/>
    </svg>`,

    // 🇦🇺 Australia
    australia: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#012169"/>
      <g transform="scale(0.48)">
        <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" stroke-width="4.2"/>
        <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" stroke-width="1.9"/>
        <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" stroke-width="6.4"/>
        <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" stroke-width="3.8"/>
      </g>
      <g fill="#FFFFFF">
        <circle cx="7.2" cy="14.8" r="1.7"/>
        <circle cx="22.2" cy="4.2" r="1.05"/><circle cx="25.8" cy="8.4" r="1.0"/>
        <circle cx="19.6" cy="9.4" r="1.0"/><circle cx="22.4" cy="15.2" r="1.15"/>
        <circle cx="24.2" cy="11.4" r="0.65"/>
      </g>
    </svg>`,

    // 🇧🇷 Brazil
    brazil: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#009C3B"/>
      <polygon points="15,2.2 27.2,10 15,17.8 2.8,10" fill="#FFDF00"/>
      <circle cx="15" cy="10" r="4.5" fill="#002776"/>
      <path d="M10.7,9.2 Q15,7.6 19.3,10.6" fill="none" stroke="#FFFFFF" stroke-width="1.1"/>
    </svg>`,

    // 🇪🇸 Spain
    spain: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#AA151B"/>
      <rect y="5" width="30" height="10" fill="#F1BF00"/>
      <rect x="6.2" y="7.2" width="4.2" height="5.4" rx="1.2" fill="#AA151B" stroke="#854D0E" stroke-width="0.6"/>
      <rect x="7.1" y="8.2" width="2.4" height="3.2" fill="#F1BF00"/>
    </svg>`,

    // 🇲🇽 Mexico
    mexico: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="10" height="20" fill="#006847"/>
      <rect x="10" width="10" height="20" fill="#FFFFFF"/>
      <rect x="20" width="10" height="20" fill="#CE1126"/>
      <circle cx="15" cy="10" r="2.6" fill="#8B5A2B"/>
      <path d="M13,11.8 Q15,13.4 17,11.8" fill="none" stroke="#006847" stroke-width="1.1" stroke-linecap="round"/>
    </svg>`,

    // 🇹🇷 Turkey
    turkey: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#E30A17"/>
      <circle cx="11.8" cy="10" r="4.8" fill="#FFFFFF"/>
      <circle cx="13.2" cy="10" r="3.85" fill="#E30A17"/>
      <polygon fill="#FFFFFF" points="18.2,10 20.6,10.8 19.1,8.8 19.1,11.2 20.6,9.2"/>
    </svg>`,

    // 🇺🇦 Ukraine
    ukraine: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="10" fill="#005BBB"/>
      <rect y="10" width="30" height="10" fill="#FFD500"/>
    </svg>`,

    // 🇵🇱 Poland
    poland: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="10" fill="#FFFFFF"/>
      <rect y="10" width="30" height="10" fill="#DC143C"/>
    </svg>`,

    // 🇪🇬 Egypt
    egypt: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="6.67" fill="#CE1126"/>
      <rect y="6.67" width="30" height="6.67" fill="#FFFFFF"/>
      <rect y="13.33" width="30" height="6.67" fill="#111111"/>
      <path d="M15,7.6 L16.7,9.2 L16.2,12.2 L15,11.6 L13.8,12.2 L13.3,9.2 Z" fill="#C09300"/>
    </svg>`,

    // 🌍 World Map ADM0 (249 Nations)
    world_adm0: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#0F4C81"/>
      <circle cx="15" cy="10" r="7.6" fill="#2563EB" stroke="#93C5FD" stroke-width="1"/>
      <path d="M9.5,8.5 Q12,5.5 15,7.5 Q18,6 20.5,8.5 Q19,12.5 16.5,13.5 Q13,15 10.5,12 Z" fill="#34D399"/>
      <ellipse cx="15" cy="10" rx="7.6" ry="3" fill="none" stroke="#BFDBFE" stroke-width="0.6" opacity="0.7"/>
      <ellipse cx="15" cy="10" rx="3.4" ry="7.6" fill="none" stroke="#BFDBFE" stroke-width="0.6" opacity="0.7"/>
    </svg>`
  };

  function renderFlagHTML(countryId, sizeClass = 'w-6 h-4') {
    const svg = FLAG_SVGS[countryId] || FLAG_SVGS.taiwan;
    return `<span class="inline-flex items-center justify-center overflow-hidden rounded-[4px] border border-black/15 shadow-2xs shrink-0 ${sizeClass}">${svg}</span>`;
  }

  global.STATE_IO_FLAGS = {
    FLAG_SVGS,
    renderFlagHTML
  };
})(window);
