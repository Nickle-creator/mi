/* ==========================================================================
   JERRY'S LINES — everything the jellyfish says
   --------------------------------------------------------------------------
   THE SPEECH BOX SHOWS ONE LINE AT A TIME. Keep every line short: about 2 to 8
   words sits best in the box. A longer line still works, but it wraps.

   Jerry never has a face. He is a moon jellyfish drawn with letters. His mood
   is shown with movement, light and colour, not with eyes.

   HOW TO EDIT
   1. Change only the words between the double quotes.
   2. Keep the quotes and the comma after each line.
   3. A list in [ square brackets ] means he picks one line at random.
      A list of one means he always says that line. A list of [] means silence.
   4. The "pokes" and "pokesAgain" lists are read in order: first poke, second
      poke, and so on. The last line of the list repeats.
   5. Save the file, then hard-refresh the page
      (Ctrl+Shift+R on Windows, Cmd+Shift+R on a Mac).

   If a key is missing, or a list is empty, the old line written inside the
   scripts is used instead, so the site never goes quiet by accident.
   ========================================================================== */

window.JERRY_TEXT = {

  /* =======================================================================
     WHEN THE LOOSE TAPE ON THE FIRST PHOTOGRAPH COMES OFF
     ======================================================================= */

  // when the tape peels away, before the print starts to hang
  tape: ["Woah."],
  // the moment the print falls
  tapeFall: ["Woah!"],

  /* =======================================================================
     WHEN SHE IS JUST READING AND HAS NOT TOUCHED HIM FOR A WHILE
     ======================================================================= */

  // one of these at random, after a quiet minute
  idle: [
    "You there?",
    "Still here?",
    "I will just float.",
    "Take your time.",
    "No rush. I live here.",
    "Nice page, right?",
    "Fun fact: I have no brain. It is great.",
    "Fun fact: I am mostly water. So are you.",
    "Fun fact: some of my cousins never die.",
    "I do not have bones either.",
    "Careful. I sting. Allegedly."
  ],

  /* =======================================================================
     ONE EXTRA LINE FOR THE TIME OF DAY (added to the list above)
     ======================================================================= */

  idleByTime: {
    // late night, 23:00 to 04:59
    late: ["It is late. Are you sleepy?"],
    // morning, 05:00 to 11:59
    morning: ["Good morning, by the way."],
    // afternoon, 12:00 to 17:59
    afternoon: ["Nice afternoon for floating."],
    // evening, 18:00 to 22:59
    evening: ["Good evening."]
  },

  /* =======================================================================
     WHEN EACH STORY SPREAD SCROLLS INTO VIEW (the first line at each one)
     ======================================================================= */

  sections: {
    // the first photograph
    bright: ["Oh, this one is a good memory.", "Look at that smile.", "I would frame this one."],
    // the second photograph
    curious: ["Hmm. Curious.", "What are we looking at?", "There is a story here."],
    // the third photograph, the sunglasses one
    sunglasses: ["Very cool.", "Look at you.", "Stylish."],
    // the fourth photograph, the waving one
    wave: ["Hi there!", "Hello!", "Wave back. Go on."],
    // the fifth photograph, the honeymoon one
    dreamy: ["Aww.", "I could stay here a while.", "Is it getting dusty in here?"]
  },

  /* =======================================================================
     WHEN SHE SWITCHES BETWEEN THE PAPER AND THE NIGHT THEME
     ======================================================================= */

  theme: {
    // switching to the paper theme
    paper: ["Ooh. Paper.", "Bright in here.", "My eyes. I have none, but still."],
    // switching back to the night theme
    night: ["Back to the dark.", "Ah, that is better.", "Lights out. Good."]
  },

  /* =======================================================================
     WHEN SHE POKES HIM, ONE LINE PER POKE IN THIS ORDER
     ======================================================================= */

  pokes: [
    "Ouch!",
    "Hey!",
    "Rude.",
    "Okay, that hurts.",
    "I am warning you.",
    "Stop it.",
    "Last warning."
  ],

  /* =======================================================================
     WHEN SHE POKES HIM AGAIN AFTER HE ALREADY FLOODED THE PAGE ONCE
     ======================================================================= */

  pokesAgain: [
    "Again?!",
    "I have more ink.",
    "Do not test me.",
    "Last. Warning."
  ],

  /* =======================================================================
     WHEN SHE PRESSES AND HOLDS HIM AND THE HEARTS COME OUT
     ======================================================================= */

  hold: ["Okay, okay. I like you too."],

  /* =======================================================================
     WHEN HE WAKES UP AFTER BEING LEFT ALONE (he falls asleep after 45 seconds)
     ======================================================================= */

  wake: ["I was not asleep."],

  /* =======================================================================
     THE MUSIC PLAYER IN THE TOP BAR
     ======================================================================= */

  music: {
    // when the music starts
    play: ["Good song."],
    // when she pauses the music
    pause: ["Aw. I was dancing."]
  },

  /* =======================================================================
     WHILE SHE READS THE PAGE
     ======================================================================= */

  scroll: {
    // at the very bottom of the page
    end: ["That is the end. Go back up?"],
    // back at the top after reading
    top: ["Back at the top. Again?"],
    // scrolling very fast
    fast: ["Slow down. You will miss things."],
    // coming back to the tab after a long time away
    return: ["Oh, you are back."],
    // after two and a half minutes on the page
    long: ["Still reading? I am touched."]
  },

  /* =======================================================================
     THE INK ATTACK (she poked him too many times)
     ======================================================================= */

  ink: {
    // the moment the first ink attack starts
    start: ["Okay. That is enough."],
    // the moment a later ink attack starts
    again: ["That is it. AGAIN."],
    // while the ink floods the screen
    attack: ["Ink attack!", "Blue everything!", "Swim in it."],
    // just before the flood
    warned: ["You were warned."],
    // as the ink drains away
    drain: [
      "Now look what you made me do.",
      "I did not want to do that.",
      "It is draining. Finally."
    ],
    // after the flood, when he is sorry
    sorry: [
      "Sorry. I overreact.",
      "I will wash that off later.",
      "Do not tell the others.",
      "That was not my best moment."
    ],
    // when reduced motion is on and the flood is skipped
    gentle: ["Please be gentle."],
    // as he darts at the spot she poked
    lunge: ["Take that!"]
  },

  /* =======================================================================
     THE BIG BALLOON GOING OFF AT THE END OF THE PAGE
     ======================================================================= */

  firecracker: ["Whoa! Happy anniversary, you two."],

  /* =======================================================================
     PAGE 1, THE QUESTION PAGE (index.html)
     Three painted people take turns talking when she tries the Yes button.
     ======================================================================= */

  page1: {
    // the man on the left of the painting
    christ: ["It is on the table. Press No.", "Go on. Press No.", "You know the answer.", "Press No, my dear.", "The bread is innocent.", "We have been waiting since 1601.", "One small click. No prophecy required.", "I am trying to make eye contact.", "Please stop interrogating the fruit.", "That is a very dramatic pause."],
    // the man on the right of the painting
    beard: ["Not that one!", "Yes? Never!", "The other button!", "Stop chasing it!", "That is one suspicious cape.", "I have seen subtler detectives.", "The table is not part of the case.", "Careful with the tablecloth.", "We were promised a quiet supper.", "I would testify, but I have no idea."],
    // the man on the left in green
    green: ["Do not chase it.", "It only runs.", "Just press No.", "Be sensible.", "The bread had nothing to do with it.", "Even the painting knows.", "The grapes are not taking questions.", "Could we finish dinner first?", "This is not what the candles are for.", "A tap will do. No interrogation needed."],
    // when she reaches the attempt limit and the Yes button gives up
    giveUp: ["Fine. Go on, then."],
    // when the limit quietly grows from 100 to 150
    oops: ["Oops. I meant 150."],
    // the answer from the other man after that
    oopsReply: ["He moved the goalposts."],
    // the last line before the scrapbook opens
    finally: ["Finally. Mind the jellyfish."]
  }

};
