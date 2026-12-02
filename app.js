const looks = [
  {name:'Rust Utility', pieces:[['Cropped Utility Jacket',48000],['Wide Charcoal Trousers',34000],['Black Court Sneakers',42000]]},
  {name:'Off Duty', pieces:[['Oversized Ivory Tee',18000],['Indigo Wide Jeans',36000],['Cream Low Tops',41000]]},
  {name:'Olive Hours', pieces:[['Olive Flight Bomber',54000],['Relaxed Khaki Trousers',33000],['Canvas Low Tops',39000]]},
  {name:'Midnight Denim', pieces:[['Boxy Black Tee',18500],['Light Wash Wide Jeans',38000],['White Court Sneakers',42000]]},
  {name:'Blue Shift', pieces:[['Slate Crewneck',29500],['Wide Blue Denim',36500],['White Low Tops',39000]]}
];
const $ = id => document.getElementById(id);
const money = new Intl.NumberFormat('en-NG', {style:'currency',currency:'NGN',maximumFractionDigits:0});
const photo = i => 'assets/look-' + i + '.webp';
const storeKey = 'armstrong-lookbook-bag-v1';
const sizes = [['S','M','L','XL'],['28','30','32','34','36'],['39','40','41','42','43','44','45']];
let current = 2;
let bag = [];
try {
  const saved = JSON.parse(localStorage.getItem(storeKey));
  if (Array.isArray(saved)) bag = saved.filter(item => item && looks[item.look]?.pieces[item.piece] && sizes[item.piece].includes(item.size) && Number.isSafeInteger(item.qty) && item.qty > 0);
} catch {}
let toastTimer;
let startX;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let playing = !reducedMotion.matches;
let carouselTimer;

const models = looks.map((look, index) => {
  const button = document.createElement('button');
  button.className = 'model';
  button.type = 'button';
  button.setAttribute('aria-label', 'Shop ' + look.name);
  const image = new Image();
  image.src = photo(index);
  image.alt = '';
  button.append(image);
  button.onclick = () => openLook(index);
  $('models').append(button);
  return button;
});
const dots = looks.map((look, index) => {
  const button = document.createElement('button');
  button.className = 'dot';
  button.innerHTML = '<span>0' + (index + 1) + '</span><strong>' + look.name + '</strong>';
  button.type = 'button';
  button.setAttribute('aria-label', 'Select ' + look.name);
  button.onclick = () => selectLook(index);
  $('dots').append(button);
  return button;
});

function selectLook(index) {
  current = (index + looks.length) % looks.length;
  const look = looks[current];
  const expanded = !$('detail').hidden;
  $('look-name').textContent = look.name;
  $('look-number').textContent = '0' + (current + 1) + ' / 05';
  models.forEach((button, i) => {
    const offset = (i - current + 7) % 5 - 2;
    button.style.setProperty('--offset', offset);
    button.style.setProperty('--scale', 1 - Math.abs(offset) * .13);
    button.style.setProperty('--opacity', 1 - Math.abs(offset) * .14);
    button.style.setProperty('--depth', 5 - Math.abs(offset));
    button.setAttribute('aria-current', i === current);
    button.tabIndex = expanded && i !== current ? -1 : 0;
    dots[i].setAttribute('aria-current', i === current);
  });
  if (expanded) renderPieces(look);
  scheduleCarousel();
}

function scheduleCarousel() {
  clearTimeout(carouselTimer);
  $('pause').textContent = playing ? 'Ⅱ' : '▶';
  $('pause').setAttribute('aria-label', playing ? 'Pause carousel' : 'Play carousel');
  if (playing && $('detail').hidden && !$('bag').open && !document.hidden) {
    carouselTimer = setTimeout(() => selectLook(current + 1), 5200);
  }
}

$('pause').onclick = () => {
  playing = !playing;
  scheduleCarousel();
};
reducedMotion.addEventListener('change', event => {
  playing = !event.matches;
  scheduleCarousel();
});
document.addEventListener('visibilitychange', scheduleCarousel);

function renderPieces(look) {
  $('detail-title').textContent = look.name;
  $('pieces').innerHTML = look.pieces.map(([name, price], index) =>
    '<div class="piece"><img class="thumb" alt="" src="' + photo(current) + '" style="object-position:center ' + [26,67,100][index] + '%"><div class="piece-info"><strong>' + name +
    '</strong><small>' + money.format(price) + '</small></div><select aria-label="Size for ' + name + '">' +
    sizes[index].map(size => '<option>' + size + '</option>').join('') + '</select><button class="arrow" type="button" data-piece="' + index + '" aria-label="Add ' + name + '">+</button></div>'
  ).join('');
  $('total').textContent = money.format(look.pieces.reduce((sum, piece) => sum + piece[1], 0));
}

function openLook(index) {
  $('detail').hidden = false;
  $('shop').setAttribute('aria-expanded','true');
  document.querySelector('.stage').classList.add('open');
  selectLook(index);
  $('close-look').focus({preventScroll:true});
  if (matchMedia('(max-width:760px)').matches) $('detail').scrollIntoView({block:'start'});
}

function closeLook() {
  $('detail').hidden = true;
  $('shop').setAttribute('aria-expanded','false');
  document.querySelector('.stage').classList.remove('open');
  selectLook(current);
  $('shop').focus();
}

function updateBag() {
  try {localStorage.setItem(storeKey, JSON.stringify(bag));} catch {}
  $('count').textContent = bag.reduce((sum,item) => sum + item.qty, 0);
  let subtotal = 0;
  $('bag-items').innerHTML = bag.map((item, index) => {
    const [name, price] = looks[item.look].pieces[item.piece];
    subtotal += price * item.qty;
    return '<div class="bag-row"><div class="bag-info"><strong>' + name + '</strong><small>Size ' + item.size +
      ' · ' + item.qty + ' × ' + money.format(price) + '</small></div><button class="outline" type="button" data-remove="' + index + '" aria-label="Remove one ' + name + '">Remove</button></div>';
  }).join('') || '<p>Your bag is empty.</p>';
  $('subtotal').textContent = money.format(subtotal);
  $('checkout').disabled = !bag.length;
}

function addPieces(indices) {
  const selects = $('pieces').querySelectorAll('select');
  for (const piece of indices) {
    const size = selects[piece].value;
    const item = bag.find(entry => entry.look === current && entry.piece === piece && entry.size === size);
    if (item) item.qty++;
    else bag.push({look:current, piece, size, qty:1});
  }
  updateBag();
  clearTimeout(toastTimer);
  $('toast').textContent = indices.length > 1 ? 'Full look added to your bag' : 'Item added to your bag';
  $('toast').hidden = false;
  toastTimer = setTimeout(() => {$('toast').hidden = true;},2500);
}

$('shop').setAttribute('aria-controls','detail');
$('shop').setAttribute('aria-expanded','false');
$('shop').onclick = () => $('detail').hidden ? openLook(current) : closeLook();
$('close-look').onclick = closeLook;
$('previous').onclick = () => selectLook(current - 1);
$('next').onclick = () => selectLook(current + 1);
$('models').addEventListener('touchstart', event => {startX = event.changedTouches[0].clientX;}, {passive:true});
$('models').addEventListener('touchend', event => {
  const distance = event.changedTouches[0].clientX - startX;
  if (Math.abs(distance) > 50) selectLook(current - Math.sign(distance));
}, {passive:true});
document.querySelector('.stage').addEventListener('keydown', event => {
  if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  selectLook(current + (event.key === 'ArrowLeft' ? -1 : 1));
  dots[current].focus();
});
$('pieces').onclick = event => {
  const button = event.target.closest('[data-piece]');
  if (button) addPieces([Number(button.dataset.piece)]);
};
$('add-all').onclick = () => addPieces([0,1,2]);
$('bag-button').onclick = () => {
  $('order-status').textContent = 'Demo only. No payment or order is processed.';
  $('bag').showModal();
  scheduleCarousel();
};
$('bag').addEventListener('close', scheduleCarousel);
$('bag-items').onclick = event => {
  const button = event.target.closest('[data-remove]');
  if (!button) return;
  const index = Number(button.dataset.remove);
  if (--bag[index].qty === 0) bag.splice(index,1);
  updateBag();
  ($('bag-items').querySelector('[data-remove="' + index + '"]') || $('bag').querySelector('form button')).focus();
};
$('checkout').onclick = () => {
  bag = [];
  updateBag();
  $('order-status').textContent = 'Demo checkout complete. No payment was collected.';
  $('bag').querySelector('form button').focus();
};
selectLook(current);
updateBag();
