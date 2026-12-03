const objects = [
  {
    code: 'A01', name: 'Halo', finish: 'Citron', type: 'Portable table lamp', price: '$240',
    image: 'halo.webp', alt: 'Black aluminum Halo table lamp with its citron glow',
    description: 'A low pool of light under a spun-aluminum shade. Made for long dinners, bedside reading, and the first quiet hour of the day.',
    specs: {
      Materials: 'Anodized and spun aluminum', Dimensions: '24 × 24 × 28 cm',
      Light: 'Citron-tinted diffuser, rotary dimmer', Runtime: 'Up to 12 hours at low output',
      Charging: 'USB-C', Service: 'Replaceable battery and light module',
    },
  },
  {
    code: 'A02', name: 'Linea', finish: 'Cobalt', type: 'Portable task light', price: '$280',
    image: 'linea.webp', alt: 'Cobalt-blue Linea task light with a vertical opal diffuser',
    description: 'A narrow column with a broad, even wash. Stand it at the edge of a desk or turn it toward a wall for softer, indirect light.',
    specs: {
      Materials: 'Anodized aluminum, opal diffuser', Dimensions: '9 × 11 × 34 cm',
      Light: 'Warm white, three brightness levels', Runtime: 'Up to 10 hours at low output',
      Charging: 'USB-C', Service: 'Replaceable battery and diffuser',
    },
  },
  {
    code: 'A03', name: 'Relay', finish: 'Oxblood', type: 'Portable lantern', price: '$210',
    image: 'relay.webp', alt: 'Oxblood Relay lantern with a rounded handle and glowing opal body',
    description: 'An all-around glow with a handle you can grab in the dark. Carry it to the balcony, set it on the stairs, or pass it across the table.',
    specs: {
      Materials: 'Powder-coated aluminum, opal diffuser', Dimensions: '16 × 16 × 23 cm',
      Light: 'Warm white, continuous dimming', Runtime: 'Up to 14 hours at low output',
      Charging: 'USB-C', Service: 'Replaceable battery and handle',
    },
  },
];

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const options = [...document.querySelectorAll('.object-option')];
const figure = document.querySelector('#object-visual');
const caption = document.querySelector('#object-caption');
const copy = document.querySelector('.object-copy');
const counter = document.querySelector('#object-counter');
const dialog = document.querySelector('#details');
const detailButton = document.querySelector('#open-details');
const fields = {
  name: document.querySelector('#object-name'),
  type: document.querySelector('#object-type'),
  description: document.querySelector('#object-description'),
  price: document.querySelector('#object-price'),
};
let active = 0;
let request = 0;
let reveal;

const ready = objects.map(({ image, alt }) => {
  const photo = new Image();
  photo.src = '/studio/' + image;
  photo.alt = alt;
  return photo.decode().then(() => photo, () => photo);
});

async function selectObject(index) {
  const pending = ++request;
  if (index === active) return;
  const photo = await ready[index];
  if (pending !== request) return;

  const object = objects[index];
  active = index;
  options.forEach((option, i) => option.setAttribute('aria-pressed', String(i === index)));
  Object.entries(fields).forEach(([field, element]) => { element.textContent = object[field]; });
  caption.textContent = object.code + ' / ' + object.finish;
  counter.textContent = object.code.slice(1) + ' / 0' + objects.length;

  if (reveal) reveal.cancel();
  const current = figure.querySelector('img:last-of-type');
  figure.querySelectorAll('img').forEach(image => { if (image !== current) image.remove(); });
  const next = photo.cloneNode();
  figure.insertBefore(next, caption);
  if (!motion.matches) {
    current.remove();
    return;
  }

  reveal = next.animate([
    { clipPath: 'inset(0 0 0 100%)', transform: 'translateX(5%) scale(1.04)' },
    { clipPath: 'inset(0 0 0 0)', transform: 'translateX(0) scale(1)' },
  ], { duration: 590, easing: 'cubic-bezier(.22,.8,.2,1)' });
  reveal.onfinish = () => current.remove();
  reveal.oncancel = () => current.remove();
  copy.animate([{ opacity: .5, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
}

options.forEach((option, index) => {
  option.addEventListener('click', () => selectObject(index));
  option.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const step = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1;
    let next = (index + step + options.length) % options.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = options.length - 1;
    options[next].focus();
    selectObject(next);
  });
});

detailButton.addEventListener('click', () => {
  const object = objects[active];
  document.querySelector('#detail-code').textContent = object.code + ' / ' + object.finish;
  document.querySelector('#detail-title').textContent = object.name;
  const rows = Object.entries(object.specs).map(([term, value]) => {
    const row = document.createElement('div');
    const label = document.createElement('dt');
    const description = document.createElement('dd');
    label.textContent = term;
    description.textContent = value;
    row.append(label, description);
    return row;
  });
  document.querySelector('#detail-list').replaceChildren(...rows);
  dialog.showModal();
});

dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => detailButton.focus({ preventScroll: true }));

const hero = document.querySelector('.hero');
const heroImage = hero.querySelector('img');
const animated = [];
const ease = 'cubic-bezier(.2,.75,.23,1)';

if (motion.matches) {
  animated.push(heroImage.animate([
    { transform: 'scale(1.055)', filter: 'brightness(.48)' },
    { transform: 'scale(1.025)', filter: 'brightness(1)' },
  ], { duration: 1250, easing: ease, fill: 'backwards' }));

  hero.querySelectorAll('.kicker, h1 > span, .hero-description, .button').forEach((part, index) => {
    animated.push(part.animate([
      { opacity: 0, transform: 'translateY(27px)', clipPath: 'inset(0 0 100% 0)' },
      { opacity: 1, transform: 'none', clipPath: 'inset(0 0 -20% 0)' },
    ], { duration: 730, delay: 70 + index * 85, easing: ease, fill: 'backwards' }));
  });
}

const observer = new IntersectionObserver(entries => {
  entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) return;
    observer.unobserve(target);
    if (!motion.matches) return;
    const animation = target.animate([
      { clipPath: 'inset(9% 0 0 0)', transform: 'translateY(15px)' },
      { clipPath: 'inset(0 0 0 0)', transform: 'none' },
    ], { duration: 720, easing: ease });
    animated.push(animation);
  });
}, { threshold: .16 });

document.querySelectorAll('.intro > div, .object-visual, .afterimage-visual, .studio-image, .studio-copy').forEach(element => observer.observe(element));

if (CSS.supports('animation-timeline: scroll()')) document.documentElement.classList.add('scroll-motion');

motion.addEventListener('change', event => {
  if (event.matches) return;
  animated.forEach(animation => animation.cancel());
  reveal?.cancel();
});
