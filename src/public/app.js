import { request } from './api.js';
import { statusText } from './state.js';

const content = document.querySelector('#content');
const status = document.querySelector('#status');
const error = document.querySelector('#error');
const title = document.querySelector('#title');
const navigation = document.querySelector('#navigation');
const footer = document.querySelector('footer');
const path = window.location.pathname;
const formatDate = value => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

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
  error.hidden = phase !== 'error';
  error.textContent = phase === 'error' ? statusText(phase, message) : '';
  status.textContent = phase === 'error' ? '' : statusText(phase, message);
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
  show(registering ? 'Create an account' : 'Sign in');
  const form = panel('form');
  if (registering) field(form, 'name', 'Name').autocomplete = 'name';
  field(form, 'email', 'Email address', 'email').autocomplete = 'email';
  const password = field(form, 'password', 'Password', 'password');
  password.autocomplete = registering ? 'new-password' : 'current-password';
  if (registering) password.minLength = 8;
  submit(form, registering ? 'Create account' : 'Sign in', async data => {
    const result = await request('/api/auth/' + (registering ? 'register' : 'login'), 'POST', data);
    if (!registering) window.location.assign(result.next);
    if (registering) form.reset();
    return result.message || 'Signed in.';
  });
  form.append(link(registering ? 'Back to sign in' : 'Create an account', registering ? '/login' : '/register', 'btn btn-link'));
  if (!registering) form.append(link('Sign in with Google', '/auth/google/login'));
  content.append(form);
}

function nav(user) {
  navigation.append(link('Events', '/events', 'btn btn-link'));
  if (user.role === 'student') navigation.append(link('My registrations', '/my-registrations', 'btn btn-link'));
  if (user.role === 'organizer') navigation.append(link('Create event', '/organizer/events/new', 'btn btn-link'));
  navigation.append(action('Link Google', async () => {
    const result = await request('/auth/google/link', 'POST');
    window.location.assign(result.next);
  }, 'btn btn-outline-secondary'));
  navigation.append(action('Sign out', async () => {
    const result = await request('/api/auth/logout', 'POST');
    window.location.assign(result.next);
  }, 'btn btn-outline-secondary'));
}

async function upcoming() {
  show('Upcoming events');
  const events = await request('/api/events');
  if (!events.length) return feedback('empty', 'No upcoming events. Check back soon.');
  const grid = node('div', '', 'row g-3');
  for (const event of events) {
    const column = node('div', '', 'col-md-6 col-lg-4');
    const card = node('article', '', 'panel event-card');
    card.append(node('p', event.club, 'small mb-2'), node('h2', event.title),
      node('p', formatDate(event.starts_at) + ' · ' + event.venue),
      node('p', event.remaining + ' seats available'),
      link('Event details', '/events/' + event.id, 'btn btn-outline-secondary mt-auto align-self-start'));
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
  const seats = node('p');
  const updateSeats = remaining => { seats.textContent = remaining + ' of ' + event.capacity + ' seats available'; };
  updateSeats(event.remaining);
  card.append(node('p', formatDate(event.starts_at) + ' · ' + event.venue + ' · ' + event.address),
    node('p', event.description, 'event-description'), seats);
  if (user.role === 'student') {
    const book = action('Reserve a seat', async () => {
      await request('/api/events/' + id + '/registrations', 'POST');
      book.remove();
      card.append(link('My registrations', '/my-registrations'));
      try {
        updateSeats((await request('/api/events/' + id)).remaining);
      } catch {
        seats.textContent = 'Refresh this page to see the updated seat count.';
      }
      return 'Your seat is reserved.';
    });
    card.append(book);
  }
  if (user.id === event.organizer_id) card.append(link('Edit event', '/organizer/events/' + id + '/edit'));
  content.append(card);
}

async function myRegistrations() {
  show('My registrations');
  const items = await request('/api/registrations');
  if (!items.length) {
    content.append(link('Browse events', '/events'));
    return feedback('empty', 'You have no registrations. Find an event to reserve a seat.');
  }
  const list = node('ul', '', 'list-group');
  for (const item of items) {
    const row = node('li', '', 'list-group-item d-flex flex-wrap align-items-center gap-3');
    row.append(link(item.title, '/events/' + item.event_id, 'btn btn-link me-auto'),
      node('span', formatDate(item.starts_at) + ' · ' + item.venue),
      action('Cancel registration', async () => {
        await request('/api/registrations/' + item.id, 'DELETE');
        row.remove();
        if (!list.children.length) content.append(link('Browse events', '/events'));
        return list.children.length ? 'Registration cancelled.' : 'Registration cancelled. You have no remaining registrations.';
      }, 'btn btn-outline-danger'));
    list.append(row);
  }
  content.append(list);
  feedback('ready');
}

async function organizer(id) {
  show(id ? 'Edit event' : 'Create event');
  const [catalog, event] = await Promise.all([
    request('/api/catalog'), id ? request('/api/events/' + id) : null
  ]);
  if (!catalog.clubs.length || !catalog.venues.length) {
    return feedback('empty', 'A club and a venue must be available before you can create an event.');
  }
  const form = panel('form');
  const titleInput = field(form, 'title', 'Title');
  titleInput.maxLength = 120;
  const start = field(form, 'startsAt', 'Date and time', 'datetime-local');
  const club = field(form, 'clubId', 'Club', '', catalog.clubs);
  const venue = field(form, 'venueId', 'Venue', '', catalog.venues);
  const capacity = field(form, 'capacity', 'Capacity', 'number');
  capacity.min = 1;
  const description = field(form, 'description', 'Description', 'textarea');
  description.maxLength = 2000;
  const notes = field(form, 'notes', 'Notes for the AI suggestion (optional)', 'textarea');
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
  form.append(action('Suggest description', async () => {
    const result = await request('/api/descriptions/suggest', 'POST', {
      title: titleInput.value, date: start.value, venue: venue.selectedOptions[0].textContent, notes: notes.value
    });
    if (!result.suggestion) return result.message;
    description.value = result.suggestion;
    description.focus();
    return 'AI suggestion added. Review and edit it before saving.';
  }, 'btn btn-outline-secondary me-2'));
  submit(form, 'Save event', async ({ notes, ...data }) => {
    data.startsAt = new Date(data.startsAt).toISOString();
    const saved = await request(id ? '/api/events/' + id : '/api/events', id ? 'PATCH' : 'POST', data);
    window.location.assign('/events/' + saved.id);
    return 'Event saved.';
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
