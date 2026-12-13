export function statusText(phase, message = '') {
  switch (phase) {
    case 'loading': return 'Loading…';
    case 'empty': return message || 'There is nothing to show yet.';
    case 'error': return message || 'Club Events could not complete this request.';
    case 'success': return message;
    default: return '';
  }
}

const messages = new Map(Object.entries({
  'Loading…': 'Зареждане…',
  'Account created. You can sign in now.': 'Профилът е създаден. Вече можеш да влезеш.',
  'Email or password is incorrect.': 'Грешен имейл или парола.',
  'Enter a valid email address.': 'Въведи валиден имейл.',
  'Choose a password of 8 to 128 characters.': 'Избери парола от 8 до 128 знака.',
  'This email is already registered. Sign in to link Google.': 'Вече имаш профил с този имейл. Влез с парола и свържи Google.',
  'Please sign in first.': 'Първо влез в профила си.',
  'You do not have permission.': 'Нямаш права за това действие.',
  'Choose a future date and time.': 'Избери бъдеща дата и час.',
  'This event has already started.': 'Събитието вече започна.',
  'You are already registered for this event.': 'Вече си записан за това събитие.',
  'There are no seats left for this event.': 'Няма свободни места за това събитие.',
  'That event could not be found.': 'Събитието не е намерено.',
  'That registration could not be found.': 'Записването не е намерено.',
  'Capacity cannot be lower than the number of registrations.': 'Капацитетът не може да е по-малък от броя записани участници.',
  'Club Events is unreachable. Check your connection and try again.': 'Няма връзка със сървъра. Провери интернет връзката си и опитай отново.',
  'AI suggestion unavailable; enter the description manually.': 'Предложението от AI е недостъпно. Въведи описанието ръчно.',
  'Google sign-in is not configured.': 'Входът с Google не е настроен.',
  'Club Events could not complete this request.': 'Заявката не бе изпълнена. Опитай отново.'
}));

export function translateMessage(text) {
  return messages.get(text) ?? text;
}
