import { request } from './api.js';
import { statusText, translateMessage } from './state.js';

const content = document.querySelector('#content');
const status = document.querySelector('#status');
const error = document.querySelector('#error');
const title = document.querySelector('#title');
const navigation = document.querySelector('#navigation');
const footer = document.querySelector('footer');
const path = window.location.pathname;
const language = document.querySelector('#language');
const bg = document.documentElement?.lang === 'bg' && localStorage.getItem('language') !== 'en';
const labelFor = (english, bulgarian) => bg ? bulgarian : english;
const locale = bg ? 'bg-BG' : 'en';
if (language) {
  document.documentElement.lang = bg ? 'bg' : 'en';
  language.textContent = bg ? 'EN' : 'БГ';
  language.setAttribute('aria-label', bg ? 'Switch to English' : 'Превключи на български');
  language.addEventListener('click', () => {
    localStorage.setItem('language', bg ? 'en' : 'bg');
    window.location.reload();
  });
}
const formatDate = value => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

function node(tag, text = '', classes = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = classes;
  return element;
}

function link(text, href, classes = 'btn btn-outline-secondary') {
  const anchor = node('a', text, classes);
  anchor.href = href;
  return anchor;
}

function show(titleText) {
  title.textContent = titleText;
  document.title = titleText + ' · Club Events';
}

function feedback(phase, message) {
  const text = statusText(phase, message);
  const localized = bg ? translateMessage(text) : text;
  error.hidden = phase !== 'error';
  error.textContent = phase === 'error' ? localized : '';
  status.textContent = phase === 'error' ? '' : localized;
  content.setAttribute('aria-busy', String(phase === 'loading'));
}

function action(label, work, classes = 'btn btn-primary') {
  const button = node('button', label, classes);
  button.type = 'button';
  button.addEventListener('click', () => perform(button, work));
  return button;
}

async function perform(button, work) {
  button.disabled = true;
  feedback('loading');
  try {
    feedback('success', await work());
  } catch (failure) {
    feedback('error', failure.message);
  } finally {
    button.disabled = false;
  }
}

function panel(tag = 'div') {
  return node(tag, '', 'panel narrow');
}

function field(form, name, label, type = 'text', options) {
  const group = node('div', '', 'mb-3');
  const caption = node('label', label, 'form-label');
  const input = node(options ? 'select' : type === 'textarea' ? 'textarea' : 'input');
  input.name = name;
  input.id = 'field-' + name;
  caption.htmlFor = input.id;
  input.required = true;
  input.className = options ? 'form-select' : 'form-control';
  if (input.tagName === 'INPUT') input.type = type;
  for (const item of options || []) {
    const option = node('option', item.name);
    option.value = item.id;
    input.append(option);
  }
  group.append(caption, input);
  form.append(group);
  return input;
}

function submit(form, label, work) {
  const button = node('button', label, 'btn btn-primary');
  button.type = 'submit';
  form.append(button);
  form.addEventListener('submit', event => {
    event.preventDefault();
    perform(button, () => work(Object.fromEntries(new FormData(form))));
  });
}

function authPage(registering) {
  document.querySelector('#main')?.classList.add('auth');
  show(registering ? labelFor('Create an account', 'Създай профил') : labelFor('Welcome back', 'Добре дошли'));
  title.after(node('p', registering ? labelFor('Join your student community.', 'Стани част от студентската общност.') : labelFor('Sign in to explore student events.', 'Влез, за да разгледаш събитията на клубовете.'), 'subtitle'));
  const google = link(labelFor('Sign in with Google', 'Вход с Google'), '/auth/google/login', 'btn google');
  if (!registering) content.append(google, node('div', labelFor('or use your email', 'или с имейл'), 'divider'));
  const form = panel('form');
  if (registering) field(form, 'name', labelFor('Name', 'Име')).autocomplete = 'name';
  const email = field(form, 'email', labelFor('Email address', 'Имейл'), 'email');
  email.autocomplete = 'email';
  email.placeholder = 'you@example.com';
  const password = field(form, 'password', labelFor('Password', 'Парола'), 'password');
  password.autocomplete = registering ? 'new-password' : 'current-password';
  password.placeholder = registering ? labelFor('At least 8 characters', 'Поне 8 знака') : labelFor('Enter your password', 'Въведи паролата си');
  if (registering) password.minLength = 8;
  const toggle = node('button', labelFor('Show', 'Покажи'), 'reveal');
  toggle.type = 'button';
  toggle.setAttribute('aria-controls', password.id);
  toggle.addEventListener('click', () => {
    password.type = password.type === 'password' ? 'text' : 'password';
    toggle.textContent = password.type === 'password' ? labelFor('Show', 'Покажи') : labelFor('Hide', 'Скрий');
  });
  password.parentElement.append(toggle);
  submit(form, registering ? labelFor('Create account', 'Създай профил') : labelFor('Sign in', 'Вход'), async data => {
    const result = await request('/api/auth/' + (registering ? 'register' : 'login'), 'POST', data);
    if (!registering) window.location.assign(result.next);
    if (registering) form.reset();
    return result.message || labelFor('Signed in.', 'Успешен вход.');
  });
  const switchPage = node('p', registering ? labelFor('Already have an account? ', 'Вече имаш профил? ') : labelFor('New to Club Events? ', 'Нямаш профил? '), 'switch-page');
  switchPage.append(link(registering ? labelFor('Sign in', 'Вход') : labelFor('Create an account', 'Създай профил'), registering ? '/login' : '/register', 'switch-link'));
  content.append(form, switchPage);
}

function nav(user) {
  navigation.append(link(labelFor('Events', 'Събития'), '/events', 'btn btn-link'));
  if (user.role === 'student') navigation.append(link(labelFor('My registrations', 'Моите записвания'), '/my-registrations', 'btn btn-link'));
  if (user.role === 'organizer') navigation.append(link(labelFor('Create event', 'Създай събитие'), '/organizer/events/new', 'btn btn-link'));
  navigation.append(action(labelFor('Link Google', 'Свържи с Google'), async () => {
    const result = await request('/auth/google/link', 'POST');
    window.location.assign(result.next);
  }, 'btn btn-outline-secondary'));
  navigation.append(action(labelFor('Sign out', 'Изход'), async () => {
    const result = await request('/api/auth/logout', 'POST');
    window.location.assign(result.next);
  }, 'btn btn-outline-secondary'));
}

async function upcoming() {
  show(labelFor('Upcoming events', 'Предстоящи събития'));
  const events = await request('/api/events');
  if (!events.length) return feedback('empty', labelFor('No upcoming events. Check back soon.', 'Все още няма предстоящи събития. Провери отново по-късно.'));
  const grid = node('div', '', 'row g-4');
  for (const event of events) {
    const column = node('div', '', 'col-md-6 col-lg-4');
    const card = node('article', '', 'panel event-card');
    const banner = node('div', '', 'banner');
    const date = new Date(event.starts_at);
    banner.append(node('span', date.toLocaleString(locale, { month: bg ? 'long' : 'short' }).slice(0, 3), 'month'),
      node('strong', String(date.getDate())));
    card.append(banner, node('p', event.club, 'club'), node('h2', event.title),
      node('p', formatDate(event.starts_at), 'when'),
      node('p', event.venue, 'where'),
      node('p', event.remaining + (event.remaining === 1 ? labelFor(' seat available', ' свободно място') : labelFor(' seats available', ' свободни места')),
        event.remaining ? 'seats' : 'seats full'),
      link(labelFor('Event details', 'Виж събитието'), '/events/' + event.id, 'btn btn-outline-secondary mt-auto align-self-start'));
    column.append(card);
    grid.append(column);
  }
  content.append(grid);
  feedback('ready');
}

async function details(id, user) {
  const event = await request('/api/events/' + id);
  feedback('ready');
  show(event.title);
  const card = panel();
  card.className += ' details';
  const seats = node('p', '', 'seats');
  const updateSeats = remaining => { seats.textContent = labelFor(remaining + ' of ' + event.capacity + ' seats available', 'Свободни места: ' + remaining + ' от ' + event.capacity); };
  updateSeats(event.remaining);
  card.append(node('p', formatDate(event.starts_at) + ' · ' + event.venue + ' · ' + event.address),
    node('p', event.description, 'event-description'), seats);
  if (user.role === 'student') {
    const book = action(labelFor('Reserve a seat', 'Запази място'), async () => {
      await request('/api/events/' + id + '/registrations', 'POST');
      book.remove();
      card.append(link(labelFor('My registrations', 'Моите записвания'), '/my-registrations'));
      try {
        updateSeats((await request('/api/events/' + id)).remaining);
      } catch {
        seats.textContent = labelFor('Refresh this page to see the updated seat count.', 'Презареди страницата за актуалния брой места.');
      }
      return labelFor('Your seat is reserved.', 'Мястото ти е запазено.');
    });
    card.append(book);
  }
  if (user.id === event.organizer_id) card.append(link(labelFor('Edit event', 'Редактирай събитието'), '/organizer/events/' + id + '/edit'));
  content.append(card);
}

async function myRegistrations() {
  show(labelFor('My registrations', 'Моите записвания'));
  const items = await request('/api/registrations');
  if (!items.length) {
    content.append(link(labelFor('Browse events', 'Разгледай събитията'), '/events'));
    return feedback('empty', labelFor('You have no registrations. Find an event to reserve a seat.', 'Все още нямаш записвания. Избери събитие и запази място.'));
  }
  const list = node('ul', '', 'list-group');
  for (const item of items) {
    const row = node('li', '', 'list-group-item d-flex flex-wrap align-items-center gap-3');
    row.append(link(item.title, '/events/' + item.event_id, 'btn btn-link me-auto'),
      node('span', formatDate(item.starts_at) + ' · ' + item.venue),
      action(labelFor('Cancel registration', 'Откажи записването'), async () => {
        await request('/api/registrations/' + item.id, 'DELETE');
        row.remove();
        if (!list.children.length) content.append(link(labelFor('Browse events', 'Разгледай събитията'), '/events'));
        return list.children.length ? labelFor('Registration cancelled.', 'Записването е отменено.') : labelFor('Registration cancelled. You have no remaining registrations.', 'Записването е отменено. Нямаш други записвания.');
      }, 'btn btn-outline-danger'));
    list.append(row);
  }
  content.append(list);
  feedback('ready');
}

async function organizer(id) {
  show(id ? labelFor('Edit event', 'Редактирай събитието') : labelFor('Create event', 'Създай събитие'));
  const [catalog, event] = await Promise.all([
    request('/api/catalog'), id ? request('/api/events/' + id) : null
  ]);
  if (!catalog.clubs.length || !catalog.venues.length) {
    return feedback('empty', labelFor('A club and a venue must be available before you can create an event.', 'За да създадеш събитие, са необходими клуб и място.'));
  }
  const form = panel('form');
  const titleInput = field(form, 'title', labelFor('Title', 'Заглавие'));
  titleInput.maxLength = 120;
  const start = field(form, 'startsAt', labelFor('Date and time', 'Дата и час'), 'datetime-local');
  const club = field(form, 'clubId', labelFor('Club', 'Клуб'), '', catalog.clubs);
  const venue = field(form, 'venueId', labelFor('Venue', 'Място'), '', catalog.venues);
  const capacity = field(form, 'capacity', labelFor('Capacity', 'Брой места'), 'number');
  capacity.min = 1;
  const description = field(form, 'description', labelFor('Description', 'Описание'), 'textarea');
  description.maxLength = 2000;
  const notes = field(form, 'notes', labelFor('Notes for the AI suggestion (optional)', 'Уточнения за AI (по желание)'), 'textarea');
  notes.required = false;
  notes.maxLength = 500;
  if (event) {
    titleInput.value = event.title;
    const time = new Date(event.starts_at);
    start.value = new Date(time.getTime() - time.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    club.value = event.club_id;
    venue.value = event.venue_id;
    capacity.value = event.capacity;
    description.value = event.description;
  }
  form.append(action(labelFor('Suggest description', 'Предложи описание с AI'), async () => {
    const result = await request('/api/descriptions/suggest', 'POST', {
      title: titleInput.value, date: start.value, venue: venue.selectedOptions[0].textContent, notes: notes.value
    });
    if (!result.suggestion) return result.message;
    description.value = result.suggestion;
    description.focus();
    return labelFor('AI suggestion added. Review and edit it before saving.', 'Предложението е добавено. Прегледай го преди запис.');
  }, 'btn btn-outline-secondary me-2'));
  submit(form, labelFor('Save event', 'Запази събитието'), async ({ notes, ...data }) => {
    data.startsAt = new Date(data.startsAt).toISOString();
    const saved = await request(id ? '/api/events/' + id : '/api/events', id ? 'PATCH' : 'POST', data);
    window.location.assign('/events/' + saved.id);
    return labelFor('Event saved.', 'Събитието е запазено.');
  });
  content.append(form);
  feedback('ready');
}

async function start() {
  feedback('loading');
  if (path === '/login' || path === '/register') {
    authPage(path === '/register');
    feedback('ready');
    return;
  }
  const user = await request('/api/me');
  nav(user);
  if (path === '/events') await upcoming();
  else if (path === '/my-registrations') await myRegistrations();
  else if (path.startsWith('/organizer/')) await organizer(path.endsWith('/edit') ? path.split('/')[3] : null);
  else await details(path.split('/')[2], user);
}

start().catch(failure => feedback('error', failure.message)).finally(() => {
  content.setAttribute('aria-busy', 'false');
  if (footer) footer.hidden = false;
});
