export function statusText(phase, message = '') {
  switch (phase) {
    case 'loading': return 'Loading…';
    case 'empty': return message || 'There is nothing to show yet.';
    case 'error': return message || 'Club Events could not complete this request.';
    case 'success': return message;
    default: return '';
  }
}
