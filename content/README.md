# Your words, in one place

All the words on the site now live in this `content` folder. You can change any
line and see it on the live site. You do not need to touch the design.

## The files

| File | What it holds |
| --- | --- |
| `site-text.js` | Every word on the pages: headings, sentences, captions, labels, buttons, gallery captions, quotes, the tab titles. |
| `jerry-text.js` | Everything Jerry says: pokes, the ink attack, sleep, hugs, the tape, birthdays, fish, greetings, the question page. |
| `apply-text.js` | The small helper that puts the words into the page. You never edit this one. |
| `check.html` | A private check page. It lists every line and marks problems. It is not linked from the site. |
| `README.md` | This guide. |

## How to change a line

1. Open `site-text.js` or `jerry-text.js` in any text editor.
2. Find the line. A comment above it says where the words appear.
3. Change only the words between the double quotes `" "`.
4. Keep the comma at the end of the line.
5. Keep the double quotes. If your words need a double quote, write `\"`.
6. Save the file.
7. Open the page and hard-refresh it: **Ctrl+Shift+R** (Windows) or
   **Cmd+Shift+R** (Mac). That makes the browser load the new words.

Example:

    // HOME > HERO > headline line 1 (big title at the top, the first line)
    hero_title_1: "To the most",

becomes

    // HOME > HERO > headline line 1 (big title at the top, the first line)
    hero_title_1: "To my favourite",

One string per line. Double quotes. A comma at the end. Nothing else.

## The tags in some lines

A few lines have small tags inside the words. Keep them.

- `<em>words</em>` makes words italic and pink in the night theme.
- `<b>words</b>` makes words the small bold label style.
- `<i>words</i>` is the italic style of the site name.
- `<small>words</small>` makes words smaller.
- `<br>` starts a new line. Use it only where it already exists.

Never put other HTML in a line. Never put an emoji in a line.

## How to add or remove a Jerry line

Open `jerry-text.js`. A list in `[ ]` means he picks one line at random.

- To add a line, put it on its own line inside the list, with a comma:

      idle: [
        "You there?",
        "Still here?",
        "New line goes here."
      ],

- To remove a line, delete the whole line including its comma.
- Keep the comma after every line except the last one in the list.
- A list of one line means he always says that line.
- An empty list `[]` means he says nothing at that moment.
- The `pokes` and `pokesAgain` lists are read in order: first poke, second
  poke, and so on. The last line repeats.

Keep lines short. His speech box shows one line at a time. About 2 to 8 words
sits best.

Jerry never has a face. He is a moon jellyfish drawn with letters. His mood
comes from movement, light and colour, not from eyes.

## How to add a picture to the gallery

The gallery captions are in `site-text.js` under SNAPSHOTS: `home_gallery_1` to
`home_gallery_11`. The picture files themselves are set in `home.html`, in the
`GALLERY` list near the bottom. Ask for help before adding a picture: the count
of captions and pictures must match.

## Preview on your computer

1. Open the folder with the site files.
2. Double-click `home.html`. It opens in your browser.
3. Edit a line, save, then hard-refresh the browser.

If the photos or the music act strangely when you open the file directly, use a
small local server instead. In a terminal, in the site folder, run:

    python3 -m http.server 8000

Then open `http://localhost:8000/home.html`.

To test a special date without waiting a year, add `?date=12-14` to the address.

## Publish the change

The site is on GitHub. Two ways:

**On the website (easiest)**

1. Open the repository on github.com.
2. Open `content/site-text.js` or `content/jerry-text.js`.
3. Click the pencil button, change the words, then click **Commit changes**.

**On your computer with git**

    git pull --ff-only
    git add content
    git commit -m "Update the words"
    git push

GitHub Pages puts the new words on the live site in about a minute.

## The `?v=` number (cache buster)

Browsers keep old copies of files. The pages ask for the files with a number at
the end, like `content/site-text.js?v=1`. After you change the words, open the
page that uses them (`home.html`, `index.html` or `404.html`) and change every
`?v=1` to `?v=2`, then `?v=3`, and so on. Any new number works. This makes every
browser fetch the new words.

The other scripts have their own numbers (`ascii-jellyfish.js?v=...` and so on).
Change those only when a script changed, not when only words change.

## If something breaks

- The page still works. Every page keeps its original words inside the HTML, and
  every script keeps its original Jerry lines. If a key is missing, empty, or a
  file fails to load, the old words show.
- Most mistakes are one of these:
  - a missing double quote at the end of a line,
  - a missing comma at the end of a line,
  - a comma after the last line of a list,
  - a tag like `<em>` without its closing `</em>`.
- Open `content/check.html` to see which line has a problem. Open it from the
  live site, or from a local server, so it can also check which lines are used.
- To undo, use git: `git checkout -- content` throws away your last edits. On
  GitHub, open the file's history and restore the previous version.

## The check page

`content/check.html` shows a table of every key, its words, and a green or red
mark. Red means the line is empty, missing, or not used anywhere. It is a
private page. Do not link it from the site.
