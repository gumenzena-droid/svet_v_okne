const byId = id => document.getElementById(id);
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const link = (text, href) => {
  const node = element('a', text);
  node.href = href;
  if (href.startsWith('https:') || href.endsWith('.pdf')) {
    node.target = '_blank';
    node.rel = 'noopener';
  }
  return node;
};
const json = async path => {
  const response = await fetch(path);
  if (!response.ok) throw new Error(path);
  return response.json();
};

const menuLinks = [...document.querySelectorAll('.menu-switch a')];
const menuPanels = [...document.querySelectorAll('.menu-panel')];
function selectMenu() {
  const panel = menuPanels.find(item => '#' + item.id === location.hash);
  if (!panel && location.hash && location.hash !== '#menu') return;
  const selected = panel || menuPanels[0];
  for (const item of menuPanels) item.hidden = item !== selected;
  for (const item of menuLinks) {
    if (item.hash === '#' + selected.id) item.setAttribute('aria-current', 'true');
    else item.removeAttribute('aria-current');
  }
  if (panel) byId('menu').scrollIntoView();
}
addEventListener('hashchange', selectMenu);
selectMenu();
for (const gallery of document.querySelectorAll('.menu-pages, .travel-photos, .event-photos')) {
  const links = [...gallery.querySelectorAll('a')];
  const photos = links.map(item => ({image: item.href, alt: item.querySelector('img').alt}));
  links.forEach((item, index) => item.addEventListener('click', event => {
    event.preventDefault();
    openPhotos(photos, index);
  }));
}

const lightbox = byId('lightbox');
const full = byId('full');
let slides = [];
let current = 0;
function showPhoto(index) {
  current = (index + slides.length) % slides.length;
  full.src = slides[current].image;
  full.alt = slides[current].alt;
}
function openPhotos(photos, index) {
  slides = photos;
  showPhoto(index);
  byId('prev').hidden = byId('next').hidden = slides.length < 2;
  lightbox.showModal();
}
byId('prev').addEventListener('click', () => showPhoto(current - 1));
byId('next').addEventListener('click', () => showPhoto(current + 1));
lightbox.addEventListener('keydown', event => {
  if (slides.length < 2) return;
  if (event.key === 'ArrowLeft') showPhoto(current - 1);
  if (event.key === 'ArrowRight') showPhoto(current + 1);
});
lightbox.addEventListener('click', event => {
  if (event.target === lightbox) lightbox.close();
});
const video = byId('hero-video');
const motion = document.querySelector('.motion-control');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function setMotion(paused) {
  document.body.classList.toggle('motion-paused', paused);
  motion.setAttribute('aria-pressed', String(paused));
  const label = paused ? 'Включить анимацию' : 'Приостановить анимацию';
  motion.setAttribute('aria-label', label);
  motion.title = label;
  motion.textContent = paused ? '▶' : 'Ⅱ';
  if (paused) video.pause();
  else video.play().catch(() => setMotion(true));
}
motion.addEventListener('click', () => setMotion(motion.getAttribute('aria-pressed') !== 'true'));
reducedMotion.addEventListener('change', event => setMotion(event.matches));
setMotion(reducedMotion.matches);

json('content.json').then(content => {
  for (const group of content.galleries.filter(group => group.id === 'guests')) {
    const section = element('section', null, 'photo-group');
    section.id = group.id;
    const grid = element('div', null, 'photo-grid');
    const photos = group.photos.map((photo, index) => ({
      ...photo, alt: photo.alt || photo.title || group.title + ', фото ' + (index + 1),
    }));
    photos.forEach((photo, index) => {
      const figure = element('div');
      const button = element('button', null, 'tile');
      button.type = 'button';
      const img = element('img');
      img.src = photo.image;
      img.alt = photo.alt;
      img.loading = 'lazy';
      button.append(img);
      button.addEventListener('click', () => openPhotos(photos, index));
      figure.append(button);
      if (photo.title) figure.append(element('p', photo.title));
      if (photo.caption) figure.append(element('p', photo.caption));
      if (photo.link?.value) figure.append(link(photo.link.title || 'Подробнее', photo.link.value));
      grid.append(figure);
    });
    section.append(element('h3', group.title), grid);
    byId('gallery').append(section);
  }
}).catch(() => {
  byId('gallery').append(element('p', 'Галерея не загрузилась. Обновите страницу.'));
});
