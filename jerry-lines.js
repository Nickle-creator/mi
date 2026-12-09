/* ==========================================================================
   JERRY'S LINES — the one file to edit to change what he says
   --------------------------------------------------------------------------
   Every entry is either a single line in quotes, or a list of lines in
   [ square brackets ]. When he speaks he picks one from the list at random,
   so three lines give him three different things to say.

     'One line.'                 -> he always says exactly that
     ['One.', 'Two.', 'Three.']  -> he picks one at random
     ['Only one.']               -> a list of one is fine too
     []                          -> he stays quiet for that moment

   The pokes lists are read in order (first poke, second poke, ...), the rest
   at random. Add, delete or rewrite anything below; keep the commas and the
   quotes around each line. Save, then hard-refresh the page
   (Ctrl+Shift+R, or Cmd+Shift+R on a Mac) to hear the change.

   Everything under the line "the code below" is just plumbing: it decides
   when each list is used. You never need to edit it.
   ========================================================================== */

/* The words that are actually used now live in content/jerry-text.js. This
   object is only the fallback, for the case where that file is missing or a
   key was removed. */
var FALLBACK_LINES = {

  /* ---- the loose tape on the first photograph ---- */
  tape: ['Woah.'],
  tapeFall: ['Woah!'],

  /* ---- left alone for a while: small talk while she reads ---- */
  idle: [
    'You there?',
    'Still here?',
    'I will just float.',
    'Take your time.',
    'No rush. I live here.',
    'Nice page, right?',
    'Fun fact: I have no brain. It is great.',
    'Fun fact: I am mostly water. So are you.',
    'Fun fact: some of my cousins never die.',
    'I do not have bones either.',
    'Careful. I sting. Allegedly.'
  ],

  /* ---- one extra line for the time of day, added to the list above ---- */
  idleByTime: {
    late: ['It is late. Are you sleepy?'],
    morning: ['Good morning, by the way.'],
    afternoon: ['Nice afternoon for floating.'],
    evening: ['Good evening.']
  },

  /* ---- the story spreads: the first line he says at each one ---- */
  sections: {
    bright: ['Oh, this one is a good memory.', 'Look at that smile.', 'I would frame this one.'],
    curious: ['Hmm. Curious.', 'What are we looking at?', 'There is a story here.'],
    sunglasses: ['Very cool.', 'Look at you.', 'Stylish.'],
    wave: ['Hi there!', 'Hello!', 'Wave back. Go on.'],
    dreamy: ['Aww.', 'I could stay here a while.', 'Is it getting dusty in here?']
  },

  /* ---- paper / night switch in the top bar ---- */
  theme: {
    paper: ['Ooh. Paper.', 'Bright in here.', 'My eyes. I have none, but still.'],
    night: ['Back to the dark.', 'Ah, that is better.', 'Lights out. Good.']
  },

  /* ---- being poked, one line per poke, in this order ---- */
  pokes: [
    'Ouch!',
    'Hey!',
    'Rude.',
    'Okay, that hurts.',
    'I am warning you.',
    'Stop it.',
    'Last warning.'
  ],

  /* ---- being poked again after he already flooded the page once ---- */
  pokesAgain: [
    'Again?!',
    'I have more ink.',
    'Do not test me.',
    'Last. Warning.'
  ],

  /* ---- press and hold him: the hug ---- */
  hold: ['Okay, okay. I like you too.'],

  /* ---- waking up after being left alone ---- */
  wake: ['I was not asleep.'],

  /* ---- the music player up top ---- */
  music: {
    play: ['Good song.'],
    pause: ['Aw. I was dancing.']
  },

  /* ---- reading the page: the end, the way back, and rushing ---- */
  scroll: {
    end: ['That is the end. Go back up?'],
    top: ['Back at the top. Again?'],
    fast: ['Slow down. You will miss things.'],
    return: ['Oh, you are back.'],
    long: ['Still reading? I am touched.']
  },

  /* ---- the ink attack: poke him too often and the page floods ---- */
  ink: {
    start: ['Okay. That is enough.'],
    again: ['That is it. AGAIN.'],
    attack: ['Ink attack!', 'Blue everything!', 'Swim in it.'],
    warned: ['You were warned.'],
    drain: [
      'Now look what you made me do.',
      'I did not want to do that.',
      'It is draining. Finally.'
    ],
    sorry: [
      'Sorry. I overreact.',
      'I will wash that off later.',
      'Do not tell the others.',
      'That was not my best moment.'
    ],
    gentle: ['Please be gentle.'],
    lunge: ['Take that!']
  },

  /* ---- the big balloon going off at the end of the page ---- */
  firecracker: ['Whoa! Happy anniversary, you two.']

};

/* content/jerry-text.js wins; the list above is the safety net */
window.JERRY_LINES = window.JERRY_TEXT || FALLBACK_LINES;


/* ========================== the code below ==============================
   Nothing here needs editing. It maps each of the page's own lines to the
   list above, so whatever you write there is what he actually says. */

(function () {
  if (window.__jerryLinesLoaded) return;
  window.__jerryLinesLoaded = true;

  var lines = window.JERRY_LINES || {};

  /* small helper other files can use: jerryLine('hold', 'fallback') */
  window.jerryLine = function (key, fallback) {
    var value = lines[key];
    if (Array.isArray(value)) value = value.length ? value[Math.floor(Math.random() * value.length)] : '';
    return value || fallback || '';
  };

  /* the lines the page itself still contains, grouped by what makes him say
     them — this is only the bridge between the page and the lists above */
  var BUILT_IN = {
    idle: [
      'You there?', 'Still here?', 'I will just float.', 'Take your time.', 'No rush. I live here.',
      'Nice page, right?', 'Fun fact: I have no brain. It is great.', 'Fun fact: I am mostly water. So are you.',
      'Fun fact: some of my cousins never die.', 'I do not have bones either.', 'Careful. I sting. Allegedly.',
      'It is late. Are you sleepy?', 'Good morning, by the way.', 'Nice afternoon for floating.', 'Good evening.'
    ],
    'sections.bright': ['Oh, this one is a good memory.', 'Look at that smile.', 'I would frame this one.'],
    'sections.curious': ['Hmm. Curious.', 'What are we looking at?', 'There is a story here.'],
    'sections.sunglasses': ['Very cool.', 'Look at you.', 'Stylish.'],
    'sections.wave': ['Hi there!', 'Hello!', 'Wave back. Go on.'],
    'sections.dreamy': ['Aww.', 'I could stay here a while.', 'Is it getting dusty in here?'],
    'theme.paper': ['Ooh. Paper.', 'Bright in here.', 'My eyes. I have none, but still.'],
    'theme.night': ['Back to the dark.', 'Ah, that is better.', 'Lights out. Good.'],
    pokes: ['Ouch!', 'Hey!', 'Rude.', 'Okay, that hurts.', 'I am warning you.', 'Stop it.', 'Last warning.'],
    pokesAgain: ['Again?!', 'I have more ink.', 'Do not test me.', 'Last. Warning.'],
    hold: ['Okay, okay. I like you too.'],
    wake: ['I was not asleep.'],
    'music.play': ['Good song.'],
    'music.pause': ['Aw. I was dancing.'],
    'scroll.end': ['That is the end. Go back up?'],
    'scroll.top': ['Back at the top. Again?'],
    'scroll.fast': ['Slow down. You will miss things.'],
    'scroll.return': ['Oh, you are back.'],
    'scroll.long': ['Still reading? I am touched.'],
    'ink.start': ['Okay. That is enough.'],
    'ink.again': ['That is it. AGAIN.'],
    'ink.attack': ['Ink attack!', 'Blue everything!', 'Swim in it.'],
    'ink.warned': ['You were warned.'],
    'ink.drain': ['Now look what you made me do.', 'I did not want to do that.', 'It is draining. Finally.'],
    'ink.sorry': ['Sorry. I overreact.', 'I will wash that off later.', 'Do not tell the others.', 'That was not my best moment.'],
    'ink.gentle': ['Please be gentle.'],
    'ink.lunge': ['Take that!'],
    firecracker: ['Whoa! Happy anniversary, you two.']
  };

  var LOOKUP = {};
  Object.keys(BUILT_IN).forEach(function (path) {
    var ordered = path === 'pokes' || path === 'pokesAgain';
    BUILT_IN[path].forEach(function (text, index) {
      LOOKUP[text] = { path: path, index: ordered ? index : -1 };
    });
  });

  function read(path) {
    return path.split('.').reduce(function (node, key) { return node == null ? null : node[key]; }, lines);
  }

  function choose(hit) {
    var value = read(hit.path);
    if (value == null) return null;
    var list = Array.isArray(value) ? value : [value];
    if (!list.length) return null;
    if (hit.index >= 0) return list[Math.min(hit.index, list.length - 1)];
    return list[Math.floor(Math.random() * list.length)];
  }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function start() {
    var bubble = document.getElementById('jellyfishDialogue');
    var copy = bubble && bubble.querySelector('.jellyfish-dialogue__copy');
    if (!copy) return;

    function render(text) {
      var mine = document.createElement('span');
      var rest = document.createElement('span');
      rest.style.visibility = 'hidden';
      copy.replaceChildren(mine, rest);
      mine.__jerryMine = true;

      if (reduced) {
        mine.textContent = text;
        return;
      }
      var n = 0;
      rest.textContent = text;
      (function type() {
        n++;
        mine.textContent = text.slice(0, n);
        rest.textContent = text.slice(n);
        if (n < text.length) window.setTimeout(type, 30);
      })();
    }

    /* The page fills the bubble with its own line, character by character.
       As soon as the whole line is known we take the bubble over and type the
       line from jerry-lines.js instead. The page keeps typing into the two
       spans we detached, which nobody can see. */
    function handle() {
      var first = copy.firstElementChild;
      if (!first || first.__jerryMine) return;
      var kids = copy.children;
      if (kids.length !== 2) return;
      var original = kids[0].textContent + kids[1].textContent;
      if (!original) return;
      var hit = LOOKUP[original];
      if (!hit) return;
      var replacement = choose(hit);
      if (replacement == null) return;   /* the list is empty: leave his own line */
      render(replacement);
    }

    new MutationObserver(handle).observe(copy, { childList: true, characterData: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
