/* ---- a small greeting for the hour she arrives -------------------------
   Put the slot in the hero, above the heading:

     <p class="hero-eyebrow" id="timeGreeting" aria-live="polite"></p>

   This file only fills it and fades it in after the page settles. If the
   file never loads the slot stays empty and invisible, so nothing breaks. */

(function () {
  if (window.__timeGreetingLoaded) return;
  window.__timeGreetingLoaded = true;

  var slot = document.getElementById('timeGreeting');
  if (!slot) return;

  /* the words live in content/site-text.js (the GREETING banner); these are
     the fallback if a key is missing */
  var fromContent = window.siteTextList || function (prefix, count, fallback) { return fallback; };
  var LINES = {
    morning: fromContent('greeting_morning', 2, [
      'Good morning, Mimi.',
      'Morning, Mimi. I hope today is gentle with you.'
    ]),
    afternoon: fromContent('greeting_afternoon', 2, [
      'Good afternoon, Mimi.',
      'The afternoon is better with you in it.'
    ]),
    evening: fromContent('greeting_evening', 2, [
      'Good evening, Mimi.',
      'Evening, Mimi. Sit down, stay a while.'
    ]),
    late: fromContent('greeting_late', 2, [
      'Still up, Mimi?',
      'Still awake, Mimi? So am I.'
    ])
  };

  var hour = new Date().getHours();
  var part = hour >= 23 || hour < 5 ? 'late'
    : hour < 12 ? 'morning'
    : hour < 18 ? 'afternoon'
    : 'evening';

  var choices = LINES[part];
  var line = choices[Math.floor(Math.random() * choices.length)];

  function paint() {
    slot.textContent = line;
    window.setTimeout(function () {
      slot.classList.add('is-shown');
    }, 260);
  }

  if (document.readyState === 'complete') {
    window.setTimeout(paint, 320);
  } else {
    window.addEventListener('load', function () {
      window.setTimeout(paint, 320);
    }, { once: true });
  }
})();
