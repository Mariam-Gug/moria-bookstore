/* =========================================================================
   Moria Bookshop — state layer
   -------------------------------------------------------------------------
   Everything persists to localStorage. There is no backend and no real
   account system: the login below is a hardcoded demo credential pair, and
   the "payment" field at checkout is never read. This is deliberate — the
   assignment calls for a simulated shop, not a production one.
   ========================================================================= */

const KEYS = {
  cart: 'moria_cart',
  loggedIn: 'moria_loggedIn',
  subscribers: 'moria_subscribers',
  accounts: 'moria_accounts',
  currentUser: 'moria_currentUser',
  theme: 'moria_theme'
};

/* The one demo account. Shown in the login modal, since there is no
   registration flow and a tester has no other way to know it. */
const DEMO_USER = {
  email: 'reader@moria.com',
  password: 'dragonfire123',
  name: 'reader'
};

/* --- low-level helpers -------------------------------------------------- */

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (err) {
    // Corrupted or unavailable storage shouldn't take the page down.
    console.warn('Could not read ' + key + ' from localStorage:', err);
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('Could not write ' + key + ' to localStorage:', err);
  }
}

/* --- cart --------------------------------------------------------------- */
/* Shape: [{ id, qty }] — book details are looked up from BOOKS by id so the
   cart never holds a stale copy of a price. */

const Cart = {
  all() {
    const items = read(KEYS.cart, []);
    if (!Array.isArray(items)) return [];
    // Drop anything that no longer matches a real book.
    return items.filter(function (item) {
      return item && findBook(item.id) && Number(item.qty) > 0;
    });
  },

  save(items) {
    write(KEYS.cart, items);
    document.dispatchEvent(new CustomEvent('cart:changed'));
  },

  add(id, qty) {
    const amount = Math.max(1, parseInt(qty, 10) || 1);
    const items = Cart.all();
    const existing = items.find(function (item) {
      return item.id === id;
    });

    if (existing) {
      existing.qty += amount;
    } else {
      items.push({ id: id, qty: amount });
    }
    Cart.save(items);
  },

  setQty(id, qty) {
    const amount = parseInt(qty, 10);
    if (amount <= 0) return Cart.remove(id);

    const items = Cart.all();
    const existing = items.find(function (item) {
      return item.id === id;
    });
    if (existing) {
      existing.qty = amount;
      Cart.save(items);
    }
  },

  remove(id) {
    Cart.save(
      Cart.all().filter(function (item) {
        return item.id !== id;
      })
    );
  },

  clear() {
    Cart.save([]);
  },

  /* Cart lines joined with book data, ready to render. */
  detailed() {
    return Cart.all().map(function (item) {
      const book = findBook(item.id);
      return {
        id: item.id,
        qty: item.qty,
        book: book,
        lineTotal: book.price * item.qty
      };
    });
  },

  count() {
    return Cart.all().reduce(function (sum, item) {
      return sum + item.qty;
    }, 0);
  },

  total() {
    return Cart.detailed().reduce(function (sum, line) {
      return sum + line.lineTotal;
    }, 0);
  },

  isEmpty() {
    return Cart.all().length === 0;
  }
};

/* --- account (demo only) ------------------------------------------------ */

/* Accounts created through the sign-up form. Passwords are stored in plain
   text in localStorage, which is fine only because this is a local demo with
   no real data behind it — never do this against a real service. */
const Accounts = {
  all() {
    const list = read(KEYS.accounts, []);
    return Array.isArray(list) ? list : [];
  },

  find(email) {
    const clean = String(email).trim().toLowerCase();
    return Accounts.all().find(function (account) {
      return account.email === clean;
    });
  },

  exists(email) {
    return Boolean(Accounts.find(email));
  },

  create(details) {
    const account = {
      username: String(details.username).trim(),
      email: String(details.email).trim().toLowerCase(),
      password: String(details.password),
      race: details.race
    };

    const list = Accounts.all();
    list.push(account);
    write(KEYS.accounts, list);
    return account;
  }
};

const Auth = {
  isLoggedIn() {
    return read(KEYS.loggedIn, false) === true;
  },

  /* Returns true on success, false on a credential mismatch. Checks the
     built-in demo pair first, then anything created through sign-up. */
  login(email, password) {
    const clean = String(email).trim().toLowerCase();

    if (clean === DEMO_USER.email && String(password) === DEMO_USER.password) {
      Auth.start(DEMO_USER.name);
      return true;
    }

    const account = Accounts.find(clean);
    if (account && account.password === String(password)) {
      Auth.start(account.username);
      return true;
    }

    return false;
  },

  /* Opens a session for a named user. */
  start(username) {
    write(KEYS.loggedIn, true);
    write(KEYS.currentUser, username);
    document.dispatchEvent(new CustomEvent('auth:changed'));
  },

  logout() {
    write(KEYS.loggedIn, false);
    write(KEYS.currentUser, null);
    document.dispatchEvent(new CustomEvent('auth:changed'));
  },

  name() {
    return read(KEYS.currentUser, null) || DEMO_USER.name;
  }
};

/* --- newsletter --------------------------------------------------------- */

const Subscribers = {
  all() {
    const list = read(KEYS.subscribers, []);
    return Array.isArray(list) ? list : [];
  },

  /* Returns 'added' | 'duplicate' so the UI can say something accurate. */
  add(email) {
    const clean = String(email).trim().toLowerCase();
    const list = Subscribers.all();

    if (list.indexOf(clean) !== -1) return 'duplicate';

    list.push(clean);
    write(KEYS.subscribers, list);
    return 'added';
  }
};

/* --- theme --------------------------------------------------------------- */

/* The initial value is applied by an inline script in index.html before the
   first paint; this just reads and flips it from there. */
const Theme = {
  current() {
    return document.documentElement.getAttribute('data-theme') === 'dark'
      ? 'dark'
      : 'light';
  },

  set(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    write(KEYS.theme, next);
    document.dispatchEvent(new CustomEvent('theme:changed'));
    return next;
  },

  toggle() {
    return Theme.set(Theme.current() === 'dark' ? 'light' : 'dark');
  }
};

/* --- shared utilities --------------------------------------------------- */

function findBook(id) {
  return BOOKS.find(function (book) {
    return book.id === id;
  });
}

function money(amount) {
  return '$' + Number(amount).toFixed(2);
}

/* Email regex carried over from the original site's validation. */
const EMAIL_PATTERN =
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

function isValidEmail(value) {
  return EMAIL_PATTERN.test(String(value).trim());
}
