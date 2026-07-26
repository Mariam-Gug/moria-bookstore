/* =========================================================================
   Moria Bookshop — router, views and interactions
   -------------------------------------------------------------------------
   Hash routing keeps every view reachable by URL and works on static hosts
   (GitHub Pages / Netlify / Vercel) with no server rewrites.

   Routes
     #/                 home
     #/catalog?q=&genre=&sort=&shelf=
     #/book/:id
     #/cart
     #/checkout
     #/done
   ========================================================================= */

const view = document.getElementById('view');

/* Catalog filter state, shared between the header search and the catalog
   controls so the two never disagree. */
const filters = {
  q: '',
  genre: 'all',
  sort: 'featured',
  shelf: 'all'
};

/* --- small helpers ------------------------------------------------------- */

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function el(id) {
  return document.getElementById(id);
}

function icon(name, cls) {
  return '<svg aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') +
         '><use href="#' + name + '"/></svg>';
}

let toastTimer = null;
function toast(message) {
  const box = el('toast');
  box.innerHTML = icon('i-check') + '<span>' + esc(message) + '</span>';
  box.hidden = false;

  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    box.hidden = true;
  }, 2600);
}

/* --- routing ------------------------------------------------------------- */

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const split = raw.indexOf('?');
  const path = split === -1 ? raw : raw.slice(0, split);
  const query = new URLSearchParams(split === -1 ? '' : raw.slice(split + 1));
  return { path: path, query: query };
}

function go(hash) {
  location.hash = hash;
}

/* Update the address bar without re-triggering the router. */
function syncCatalogUrl() {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.genre !== 'all') params.set('genre', filters.genre);
  if (filters.sort !== 'featured') params.set('sort', filters.sort);
  if (filters.shelf !== 'all') params.set('shelf', filters.shelf);

  const qs = params.toString();
  history.replaceState(null, '', '#/catalog' + (qs ? '?' + qs : ''));
}

function router() {
  const route = parseHash();
  const parts = route.path.split('/').filter(Boolean);

  closeMobileNav();
  closeAccountMenu();
  hideSuggest();

  switch (parts[0]) {
    case undefined:
      renderHome();
      break;

    case 'catalog':
      filters.q = route.query.get('q') || '';
      filters.genre = route.query.get('genre') || 'all';
      filters.sort = route.query.get('sort') || 'featured';
      filters.shelf = route.query.get('shelf') || 'all';
      el('finder-input').value = filters.q;
      renderCatalog();
      break;

    case 'book':
      renderDetail(parts[1]);
      break;

    case 'cart':
      renderCart();
      break;

    case 'checkout':
      renderCheckout();
      break;

    case 'done':
      renderDone();
      break;

    /* Also catches the older bare "#contact" anchor, so any existing link
       still lands somewhere sensible. */
    case 'contact':
      renderContact();
      break;

    default:
      renderNotFound();
  }

  markCurrentNav();
  view.classList.remove('view-enter');
  void view.offsetWidth; // restart the entrance animation
  view.classList.add('view-enter');
}

/* Exactly one nav item is current at a time. Matching on a prefix marked both
   "Shop all" and "New arrivals" on #/catalog?shelf=new, so build the single
   href the current route corresponds to and compare against that. */
function currentNavHref() {
  const route = parseHash();
  const section = route.path.split('/').filter(Boolean)[0];

  if (!section) return '#/';

  if (section === 'catalog') {
    const shelf = route.query.get('shelf');
    if (shelf === 'new' || shelf === 'bestseller') return '#/catalog?shelf=' + shelf;
    return '#/catalog';
  }

  if (section === 'contact') return '#/contact';

  /* A product page belongs to the shop, so keep that section lit. Cart,
     checkout and confirmation are not nav destinations — nothing is current. */
  if (section === 'book') return '#/catalog';

  return null;
}

function markCurrentNav() {
  const active = currentNavHref();
  document.querySelectorAll('.mainnav__list a').forEach(function (link) {
    link.classList.toggle('is-current', link.getAttribute('href') === active);
  });
}

/* --- shared fragments ---------------------------------------------------- */

function bookCard(book) {
  const tag =
    book.shelf === 'new' ? '<span class="bookcard__tag">New</span>' :
    book.shelf === 'bestseller' ? '<span class="bookcard__tag">Bestseller</span>' : '';

  return (
    '<article class="bookcard">' +
      '<div class="bookcard__art">' +
        tag +
        '<img src="' + esc(book.cover) + '" alt="Cover of ' + esc(book.title) +
        ' by ' + esc(book.author) + '" loading="lazy">' +
      '</div>' +
      '<div class="bookcard__body">' +
        '<p class="bookcard__author">' + esc(book.author) + '</p>' +
        '<h3 class="bookcard__title">' +
          '<a href="#/book/' + esc(book.id) + '">' + esc(book.title) + '</a>' +
        '</h3>' +
        '<p class="bookcard__genre">' + esc(book.genre) + '</p>' +
        '<div class="bookcard__foot">' +
          '<span class="bookcard__price">' + money(book.price) + '</span>' +
          '<button class="bookcard__add" type="button" data-add="' + esc(book.id) + '">' +
            'Add to cart' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</article>'
  );
}

function bookGrid(list) {
  return '<div class="grid-books">' + list.map(bookCard).join('') + '</div>';
}

/* Horizontal shelf carousel. The original site used Swiper 8 from a CDN for
   this; it is hand-rolled here on native scroll-snap so the page carries no
   external runtime dependency, and so the covers link to real product pages
   instead of "#". Slides per view match the original breakpoints: 1 / 2 / 3 / 4. */
function bookCarousel(list) {
  return (
    '<div class="carousel" id="shelf-carousel" role="group" aria-label="Bestsellers">' +
      '<button class="carousel__nav carousel__nav--prev" type="button" ' +
              'id="shelf-prev" aria-label="Previous books" aria-controls="shelf-track">' +
        icon('i-arrow-left') +
      '</button>' +

      '<div class="carousel__track" id="shelf-track" tabindex="0" ' +
           'aria-label="Bestselling books, scrollable">' +
        list.map(bookCard).join('') +
      '</div>' +

      '<button class="carousel__nav carousel__nav--next" type="button" ' +
              'id="shelf-next" aria-label="More books" aria-controls="shelf-track">' +
        icon('i-arrow-left') +
      '</button>' +

      '<div class="carousel__shelf" aria-hidden="true"></div>' +
    '</div>'
  );
}

function startCarousel() {
  const track = el('shelf-track');
  if (!track) return;

  const prev = el('shelf-prev');
  const next = el('shelf-next');

  function step() {
    const slide = track.firstElementChild;
    if (!slide) return track.clientWidth;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return slide.getBoundingClientRect().width + gap;
  }

  function maxScroll() {
    return track.scrollWidth - track.clientWidth;
  }

  function paintNav() {
    /* The track has horizontal padding, so a snapped "start" rests a couple of
       pixels in rather than at exactly 0. Allow slack at both ends. */
    const slack = 4;
    prev.disabled = track.scrollLeft <= slack;
    next.disabled = track.scrollLeft >= maxScroll() - slack;
  }

  /* Smooth scrolling is animated, so a relative scrollBy fired mid-animation
     measures from wherever the track currently is and loses distance. Track an
     absolute target instead so rapid clicks still advance one card each. */
  let target = null;

  /* Move by card index rather than by pixels, so every stop lands exactly on a
     card boundary and rounding never accumulates. */
  function move(direction) {
    const size = step();
    const from = target === null ? track.scrollLeft : target;
    const lastIndex = Math.ceil(maxScroll() / size);
    const index = Math.max(0, Math.min(lastIndex, Math.round(from / size) + direction));

    target = Math.min(maxScroll(), index * size);
    track.scrollTo({ left: target, behavior: 'smooth' });
  }

  prev.addEventListener('click', function () { move(-1); });
  next.addEventListener('click', function () { move(1); });

  /* Hand control back once the track settles, or as soon as the reader takes
     over with a wheel, a swipe or the keyboard. */
  function releaseTarget() { target = null; }

  let settle = null;
  track.addEventListener('scroll', function () {
    paintNav();
    clearTimeout(settle);
    settle = setTimeout(releaseTarget, 140);
  }, { passive: true });

  track.addEventListener('wheel', releaseTarget, { passive: true });
  track.addEventListener('touchstart', releaseTarget, { passive: true });
  track.addEventListener('keydown', releaseTarget);

  window.addEventListener('resize', function () {
    releaseTarget();
    paintNav();
  });

  paintNav();
}

/* --- view: home ---------------------------------------------------------- */

function renderHome() {
  const newArrivals = BOOKS.filter(function (b) { return b.shelf === 'new'; });
  const bestsellers = BOOKS.filter(function (b) { return b.shelf === 'bestseller'; });

  view.innerHTML =
    '<section class="hero">' +
      '<div class="shell hero__grid">' +
        '<div class="hero__copy">' +
          '<p class="eyebrow hero__eyebrow">Speak, friend, and enter</p>' +
          '<h1 class="hero__title">Explore every fantasy world <em>known to nerdkind.</em></h1>' +
          '<p class="hero__lede">' +
            'Imagination is the only weapon in the war against reality. ' +
            'Arm yourself from our hand-picked volumes — epic, grimdark, ' +
            'mythic and everything buried in between.' +
          '</p>' +
          '<div class="hero__actions">' +
            '<a class="btn btn--accent" href="#/catalog">Shop all books</a>' +
            '<a class="btn btn--ghost" href="#/catalog?shelf=new">See new arrivals</a>' +
          '</div>' +
          '<dl class="hero__stats">' +
            '<div class="hero__stat"><dt>In the shop</dt><dd>' + BOOKS.length + ' titles</dd></div>' +
            '<div class="hero__stat"><dt>Shelves</dt><dd>' + GENRES.length + ' genres</dd></div>' +
            '<div class="hero__stat"><dt>Delivery</dt><dd>By raven</dd></div>' +
          '</dl>' +
        '</div>' +

        '<div class="gateway" id="gateway">' +
          HERO_SLIDES.map(function (slide, i) {
            return '<img class="gateway__slide' + (i === 0 ? ' is-live' : '') + '" src="' +
                   esc(slide.src) + '" alt="' + esc(slide.alt) + '"' +
                   (i === 0 ? '' : ' loading="lazy"') + '>';
          }).join('') +
          '<span class="gateway__frame"></span>' +
          '<p class="gateway__caption">The doors stand open</p>' +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="shelf shelf--tint">' +
      '<div class="shell">' +
        '<div class="section-head">' +
          '<div>' +
            '<p class="eyebrow">Fresh off the cart</p>' +
            '<h2 class="section-head__title">New arrivals</h2>' +
          '</div>' +
          '<a class="textlink" href="#/catalog?shelf=new">All new arrivals →</a>' +
        '</div>' +
        bookGrid(newArrivals) +
      '</div>' +
    '</section>' +

    '<section class="shelf">' +
      '<div class="shell">' +
        '<div class="section-head">' +
          '<div>' +
            '<p class="eyebrow">Most carried out</p>' +
            '<h2 class="section-head__title">Bestsellers</h2>' +
          '</div>' +
          '<a class="textlink" href="#/catalog?shelf=bestseller">All bestsellers →</a>' +
        '</div>' +
        bookCarousel(bestsellers) +
      '</div>' +
    '</section>';

  startGateway();
  startCarousel();
}

/* hero image rotation */
let gatewayTimer = null;
function startGateway() {
  clearInterval(gatewayTimer);
  const slides = document.querySelectorAll('.gateway__slide');
  if (slides.length < 2) return;

  let index = 0;
  gatewayTimer = setInterval(function () {
    slides[index].classList.remove('is-live');
    index = (index + 1) % slides.length;
    slides[index].classList.add('is-live');
  }, 5000);
}

/* --- view: catalog ------------------------------------------------------- */

function matchingBooks() {
  const needle = filters.q.trim().toLowerCase();

  let list = BOOKS.filter(function (book) {
    if (filters.shelf !== 'all' && book.shelf !== filters.shelf) return false;
    if (filters.genre !== 'all' && book.genre !== filters.genre) return false;

    if (needle) {
      const haystack = (book.title + ' ' + book.author).toLowerCase();
      if (haystack.indexOf(needle) === -1) return false;
    }
    return true;
  });

  if (filters.sort === 'price-asc') {
    list = list.slice().sort(function (a, b) { return a.price - b.price; });
  } else if (filters.sort === 'price-desc') {
    list = list.slice().sort(function (a, b) { return b.price - a.price; });
  } else if (filters.sort === 'title') {
    list = list.slice().sort(function (a, b) { return a.title.localeCompare(b.title); });
  }

  return list;
}

function shelfHeading() {
  if (filters.shelf === 'new') {
    return { eyebrow: 'Fresh off the cart', title: 'New arrivals' };
  }
  if (filters.shelf === 'bestseller') {
    return { eyebrow: 'Most carried out', title: 'Bestsellers' };
  }
  return { eyebrow: 'The whole collection', title: 'Shop all books' };
}

function renderCatalog() {
  const head = shelfHeading();

  view.innerHTML =
    '<section class="catalog">' +
      '<div class="shell">' +
        '<div class="section-head">' +
          '<div>' +
            '<p class="eyebrow">' + esc(head.eyebrow) + '</p>' +
            '<h1 class="section-head__title">' + esc(head.title) + '</h1>' +
          '</div>' +
          (filters.shelf !== 'all'
            ? '<a class="textlink" href="#/catalog">← Back to all books</a>'
            : '') +
        '</div>' +

        '<div class="controls">' +
          '<div class="control">' +
            '<label class="control__label" for="cat-q">Search</label>' +
            '<input class="control__input" id="cat-q" type="search" autocomplete="off" ' +
                   'placeholder="Title or author…" value="' + esc(filters.q) + '">' +
          '</div>' +
          '<div class="control">' +
            '<label class="control__label" for="cat-genre">Genre</label>' +
            '<select class="control__select" id="cat-genre">' +
              '<option value="all">All genres</option>' +
              GENRES.map(function (g) {
                return '<option value="' + esc(g) + '"' +
                       (filters.genre === g ? ' selected' : '') + '>' + esc(g) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="control">' +
            '<label class="control__label" for="cat-sort">Sort</label>' +
            '<select class="control__select" id="cat-sort">' +
              '<option value="featured"' + (filters.sort === 'featured' ? ' selected' : '') + '>Featured</option>' +
              '<option value="price-asc"' + (filters.sort === 'price-asc' ? ' selected' : '') + '>Price: low to high</option>' +
              '<option value="price-desc"' + (filters.sort === 'price-desc' ? ' selected' : '') + '>Price: high to low</option>' +
              '<option value="title"' + (filters.sort === 'title' ? ' selected' : '') + '>Title: A–Z</option>' +
            '</select>' +
          '</div>' +
        '</div>' +

        '<div id="results"></div>' +
      '</div>' +
    '</section>';

  paintResults();

  /* Typing in the catalog box mirrors into the header box, and vice versa. */
  el('cat-q').addEventListener('input', function (event) {
    filters.q = event.target.value;
    el('finder-input').value = filters.q;
    paintResults();
    syncCatalogUrl();
  });

  el('cat-genre').addEventListener('change', function (event) {
    filters.genre = event.target.value;
    paintResults();
    syncCatalogUrl();
  });

  el('cat-sort').addEventListener('change', function (event) {
    filters.sort = event.target.value;
    paintResults();
    syncCatalogUrl();
  });
}

/* Repaints only the results block, so focus stays in whichever control the
   user is typing in. */
function paintResults() {
  const box = el('results');
  if (!box) return;

  const list = matchingBooks();
  const active = [];
  if (filters.q.trim()) active.push('“' + esc(filters.q.trim()) + '”');
  if (filters.genre !== 'all') active.push(esc(filters.genre));

  if (list.length === 0) {
    box.innerHTML =
      '<div class="blank">' +
        '<h2 class="blank__title">Nothing on that shelf</h2>' +
        '<p class="blank__text">' +
          'No books match ' + (active.length ? active.join(' in ') : 'those filters') + '. ' +
          'Try a different spelling, or clear the filters to see all ' + BOOKS.length + ' titles.' +
        '</p>' +
        '<button class="btn btn--accent" type="button" id="clear-filters">Clear filters</button>' +
      '</div>';

    el('clear-filters').addEventListener('click', function () {
      filters.q = '';
      filters.genre = 'all';
      filters.sort = 'featured';
      filters.shelf = 'all';
      el('finder-input').value = '';
      go('#/catalog');
    });
    return;
  }

  box.innerHTML =
    '<div class="resultbar">' +
      '<p><strong>' + list.length + '</strong> ' +
        (list.length === 1 ? 'book' : 'books') +
        (active.length ? ' matching ' + active.join(' in ') : '') +
      '</p>' +
    '</div>' +
    bookGrid(list);
}

/* --- view: product detail ------------------------------------------------ */

function renderDetail(id) {
  const book = findBook(id);

  if (!book) {
    renderNotFound();
    return;
  }

  view.innerHTML =
    '<section class="detail">' +
      '<div class="shell">' +
        '<nav class="crumbs" aria-label="Breadcrumb">' +
          icon('i-arrow-left') +
          '<a href="#/catalog">All books</a>' +
          '<span aria-hidden="true">/</span>' +
          '<span>' + esc(book.title) + '</span>' +
        '</nav>' +

        '<div class="detail__grid">' +
          '<div class="detail__art">' +
            '<img src="' + esc(book.cover) + '" alt="Cover of ' + esc(book.title) +
            ' by ' + esc(book.author) + '">' +
          '</div>' +

          '<div class="detail__info">' +
            '<a class="detail__genre" href="#/catalog?genre=' +
              encodeURIComponent(book.genre) + '">' + esc(book.genre) + '</a>' +
            '<h1 class="detail__title">' + esc(book.title) + '</h1>' +
            '<p class="detail__author">' + esc(book.author) + '</p>' +
            '<p class="detail__price">' + money(book.price) + '</p>' +
            '<p class="detail__blurb">' + esc(book.blurb) + '</p>' +

            '<div class="buyrow">' +
              '<div class="stepper">' +
                '<button class="stepper__btn" type="button" id="qty-down" ' +
                        'aria-label="Decrease quantity" disabled>−</button>' +
                '<span class="stepper__value" id="qty-value" ' +
                      'aria-live="polite" aria-label="Quantity">1</span>' +
                '<button class="stepper__btn" type="button" id="qty-up" ' +
                        'aria-label="Increase quantity">+</button>' +
              '</div>' +
              '<button class="btn btn--accent" type="button" id="detail-add">Add to cart</button>' +
              '<a class="btn btn--ghost" href="#/cart">View cart</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';

  let qty = 1;
  const valueBox = el('qty-value');
  const down = el('qty-down');

  function paintQty() {
    valueBox.textContent = qty;
    down.disabled = qty <= 1; // minimum of 1
  }

  el('qty-up').addEventListener('click', function () {
    qty += 1;
    paintQty();
  });

  down.addEventListener('click', function () {
    if (qty > 1) qty -= 1;
    paintQty();
  });

  el('detail-add').addEventListener('click', function () {
    Cart.add(book.id, qty);
    toast(qty + ' × ' + book.title + ' added to cart');
    qty = 1;
    paintQty();
  });
}

/* --- view: cart ---------------------------------------------------------- */

function renderCart() {
  const lines = Cart.detailed();

  if (lines.length === 0) {
    view.innerHTML =
      '<section class="cart">' +
        '<div class="shell">' +
          '<div class="cart__head">' +
            '<p class="eyebrow">Your haul</p>' +
            '<h1 class="cart__title">Cart</h1>' +
          '</div>' +
          '<div class="blank">' +
            '<h2 class="blank__title">Your cart is empty</h2>' +
            '<p class="blank__text">' +
              'Nothing has been carried out of the shop yet. Pick a volume and it will wait for you here.' +
            '</p>' +
            '<a class="btn btn--accent" href="#/catalog">Browse the shelves</a>' +
          '</div>' +
        '</div>' +
      '</section>';
    return;
  }

  const total = Cart.total();
  const count = Cart.count();

  view.innerHTML =
    '<section class="cart">' +
      '<div class="shell">' +
        '<div class="cart__head">' +
          '<p class="eyebrow">Your haul</p>' +
          '<h1 class="cart__title">Cart</h1>' +
        '</div>' +

        '<div class="cart__layout">' +
          '<div class="lines">' +
            lines.map(function (line) {
              return (
                '<div class="line">' +
                  '<div class="line__art">' +
                    '<img src="' + esc(line.book.cover) + '" alt="Cover of ' +
                    esc(line.book.title) + '">' +
                  '</div>' +
                  '<div class="line__main">' +
                    '<h2 class="line__title">' +
                      '<a href="#/book/' + esc(line.book.id) + '">' + esc(line.book.title) + '</a>' +
                    '</h2>' +
                    '<p class="line__author">' + esc(line.book.author) + '</p>' +
                    '<p class="line__unit">' + money(line.book.price) + ' each</p>' +
                  '</div>' +
                  '<div class="line__side">' +
                    '<span class="line__total">' + money(line.lineTotal) + '</span>' +
                    '<div class="line__controls">' +
                      '<div class="stepper stepper--sm">' +
                        '<button class="stepper__btn" type="button" data-dec="' + esc(line.id) + '" ' +
                                'aria-label="Decrease quantity of ' + esc(line.book.title) + '">−</button>' +
                        '<span class="stepper__value">' + line.qty + '</span>' +
                        '<button class="stepper__btn" type="button" data-inc="' + esc(line.id) + '" ' +
                                'aria-label="Increase quantity of ' + esc(line.book.title) + '">+</button>' +
                      '</div>' +
                      '<button class="line__remove" type="button" data-remove="' + esc(line.id) + '" ' +
                              'aria-label="Remove ' + esc(line.book.title) + ' from cart">' +
                        icon('i-trash') +
                      '</button>' +
                    '</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +

          '<aside class="summary">' +
            '<h2 class="summary__title">Order summary</h2>' +
            '<div class="summary__row"><span>Items</span><span>' + count + '</span></div>' +
            '<div class="summary__row"><span>Delivery</span><span>Free by raven</span></div>' +
            '<div class="summary__row summary__row--total"><span>Total</span><span>' +
              money(total) + '</span></div>' +
            '<a class="btn btn--accent btn--block" href="#/checkout">Proceed to checkout</a>' +
            '<p class="summary__note">Demo shop — no real payment is taken.</p>' +
          '</aside>' +
        '</div>' +
      '</div>' +
    '</section>';
}

/* --- view: checkout ------------------------------------------------------ */

function renderCheckout() {
  /* Checkout is only reachable with something in the cart. */
  if (Cart.isEmpty()) {
    view.innerHTML =
      '<section class="cart">' +
        '<div class="shell">' +
          '<div class="cart__head">' +
            '<p class="eyebrow">Checkout</p>' +
            '<h1 class="cart__title">Nothing to check out</h1>' +
          '</div>' +
          '<div class="blank">' +
            '<h2 class="blank__title">Your cart is empty</h2>' +
            '<p class="blank__text">' +
              'Add at least one book before checking out.' +
            '</p>' +
            '<a class="btn btn--accent" href="#/catalog">Browse the shelves</a>' +
          '</div>' +
        '</div>' +
      '</section>';
    return;
  }

  const lines = Cart.detailed();
  const total = Cart.total();

  view.innerHTML =
    '<section class="checkout">' +
      '<div class="shell">' +
        '<div class="cart__head">' +
          '<p class="eyebrow">Almost yours</p>' +
          '<h1 class="cart__title">Checkout</h1>' +
        '</div>' +

        '<div class="checkout__layout">' +
          '<form class="panel" id="checkout-form" novalidate>' +
            '<h2 class="panel__title">Delivery details</h2>' +
            '<p class="panel__sub">Checking out as a guest — no account needed.</p>' +

            '<div class="field">' +
              '<label for="co-name">Full name</label>' +
              '<input id="co-name" name="name" type="text" autocomplete="name" placeholder="Bilbo Baggins">' +
              '<span class="field__error" id="err-name"></span>' +
            '</div>' +

            '<div class="field">' +
              '<label for="co-email">Email</label>' +
              '<input id="co-email" name="email" type="email" autocomplete="email" placeholder="you@example.com">' +
              '<span class="field__error" id="err-email"></span>' +
            '</div>' +

            '<div class="field">' +
              '<label for="co-address">Delivery address</label>' +
              '<textarea id="co-address" name="address" autocomplete="street-address" ' +
                        'placeholder="Bag End, Bagshot Row, Hobbiton"></textarea>' +
              '<span class="field__error" id="err-address"></span>' +
            '</div>' +

            '<h2 class="panel__title">Payment</h2>' +
            '<div class="demoflag">' +
              '<span>' +
                '<strong>Demo payment field.</strong> Nothing is sent anywhere and no card is ' +
                'charged. Type any digits you like — this exists to complete the flow.' +
              '</span>' +
            '</div>' +

            '<div class="field">' +
              '<label for="co-card">Demo card number (not a real payment)</label>' +
              '<input id="co-card" name="card" type="text" inputmode="numeric" ' +
                     'autocomplete="off" placeholder="4242 4242 4242 4242">' +
              '<span class="field__error" id="err-card"></span>' +
            '</div>' +

            '<p class="formerror" id="checkout-error" role="alert"></p>' +
            '<button class="btn btn--accent btn--block" type="submit">Place order</button>' +
          '</form>' +

          '<aside class="summary">' +
            '<h2 class="summary__title">Your order</h2>' +
            '<div class="minilines">' +
              lines.map(function (line) {
                return '<div class="miniline">' +
                         '<span class="miniline__name"><strong>' + esc(line.book.title) +
                           '</strong> × ' + line.qty + '</span>' +
                         '<span class="miniline__amt">' + money(line.lineTotal) + '</span>' +
                       '</div>';
              }).join('') +
            '</div>' +
            '<div class="summary__row"><span>Delivery</span><span>Free by raven</span></div>' +
            '<div class="summary__row summary__row--total"><span>Total</span><span>' +
              money(total) + '</span></div>' +
            '<p class="summary__note">Demo shop — no real payment is taken.</p>' +
          '</aside>' +
        '</div>' +
      '</div>' +
    '</section>';

  el('checkout-form').addEventListener('submit', function (event) {
    event.preventDefault();

    const name = el('co-name');
    const email = el('co-email');
    const address = el('co-address');
    const card = el('co-card');

    const problems = [];

    function check(field, errorId, ok, message) {
      const box = el(errorId);
      if (ok) {
        box.textContent = '';
        field.removeAttribute('aria-invalid');
      } else {
        box.textContent = message;
        field.setAttribute('aria-invalid', 'true');
        problems.push(field);
      }
    }

    check(name, 'err-name', name.value.trim().length >= 2,
          'Enter the name the order should go to.');
    check(email, 'err-email', isValidEmail(email.value),
          'Enter a valid email address, like you@example.com.');
    check(address, 'err-address', address.value.trim().length >= 6,
          'Enter a delivery address.');
    check(card, 'err-card', card.value.replace(/\D/g, '').length >= 12,
          'Enter at least 12 digits. Any digits work — this is a demo field.');

    const banner = el('checkout-error');

    if (problems.length) {
      banner.textContent = 'Check the highlighted fields and try again.';
      problems[0].focus();
      return;
    }

    banner.textContent = '';

    /* Snapshot the order before the cart is emptied. */
    const order = {
      ref: 'MOR-' + Date.now().toString(36).toUpperCase().slice(-6),
      name: name.value.trim(),
      email: email.value.trim(),
      address: address.value.trim(),
      lines: Cart.detailed().map(function (line) {
        return {
          title: line.book.title,
          author: line.book.author,
          qty: line.qty,
          lineTotal: line.lineTotal
        };
      }),
      count: Cart.count(),
      total: Cart.total()
    };

    try {
      sessionStorage.setItem('moria_lastOrder', JSON.stringify(order));
    } catch (err) {
      console.warn('Could not store the order snapshot:', err);
    }

    Cart.clear();
    go('#/done');
  });
}

/* --- view: confirmation -------------------------------------------------- */

function renderDone() {
  let order = null;
  try {
    order = JSON.parse(sessionStorage.getItem('moria_lastOrder'));
  } catch (err) {
    order = null;
  }

  if (!order) {
    view.innerHTML =
      '<section class="cart">' +
        '<div class="shell">' +
          '<div class="blank">' +
            '<h2 class="blank__title">No recent order</h2>' +
            '<p class="blank__text">' +
              'There is no order to show in this browser session. Place one and the ' +
              'confirmation will appear here.' +
            '</p>' +
            '<a class="btn btn--accent" href="#/catalog">Browse the shelves</a>' +
          '</div>' +
        '</div>' +
      '</section>';
    return;
  }

  view.innerHTML =
    '<section class="done shell">' +
      '<div class="done__seal">' + icon('i-check') + '</div>' +
      '<p class="eyebrow">Order placed</p>' +
      '<h1 class="done__title">Thanks for reading with Moria Bookshop</h1>' +
      '<p class="done__text">' +
        'A confirmation would normally go to <strong>' + esc(order.email) + '</strong>. ' +
        'This is a demo shop, so no email is sent and nothing was charged.' +
      '</p>' +
      '<p class="done__ref">Order ' + esc(order.ref) + '</p>' +

      '<div class="panel done__panel">' +
        '<h2 class="panel__title">Order summary</h2>' +
        '<p class="panel__sub">Delivering to ' + esc(order.name) + ' · ' + esc(order.address) + '</p>' +
        '<div class="minilines">' +
          order.lines.map(function (line) {
            return '<div class="miniline">' +
                     '<span class="miniline__name"><strong>' + esc(line.title) +
                       '</strong> × ' + line.qty + '</span>' +
                     '<span class="miniline__amt">' + money(line.lineTotal) + '</span>' +
                   '</div>';
          }).join('') +
        '</div>' +
        '<div class="summary__row"><span>Items</span><span>' + order.count + '</span></div>' +
        '<div class="summary__row"><span>Delivery</span><span>Free by raven</span></div>' +
        '<div class="summary__row summary__row--total"><span>Total paid</span><span>' +
          money(order.total) + '</span></div>' +
      '</div>' +

      '<div class="done__actions">' +
        '<a class="btn btn--accent" href="#/catalog">Keep browsing</a>' +
        '<a class="btn btn--ghost" href="#/">Back to home</a>' +
      '</div>' +
    '</section>';
}

/* --- view: contact ------------------------------------------------------- */

/* 118 Akaki Tsereteli Ave, Didube, Tbilisi — geocoded via OpenStreetMap. */
const SHOP = {
  email: 'moriabookshop@gmail.com',
  phone: '+995 598 74 83 02',
  phoneHref: '+995598748302',
  street: '118 Akaki Tsereteli Avenue',
  area: 'Didube, Tbilisi 0119, Georgia',
  lat: 41.7401,
  lon: 44.7798
};

function mapEmbedUrl() {
  /* A small box around the shop, with a pin dropped on it. */
  const box = [
    (SHOP.lon - 0.010).toFixed(4), (SHOP.lat - 0.005).toFixed(4),
    (SHOP.lon + 0.010).toFixed(4), (SHOP.lat + 0.005).toFixed(4)
  ].join('%2C');

  return 'https://www.openstreetmap.org/export/embed.html?bbox=' + box +
         '&layer=mapnik&marker=' + SHOP.lat + '%2C' + SHOP.lon;
}

function renderContact() {
  view.innerHTML =
    '<section class="contact">' +
      '<div class="shell">' +
        '<div class="section-head">' +
          '<div>' +
            '<p class="eyebrow">Come and find us</p>' +
            '<h1 class="section-head__title">Contact</h1>' +
          '</div>' +
        '</div>' +

        '<div class="contact__grid">' +
          '<div class="contact__details">' +

            '<a class="infocard" href="mailto:' + SHOP.email + '">' +
              '<span class="infocard__icon">' + icon('i-mail') + '</span>' +
              '<span class="infocard__body">' +
                '<span class="infocard__label">Email</span>' +
                '<span class="infocard__value">' + SHOP.email + '</span>' +
                '<span class="infocard__hint">We answer within a day</span>' +
              '</span>' +
            '</a>' +

            '<a class="infocard" href="tel:' + SHOP.phoneHref + '">' +
              '<span class="infocard__icon">' + icon('i-phone') + '</span>' +
              '<span class="infocard__body">' +
                '<span class="infocard__label">Phone</span>' +
                '<span class="infocard__value">' + SHOP.phone + '</span>' +
                '<span class="infocard__hint">Mon–Sat, 10:00–20:00</span>' +
              '</span>' +
            '</a>' +

            '<div class="infocard infocard--static">' +
              '<span class="infocard__icon">' + icon('i-pin') + '</span>' +
              '<span class="infocard__body">' +
                '<span class="infocard__label">Address</span>' +
                '<span class="infocard__value">' + SHOP.street + '</span>' +
                '<span class="infocard__hint">' + SHOP.area + '</span>' +
              '</span>' +
            '</div>' +

            '<a class="btn btn--accent contact__directions" ' +
               'href="https://www.openstreetmap.org/?mlat=' + SHOP.lat +
               '&amp;mlon=' + SHOP.lon + '#map=17/' + SHOP.lat + '/' + SHOP.lon + '" ' +
               'target="_blank" rel="noopener noreferrer">Get directions</a>' +
          '</div>' +

          '<div class="contact__map">' +
            '<iframe class="contact__frame" src="' + mapEmbedUrl() + '" ' +
                    'loading="lazy" referrerpolicy="no-referrer-when-downgrade" ' +
                    'title="Map showing Moria Bookshop at ' + SHOP.street + ', ' + SHOP.area + '">' +
            '</iframe>' +
            '<p class="contact__mapnote">' +
              'Pinned at ' + SHOP.street + '. Map data © ' +
              '<a href="https://www.openstreetmap.org/copyright" target="_blank" ' +
                 'rel="noopener noreferrer">OpenStreetMap</a> contributors.' +
            '</p>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
}

/* --- view: unknown route ------------------------------------------------- */

function renderNotFound() {
  view.innerHTML =
    '<section class="cart">' +
      '<div class="shell">' +
        '<div class="blank">' +
          '<h2 class="blank__title">That page is not in the mines</h2>' +
          '<p class="blank__text">' +
            'The link you followed does not lead anywhere in this shop.' +
          '</p>' +
          '<a class="btn btn--accent" href="#/catalog">Browse the shelves</a>' +
        '</div>' +
      '</div>' +
    '</section>';
}

/* =========================================================================
   Header behaviour
   ========================================================================= */

function paintCartBadge(animate) {
  const badge = el('cart-badge');
  const count = Cart.count();

  badge.textContent = count;
  badge.hidden = count === 0;

  if (animate && count > 0) {
    badge.classList.remove('is-bumped');
    void badge.offsetWidth;
    badge.classList.add('is-bumped');
  }
}

function paintThemeToggle() {
  const dark = Theme.current() === 'dark';
  const button = el('theme-toggle');

  button.setAttribute('aria-pressed', String(dark));
  button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  button.title = dark ? 'Light theme' : 'Dark theme';
}

function paintAuthState() {
  const loggedIn = Auth.isLoggedIn();
  el('account-dot').hidden = !loggedIn;
  el('account-name').textContent = Auth.name();
  el('account-btn').setAttribute(
    'aria-label',
    loggedIn ? 'Account — signed in as ' + Auth.name() : 'Sign in'
  );
  if (!loggedIn) closeAccountMenu();
}

function closeAccountMenu() {
  const menu = el('account-menu');
  if (menu) {
    menu.hidden = true;
    el('account-btn').setAttribute('aria-expanded', 'false');
  }
}

function closeMobileNav() {
  el('mainnav').classList.remove('is-open');
  el('burger').setAttribute('aria-expanded', 'false');
  el('finder').classList.remove('is-open');
  el('search-toggle').setAttribute('aria-expanded', 'false');
}

/* --- header search dropdown ---------------------------------------------- */

/* Show at most this many books inline; beyond it, offer "See all". */
const SUGGEST_LIMIT = 3;

function searchBooks(query) {
  const needle = String(query).trim().toLowerCase();
  if (!needle) return [];

  return BOOKS.filter(function (book) {
    return (book.title + ' ' + book.author).toLowerCase().indexOf(needle) !== -1;
  });
}

function hideSuggest() {
  const box = el('suggest');
  if (!box) return;
  box.hidden = true;
  box.innerHTML = '';
  el('finder-input').setAttribute('aria-expanded', 'false');
}

function paintSuggest(query) {
  const box = el('suggest');
  const term = String(query).trim();

  if (!term) return hideSuggest();

  const hits = searchBooks(term);
  const shown = hits.slice(0, SUGGEST_LIMIT);

  if (hits.length === 0) {
    box.innerHTML =
      '<p class="suggest__empty">' +
        'No books match <strong>' + esc(term) + '</strong>.' +
      '</p>' +
      '<button class="suggest__all" type="button" data-see-all>Browse all books</button>';
  } else {
    box.innerHTML =
      '<ul class="suggest__list">' +
        shown.map(function (book) {
          return (
            '<li>' +
              '<a class="suggest__row" href="#/book/' + esc(book.id) + '">' +
                '<img class="suggest__art" src="' + esc(book.cover) + '" alt="" loading="lazy">' +
                '<span class="suggest__text">' +
                  '<span class="suggest__title">' + esc(book.title) + '</span>' +
                  '<span class="suggest__author">' + esc(book.author) + '</span>' +
                '</span>' +
                '<span class="suggest__price">' + money(book.price) + '</span>' +
              '</a>' +
            '</li>'
          );
        }).join('') +
      '</ul>' +
      (hits.length > SUGGEST_LIMIT
        ? '<button class="suggest__all" type="button" data-see-all>' +
            'See all ' + hits.length + ' results' +
          '</button>'
        : '');
  }

  box.hidden = false;
  el('finder-input').setAttribute('aria-expanded', 'true');
}

/* Hand the query over to the full catalog view. */
function seeAllResults(query) {
  const term = String(query).trim();
  filters.q = term;
  filters.genre = 'all';
  filters.shelf = 'all';
  filters.sort = 'featured';

  hideSuggest();
  closeMobileNav();
  go('#/catalog' + (term ? '?q=' + encodeURIComponent(term) : ''));
}

/* --- login modal --------------------------------------------------------- */

let lastFocused = null;

/* Swap between the two panes without closing the dialog. */
function showModalPane(which) {
  const registering = which === 'register';

  el('pane-signin').hidden = registering;
  el('pane-register').hidden = !registering;
  /* the register pane gets a wider, tighter, two-column layout */
  el('login-modal').classList.toggle('is-register', registering);
  el('modal-title').textContent = registering ? 'Create account' : 'Sign in';
  el('modal-eyebrow').textContent = registering ? 'Join the army of readers' : 'Speak, friend';

  clearModalErrors();
  (registering ? el('reg-username') : el('login-email')).focus();
}

function clearModalErrors() {
  el('login-modal').querySelectorAll('.field__error, .formerror').forEach(function (node) {
    node.textContent = '';
  });
  el('login-modal').querySelectorAll('[aria-invalid]').forEach(function (node) {
    node.removeAttribute('aria-invalid');
  });
}

function openLogin() {
  lastFocused = document.activeElement;
  el('login-modal').hidden = false;
  el('login-form').reset();
  el('register-form').reset();
  showModalPane('signin');
}

function closeLogin() {
  el('login-modal').hidden = true;
  if (lastFocused) lastFocused.focus();
}

/* =========================================================================
   Wiring
   ========================================================================= */

function wireHeader() {
  /* Typing shows a quick-results dropdown rather than jumping straight to the
     catalog. "See all" (or Enter) is what actually navigates. */
  el('finder-input').addEventListener('input', function (event) {
    paintSuggest(event.target.value);

    /* If the catalog is already open behind the dropdown, keep it in step so
       the page and the header never disagree. */
    if (parseHash().path === '/catalog') {
      filters.q = event.target.value;
      filters.shelf = 'all';
      const mirror = el('cat-q');
      if (mirror) mirror.value = filters.q;
      if (document.querySelector('.section-head__title')) renderCatalog();
      syncCatalogUrl();
    }
  });

  /* Enter goes to the full results, same as "See all". */
  el('finder').addEventListener('submit', function (event) {
    event.preventDefault();
    seeAllResults(el('finder-input').value);
  });

  el('finder-input').addEventListener('keydown', function (event) {
    if (event.key === 'Escape') hideSuggest();
  });

  /* Re-open the dropdown when focusing a box that already has a query. */
  el('finder-input').addEventListener('focus', function (event) {
    if (event.target.value.trim()) paintSuggest(event.target.value);
  });

  /* Clicking anywhere outside the search closes it. */
  document.addEventListener('click', function (event) {
    if (!event.target.closest('.finder')) hideSuggest();
  });

  /* mobile search toggle */
  el('search-toggle').addEventListener('click', function () {
    const finder = el('finder');
    const open = finder.classList.toggle('is-open');
    this.setAttribute('aria-expanded', String(open));
    if (open) el('finder-input').focus();
  });

  /* burger */
  el('burger').addEventListener('click', function () {
    const nav = el('mainnav');
    const open = nav.classList.toggle('is-open');
    this.setAttribute('aria-expanded', String(open));
  });

  /* light / dark theme */
  el('theme-toggle').addEventListener('click', function () {
    const next = Theme.toggle();
    paintThemeToggle();
    toast(next === 'dark' ? 'Dark theme on' : 'Light theme on');
  });

  /* account: modal when logged out, menu when logged in */
  el('account-btn').addEventListener('click', function (event) {
    event.stopPropagation();

    if (!Auth.isLoggedIn()) {
      openLogin();
      return;
    }
    const menu = el('account-menu');
    const nowOpen = menu.hidden;
    menu.hidden = !nowOpen;
    this.setAttribute('aria-expanded', String(nowOpen));
  });

  el('logout-btn').addEventListener('click', function () {
    Auth.logout();
    closeAccountMenu();
    toast('Signed out');
  });

  /* close the account menu on an outside click */
  document.addEventListener('click', function (event) {
    if (!event.target.closest('.account')) closeAccountMenu();
  });

  /* sticky header shadow */
  window.addEventListener('scroll', function () {
    el('masthead').classList.toggle('is-stuck', window.scrollY > 8);
  }, { passive: true });

  /* close the mobile nav after tapping a link */
  el('mainnav').addEventListener('click', function (event) {
    if (event.target.closest('a')) closeMobileNav();
  });
}

function wireLogin() {
  /* The close button is the only way out — no backdrop click, no Escape. */
  el('close-modal').addEventListener('click', closeLogin);

  el('show-register').addEventListener('click', function () { showModalPane('register'); });
  el('show-signin').addEventListener('click', function () { showModalPane('signin'); });

  /* show/hide password, carried over from the original sign-up form */
  document.querySelectorAll('[data-peek]').forEach(function (button) {
    button.addEventListener('click', function () {
      const input = el(button.dataset.peek);
      const revealed = input.type === 'text';
      input.type = revealed ? 'password' : 'text';
      button.textContent = revealed ? 'Show' : 'Hide';
      button.setAttribute('aria-label', revealed ? 'Show password' : 'Hide password');
    });
  });

  wireRegister();

  el('fill-demo').addEventListener('click', function () {
    el('login-email').value = DEMO_USER.email;
    el('login-password').value = DEMO_USER.password;
    el('login-error').textContent = '';
    el('login-password').focus();
  });

  el('login-form').addEventListener('submit', function (event) {
    event.preventDefault();

    const email = el('login-email').value;
    const password = el('login-password').value;
    const error = el('login-error');

    if (!email.trim() || !password) {
      error.textContent = 'Enter both an email and a password.';
      return;
    }

    if (Auth.login(email, password)) {
      error.textContent = '';
      closeLogin();
      toast('Signed in as ' + Auth.name());
    } else {
      error.textContent = 'Incorrect email or password.';
      el('login-password').select();
    }
  });

  /* Escape still dismisses the account dropdown, but deliberately not the
     dialog — that closes only via its close button. */
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeAccountMenu();
  });
}

/* --- create account ------------------------------------------------------ */

function wireRegister() {
  el('register-form').addEventListener('submit', function (event) {
    event.preventDefault();

    const username = el('reg-username');
    const email = el('reg-email');
    const password = el('reg-password');
    const password2 = el('reg-password2');
    const race = el('register-form').querySelector('input[name="race"]:checked');

    const problems = [];

    function check(field, errorId, ok, message) {
      el(errorId).textContent = ok ? '' : message;
      if (field) {
        if (ok) field.removeAttribute('aria-invalid');
        else field.setAttribute('aria-invalid', 'true');
      }
      if (!ok) problems.push(field);
    }

    /* Every field is required. */
    check(username, 'err-username', username.value.trim().length >= 4,
          'Enter at least 4 characters.');

    let emailOk = true;
    let emailMessage = '';
    if (!email.value.trim()) {
      emailOk = false;
      emailMessage = 'Enter your email address.';
    } else if (!isValidEmail(email.value)) {
      emailOk = false;
      emailMessage = 'Enter a valid email address, like you@example.com.';
    } else if (email.value.trim().toLowerCase() === DEMO_USER.email || Accounts.exists(email.value)) {
      emailOk = false;
      emailMessage = 'That email already has an account. Sign in instead.';
    }
    check(email, 'err-reg-email', emailOk, emailMessage);

    check(password, 'err-password', password.value.length >= 6,
          'Use at least 6 characters.');

    check(password2, 'err-password2',
          password2.value.length > 0 && password2.value === password.value,
          password2.value.length === 0 ? 'Repeat your password.' : 'Passwords do not match.');

    check(null, 'err-race', Boolean(race), 'Choose your race.');

    const banner = el('register-error');

    if (problems.length || !race) {
      banner.textContent = 'Check the highlighted fields and try again.';
      const first = problems.find(Boolean);
      if (first) first.focus();
      else el('register-form').querySelector('input[name="race"]').focus();
      return;
    }

    banner.textContent = '';

    const account = Accounts.create({
      username: username.value,
      email: email.value,
      password: password.value,
      race: race.value
    });

    /* Creating an account signs you straight in. */
    Auth.start(account.username);
    closeLogin();
    toast('Welcome to Moria, ' + account.username);
  });
}

function wireNewsletter() {
  el('signup-form').addEventListener('submit', function (event) {
    event.preventDefault();

    const input = el('signup-email');
    const message = el('signup-msg');
    const value = input.value.trim();

    message.classList.remove('is-ok', 'is-bad');

    if (!value) {
      message.textContent = 'Enter your email address first.';
      message.classList.add('is-bad');
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }

    if (!isValidEmail(value)) {
      message.textContent = 'That does not look like a valid email address.';
      message.classList.add('is-bad');
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }

    input.removeAttribute('aria-invalid');

    const result = Subscribers.add(value);
    if (result === 'duplicate') {
      message.textContent = "You're already on the list.";
      message.classList.add('is-ok');
    } else {
      message.textContent = "Thanks, you're on the list!";
      message.classList.add('is-ok');
    }
    input.value = '';
  });
}

/* Add-to-cart buttons are created by the router, so listen at the document
   level rather than rebinding after every render. */
function wireDelegates() {
  document.addEventListener('click', function (event) {
    const add = event.target.closest('[data-add]');
    if (add) {
      const book = findBook(add.dataset.add);
      Cart.add(book.id, 1);
      toast(book.title + ' added to cart');
      return;
    }

    const inc = event.target.closest('[data-inc]');
    if (inc) {
      const item = Cart.all().find(function (i) { return i.id === inc.dataset.inc; });
      if (item) Cart.setQty(item.id, item.qty + 1);
      renderCart();
      return;
    }

    const dec = event.target.closest('[data-dec]');
    if (dec) {
      const item = Cart.all().find(function (i) { return i.id === dec.dataset.dec; });
      if (item) Cart.setQty(item.id, item.qty - 1);
      renderCart();
      return;
    }

    const seeAll = event.target.closest('[data-see-all]');
    if (seeAll) {
      seeAllResults(el('finder-input').value);
      return;
    }

    /* Picking a book from the dropdown closes it. */
    if (event.target.closest('.suggest__row')) {
      hideSuggest();
      return;
    }

    const remove = event.target.closest('[data-remove]');
    if (remove) {
      const book = findBook(remove.dataset.remove);
      Cart.remove(remove.dataset.remove);
      renderCart();
      toast(book.title + ' removed from cart');
    }
  });
}

/* --- boot ---------------------------------------------------------------- */

function hideLoader() {
  const loader = el('loader');
  loader.classList.add('is-gone');
  setTimeout(function () {
    loader.hidden = true;
  }, 600);
}

document.addEventListener('cart:changed', function () {
  paintCartBadge(true);
});

document.addEventListener('auth:changed', paintAuthState);

window.addEventListener('hashchange', function () {
  router();
  /* Don't yank the page back to the top when the hash is an in-page anchor —
     the browser is already scrolling down to the footer. */
  if (parseHash().path !== 'contact') {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
});

el('year').textContent = new Date().getFullYear();

wireHeader();
wireLogin();
wireNewsletter();
wireDelegates();

paintCartBadge(false);
paintAuthState();
paintThemeToggle();
router();

window.addEventListener('load', function () {
  setTimeout(hideLoader, 700);
});

/* Belt and braces: if the load event already fired, don't leave the dragon up. */
if (document.readyState === 'complete') {
  setTimeout(hideLoader, 700);
}
