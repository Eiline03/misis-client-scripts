export const rooms = {
    living: ['Стены', 'Диван', 'Кресло', 'Текстиль', 'Декор'],
    bedroom: ['Стены', 'Изголовье', 'Покрывало', 'Текстиль', 'Декор']
};

export function renderInterior(container, room, colors) {
    const [wall, main, second, textile, accent] = colors;

    // Мебель гостиной и спальни
    const furniture = room === 'living' ? `
        <g stroke="#433b31" stroke-opacity=".22">
            <!-- Диван -->
            <rect x="285" y="218" width="365" height="133" rx="25" fill="${main}"/>
            <rect x="305" y="230" width="155" height="81" rx="13" fill="${main}"/>
            <rect x="465" y="230" width="155" height="81" rx="13" fill="${main}"/>
            <rect x="270" y="285" width="395" height="74" rx="15" fill="${main}"/>
            <rect x="265" y="265" width="47" height="86" rx="16" fill="${main}"/>
            <rect x="622" y="265" width="47" height="86" rx="16" fill="${main}"/>
            <path d="M290 359v18m350-18v18" stroke="#554633" stroke-width="7"/>

            <!-- Подушки -->
            <rect x="327" y="253" width="48" height="48" rx="8"
                fill="${accent}" transform="rotate(-10 351 277)"/>
            <rect x="552" y="250" width="49" height="49" rx="8"
                fill="${textile}" transform="rotate(12 576 274)"/>

            <!-- Кресло -->
            <rect x="108" y="250" width="130" height="115" rx="30" fill="${second}"/>
            <rect x="100" y="306" width="145" height="47" rx="14" fill="${second}"/>
            <path d="M116 360l-8 29m120-29l8 29" stroke="#554633" stroke-width="6"/>
            <rect x="145" y="271" width="42" height="37" rx="7" fill="${textile}"/>

            <!-- Журнальный стол -->
            <ellipse cx="468" cy="411" rx="130" ry="16" fill="#64503b" opacity=".15"/>
            <rect x="406" y="366" width="124" height="48" rx="7" fill="#a48761"/>
            <ellipse cx="468" cy="365" rx="124" ry="25" fill="#c6a781"/>
            <rect x="445" y="346" width="63" height="8" fill="#f2eadc"/>
            <path d="M427 349q-13-15-5-29h23q8 14-5 29z" fill="${accent}"/>
        </g>
    ` : `
        <g stroke="#433b31" stroke-opacity=".22">
            <!-- Кровать -->
            <rect x="273" y="185" width="330" height="154" rx="25" fill="${main}"/>
            <path d="M277 288H599L655 407H219Z" fill="#f5efe5"/>
            <path d="M219 407H655V430H219Z" fill="${main}"/>
            <path d="M290 269H422L412 318H277Z" fill="#f7f3e8"/>
            <path d="M443 269H573L594 318H453Z" fill="#f7f3e8"/>

            <!-- Покрывало и текстиль -->
            <path d="M266 327H611L655 407H219Z" fill="${second}"/>
            <path d="M245 371H632L650 401H226Z" fill="${textile}"/>
            <rect x="347" y="299" width="60" height="42" rx="7" fill="${accent}"/>
            <rect x="470" y="299" width="60" height="42" rx="7" fill="${textile}"/>

            <!-- Прикроватные тумбы -->
            <rect x="140" y="310" width="80" height="66" rx="5" fill="#b99b78"/>
            <rect x="650" y="310" width="80" height="66" rx="5" fill="#b99b78"/>

            <!-- Настольная лампа -->
            <g stroke-opacity="1">
                <path d="M180 308V260"
                    fill="none" stroke="#c6ad85" stroke-width="5"/>
                <ellipse cx="180" cy="308" rx="14" ry="2.5"
                    fill="#a68b69"/>
                <path d="M153 260H207L198 225H162Z"
                    fill="${accent}" stroke="#a68b69" stroke-width="1.5"/>
            </g>
        </g>
    `;

    // Проверка цветов перед подстановкой в SVG
    if (!colors.every(c => /^#[0-9a-f]{6}$/i.test(c))) {
        return;
    }

    container.innerHTML = `
        <svg viewBox="0 0 820 470" xmlns="http://www.w3.org/2000/svg"
            role="img" aria-label="${room === 'living' ? 'Гостиная' : 'Спальня'} в выбранных цветах">
            <defs>
                <linearGradient id="light">
                    <stop stop-color="#fff" stop-opacity=".28"/>
                    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
                </linearGradient>
                <pattern id="wood" width="95" height="20" patternUnits="userSpaceOnUse">
                    <rect width="95" height="20" fill="#c2a582"/>
                    <path d="M0 0H95M25 0v20" stroke="#927457" stroke-opacity=".35"/>
                </pattern>
            </defs>

            <!-- Стены и пол -->
            <rect width="820" height="350" fill="${wall}"/>
            <rect width="820" height="350" fill="url(#light)"/>
            <rect y="350" width="820" height="120" fill="url(#wood)"/>
            <path d="M0 347H820" stroke="#f3e9da" stroke-width="8"/>

            <!-- Окно и шторы -->
            <rect x="30" y="35" width="172" height="270"
                fill="#f2f2df" stroke="#a99c83" stroke-width="6"/>
            <path d="M116 35V305M30 170H202" stroke="#c2b9a2" stroke-width="5"/>
            <path d="M20 20H215" stroke="#7c6a51" stroke-width="5"/>
            <path d="M20 24H63L57 341H12ZM174 24H215L223 341H182Z" fill="${textile}"/>
            <g stroke="#fff" stroke-opacity=".17" stroke-width="3">
                <path d="M30 30L23 330M45 30L40 330M190 30L196 330M205 30L212 330"/>
            </g>

            <!-- Картины -->
            <rect x="325" y="56" width="115" height="115" fill="#a68b69"/>
            <rect x="331" y="62" width="103" height="103" fill="#f4ebdc"/>
            <path d="M337 158v-30l30-26 35 20 26-28v64z" fill="${second}"/>
            <circle cx="396" cy="85" r="13" fill="${accent}"/>
            <rect x="457" y="56" width="115" height="115" fill="#a68b69"/>
            <rect x="463" y="62" width="103" height="103" fill="#f4ebdc"/>
            <path d="M469 158v-22l40-39 51 35v26z" fill="${main}"/>

            <!-- Ковёр -->
            <ellipse cx="430" cy="414" rx="330" ry="39" fill="#e0d1b9"/>
            <ellipse cx="430" cy="414" rx="310" ry="33"
                fill="none" stroke="#b6a48b" stroke-dasharray="3 4"/>

            ${furniture}

            <!-- Торшер -->
            <g transform="${room === 'living' ? 'translate(0 0)' : 'translate(8 0)'}">
                <path d="M735 ${room === 'living' ? 342 : 381}V140Q735 105 694 105"
                    fill="none" stroke="#84704c" stroke-width="5"/>
                <path d="M668 105H716L728 150H656Z" fill="#f0dfc0" stroke="#a99572"/>
                <ellipse cx="735" cy="${room === 'living' ? 343 : 382}" rx="26" ry="5" fill="#84704c"/>
            </g>

            <!-- Растение -->
            <g stroke="#64734b" stroke-width="3" fill="#77845c">
                <path d="M775 332l-12-111m12 111l25-135m-25 135l-40-95" fill="none"/>
                <ellipse cx="758" cy="241" rx="9" ry="22" transform="rotate(-35 758 241)"/>
                <ellipse cx="792" cy="229" rx="9" ry="22" transform="rotate(35 792 229)"/>
                <ellipse cx="743" cy="260" rx="9" ry="20" transform="rotate(-45 743 260)"/>
                <ellipse cx="796" cy="203" rx="8" ry="17"/>
            </g>
            <path d="M752 319H798L792 373H758Z"
                fill="${accent}" stroke="#54463a" stroke-opacity=".2"/>
        </svg>
    `;
}
