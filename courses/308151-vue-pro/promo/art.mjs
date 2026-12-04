// Decorative application models. Native explanation stays outside the frames.
const icon=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${{
 cart:'<path d="M3 4h2l2 11h12l2-8H6M9 20h.01M18 20h.01"/>',
 box:'<path d="m3 7 9-5 9 5v10l-9 5-9-5V7Zm0 0 9 5 9-5M12 12v10M7 4.8l10 5.5"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 11h18M8 15h2M14 15h2"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 code:'<path d="m8 6-6 6 6 6M16 6l6 6-6 6M14 3l-4 18"/>',
 branch:'<circle cx="7" cy="5" r="2"/><circle cx="17" cy="6" r="2"/><circle cx="7" cy="19" r="2"/><path d="M7 7v10M17 8c0 5-10 3-10 8"/>',
 flask:'<path d="M9 3h6M10 3v7l-6 9a1.3 1.3 0 0 0 1 2h14a1.3 1.3 0 0 0 1-2l-6-9V3M8 15h8"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 layers:'<path d="m12 3 10 6-10 6L2 9l10-6Zm-10 11 10 6 10-6M2 19l10 6 10-6" transform="translate(1 -1) scale(.92)"/>',
 globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
}[name]}</svg>`;
const vue=`<svg viewBox="0 0 261.76 226.69" role="img" aria-label="Vue"><path fill="#42b883" d="M161.096 0 130.873 52.348 100.651 0H0l130.873 226.69L261.746 0Z"/><path fill="#34495e" d="m161.096 0-30.223 52.348L100.651 0H52.35l78.523 136.01L209.396 0Z"/></svg>`;
const chrome=(name)=>`<div class="window-bar"><i></i><i></i><i></i><span>${name}</span></div>`;
const bars=(n=4)=>`<div class="skeleton">${Array.from({length:n},(_,i)=>`<i style="--i:${i}"></i>`).join('')}</div>`;
const chart=`<div class="chart" aria-hidden="true">${[33,60,45,78,65,94,81].map((h,i)=>`<i style="--h:${h}%;--i:${i}"></i>`).join('')}</div>`;
const product=(tone,name,price)=>`<div class="product"><div class="food ${tone}"><span></span><i></i><b></b></div><div class="product-copy"><strong>${name}</strong><span>${price} ₽</span></div><span class="plus" aria-hidden="true">+</span></div>`;
export const scenes={
 hero:{title:'Компоненты собираются в приложение Vue',body:`
  <div class="halo halo-one"></div><div class="halo halo-two"></div>
  <div class="hero-composition">
    <div class="component component-code">${icon('code')}<span>Компоненты</span><div class="code-lines"><i></i><i></i><i></i></div></div>
    <div class="component component-chart">${icon('layers')}<span>Состояние</span>${chart}</div>
    <div class="component component-route">${icon('globe')}<span>Маршруты</span><div class="route-line"><i></i><i></i><i></i></div></div>
    <div class="vue-core"><div class="vue-back"></div><div class="vue-face">${vue}</div><div class="core-shadow"></div></div>
    <div class="component component-app">${chrome('Ваше приложение')}<div class="mini-layout"><aside></aside><div>${bars(3)}<div class="mini-cards"><i></i><i></i><i></i></div></div></div></div>
    <span class="orbit-dot dot-one"></span><span class="orbit-dot dot-two"></span>
  </div>`},
 projects:{title:'Два проекта курса. Доставка и запись на мероприятия',body:`
  <div class="project-glow"></div><div class="projects-composition">
    <article class="app-window delivery">${chrome('Доставка')}
      <div class="app-content"><div class="app-title"><strong>Обед уже рядом</strong><span class="cart-badge">${icon('cart')}<b data-quantity>2</b></span></div>
      ${product('bowl','Боул с овощами','390')}${product('pasta','Паста с томатами','450')}
      <div class="order-line"><span>Корзина</span><strong data-order-total>780 ₽</strong><span class="visual-cta">Заказать ${icon('arrow')}</span></div></div>
    </article>
    <article class="app-window events">${chrome('Мероприятия')}
      <div class="event-cover"><div class="poster-ring"></div><div class="poster-grid"></div><span>design<br><b>&amp; code</b></span><small>Встреча сообщества</small></div>
      <div class="event-bottom"><div>${icon('calendar')}<span>Суббота · 18:00</span></div><strong>Увидимся на встрече</strong><span class="ticket">${icon('check')} Вы записаны</span></div>
    </article>
  </div>`},
 state:{title:'Общее состояние обновляет количество, корзину и сумму',body:`
  <div class="state-composition"><div class="state-orbit"></div>
    <svg class="connections" viewBox="0 0 600 280" preserveAspectRatio="none" aria-hidden="true"><path d="M125 85C210 85 180 140 300 140M300 140C420 140 390 85 475 85M300 140V225"/><path class="signal" d="M125 85C210 85 180 140 300 140M300 140C420 140 390 85 475 85M300 140V225"/></svg>
    <div class="state-card quantity-card"><span>Количество</span><div><i>−</i><strong data-quantity>2</strong><i>+</i></div><small>Боул с овощами</small></div>
    <div class="pinia-core"><span class="pinia-leaves"><i></i><i></i><i></i></span><span class="pinia-fruit"></span><strong>Pinia</strong></div>
    <div class="state-card cart-card"><span>Корзина</span><div>${icon('cart')}<strong><b data-quantity>2</b> шт.</strong></div><small>Одна общая корзина</small></div>
    <div class="total-card"><span>К оплате</span><strong data-total>780 ₽</strong><span class="synced">${icon('check')}</span></div>
  </div>`},
 release:{title:'Код, история изменений, тесты, сборка и опубликованное приложение',body:`
  <div class="release-composition"><div class="release-track"></div>
    <div class="release-tile tile-git">${icon('branch')}<strong>Git</strong><span class="step-check">${icon('check')}</span></div>
    <div class="release-tile tile-test">${icon('flask')}<strong>Тесты</strong><span class="step-check">${icon('check')}</span></div>
    <div class="release-tile tile-docker">${icon('box')}<strong>Docker</strong><span class="step-check">${icon('check')}</span></div>
    <div class="published-window">${chrome('Приложение')}<div class="published-body"><div class="published-heading"><span class="tiny-vue">${vue}</span><div>${bars(2)}</div></div><div class="published-cards"><i></i><i></i><i></i></div>${chart}</div><div class="published-status"><span></span>Опубликовано ${icon('check')}</div></div>
    <div class="release-pulse"></div>
  </div>`},
};
