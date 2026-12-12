# UI checklist

<!-- Exercise 4 hands this in. Tick an item only when you have checked it, and replace
     the "how I checked" line with what you actually did. An unticked box is not a
     failure: it is a gap you then write into READINESS.md. A ticked box you cannot
     demonstrate at the defence is worse than an unticked one. -->

"Modern" is not a style. It is a short list of things a user notices when they are
missing: the screen tells you what is happening, you can get through it with a keyboard,
the text is readable, and nothing jumps around while it loads.

## Layout and typography

- [x] **One spacing scale and one type scale.** Sizes come from a small set of design tokens, not from numbers typed where they were needed.
  - how I checked: Reviewed the shared Bootstrap spacing and typography utilities and the custom spacing and emphasis variables in style.css.
- [x] **Responsive at 380, 768 and 1280 pixels wide.** No horizontal scrollbar, no text running under another element.
  - how I checked: Chromium reported no horizontal overflow in the populated events screen at 380, 768 and 1280 pixels.
- [x] **Nothing jumps while the page loads.** Images and cards reserve their space before their content arrives.
  - how I checked: Chromium PerformanceObserver measured zero layout shift on sign-in, the populated and failed event list, and the organizer form after the footer was deferred until the initial screen rendered.

## The four states, on every screen

A screen that only handles "it worked" is a screen that lies to the user on the day it matters.

- [x] **Loading.** Something tells the user the app is working, within about 100 ms.
  - how I checked: Held the events response in Chromium and captured the loading message. AC-30 also holds the events request.
- [x] **Empty.** The screen says what this list is for and what to do next, instead of showing nothing.
  - how I checked: AC-30 returns an empty event list and checks the explanation.
- [x] **Error.** A sentence a person can read. Never a raw JSON body, never a stack trace, never just "Error".
  - how I checked: AC-30 rejects a registration and checks the API error text and the enabled retry button.
- [x] **Success.** The user can see that what they did took effect, without reloading the page to find out.
  - how I checked: AC-5/AC-20/AC-21 checks rendered cards, dates, venues and available seats after the event response.

## Keyboard and accessibility

- [x] **The main flow works with the keyboard alone.** Sign in, do the core action, sign out, without touching the mouse.
  - how I checked: Used only Tab, typing and Enter in Chromium to sign in, open an event, reserve a seat and sign out.
- [x] **The focused element is visible.** A `:focus-visible` outline that is not switched off.
  - how I checked: Tabbed to the email field in Chromium and verified its computed focus outline was 3 px.
- [x] **Text contrast is at least 4.5:1.** Name the tool you measured with.
  - how I checked: Used Chromium computed foreground/background colors and the WCAG luminance formula on visible text in sign-in, the populated and failed event list, and the organizer fallback. The lowest resting contrast was 7.59:1.
- [x] **Every input has a label** a screen reader reads, not just placeholder text.
  - how I checked: Chromium selected the organizer form fields by their labels. Updated the title field ID to avoid the heading ID collision. AC-14/AC-15 checks the label association.
- [x] **The page has a correct `<title>` and `lang`.**
  - how I checked: Checked lang="en" and the title in the HTML shell and the per-screen document.title assignment.
- [x] **Touch targets are at least 44 pixels.**
  - how I checked: Used Chromium getBoundingClientRect on visible links, buttons and form controls on the same four screens. The smallest dimension was 44 px.

## The model feature

- [x] **It shows that it is thinking.** A model call is slow and a free service may have been asleep; a frozen button is the worst possible answer.
  - how I checked: Reviewed the suggestion action in app.js. It uses the shared pending action handler, disables its button and shows Loading… while waiting.
- [x] **It shows when it failed,** and the rest of the screen still works.
  - how I checked: AC-14/AC-15 uses a fake provider fallback and verifies the organizer can keep editing without saving.
- [x] **The user can tell the model's suggestion from a fact.** It is labelled as a suggestion, not presented as data the app knows.
  - how I checked: AC-14/AC-15 checks the editable suggestion and its review message.

## Decisions

- [x] **Dark mode, or a written decision not to have one.**
  - what I decided and why: The course submission uses one light palette. This keeps the contrast and focus review scoped to one theme.

## Evidence

<!-- Screenshots of at least the four states of one screen, and of the model feature
     thinking and failing. A link to them is enough; they do not have to be in the repo. -->

Chromium screenshots use fictional event data and a simulated model failure.
Automated evidence is in [tests/ui.test.js](../tests/ui.test.js) and
[tests/api.test.js](../tests/api.test.js).

| Upcoming events | Organizer form |
| --- | --- |
| ![Events loading](evidence/events-loading.png) | ![Suggestion loading](evidence/model-loading.png) |
| ![Populated event list](evidence/events-success.png) | ![Suggestion unavailable](evidence/model-fallback.png) |
| ![Empty event list](evidence/events-empty.png) | |
| ![Event request failed](evidence/events-error.png) | |
