function cockpitView() {
  const [,name,icon] = parked();
  return `<div class="windshield" aria-hidden="true">
    <svg viewBox="0 0 800 280" preserveAspectRatio="xMidYMax slice">
      <circle cx="535" cy="100" r="34" fill="#fff5bc"/>
      <path d="M0 173Q180 72 388 170T800 124V280H0" fill="#84bd93"/>
      <path d="M0 130Q150 224 385 155T800 160V280H0" fill="#b5d979"/>
      <path d="M98 280Q235 219 371 203T460 153H500Q613 201 480 228T419 280" fill="#ffdf9f" stroke="#fff4cc" stroke-width="7"/>
      <path d="M248 280Q300 240 426 215T481 154" fill="none" stroke="#fff9e5" stroke-width="5" stroke-dasharray="18 12"/>
      ${[[100,200,1.5],[232,175,1],[308,176,.68],[569,169,.8],[643,200,1.25],[730,220,1.65]].map(([x,y,size])=>
        `<g transform="translate(${x} ${y}) scale(${size})" stroke="#456c55" stroke-width="3">
          <rect x="-5" y="-45" width="10" height="45" fill="#bd8056"/>
          <path d="M-22 -31Q-48 -35 -28 -65Q-22 -101 0 -96Q22 -96 26 -70Q54 -26 8 -29Z" fill="#62ad7e"/>
          <path d="M-18 -63Q-15 -80 -6 -80" fill="none" stroke="#a3d989" stroke-width="8" stroke-linecap="round"/>
        </g>`).join('')}
    </svg>
    <div class="rearview"></div>
    <div class="parking-sign">${icon} ${name}旁</div>
  </div>
  <div class="dashboard">
    <div class="fuel-dial">
      <span>⛽ 油量</span>
      <meter min="0" max="${tankCapacity}" low="6" optimum="${tankCapacity}" value="${game.fuel}"></meter>
      <strong>${game.fuel} / ${tankCapacity} L</strong>
    </div>
    <div class="steering" aria-hidden="true"><i>🐾</i></div>
    <button class="navigator" data-act="go" data-key="map" aria-label="打开小镇地图">
      <svg viewBox="0 0 180 90" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        <path d="M-5 29Q50 112 115 45T200 35" stroke="#6fc9ec" stroke-width="20" fill="none"/>
        <path d="M0 25L180 78M41 0L18 90M142 0L120 90" stroke="#fff9df" stroke-width="10"/>
        <path d="M25 90L38 49L90 61L99 30" fill="none" stroke="#635acd" stroke-width="7" stroke-linejoin="round"/>
        <path d="M99 46Q67 8 99 7Q131 8 99 46" fill="#ff7762" stroke="#9c4536" stroke-width="3"/>
        <circle cx="99" cy="22" r="6" fill="white"/>
      </svg>
      小镇地图
    </button>
  </div>`;
}
