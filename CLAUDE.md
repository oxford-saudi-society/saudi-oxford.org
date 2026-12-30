# Oxford Saudi Society website

How the site is built and edited: [README.md](README.md). Colours and lettering: the Brand Identity Guidelines v3.0, set once at the top of `src/css/site.css`.

This repository is public. Never commit members' replies, private photos, or anything from the Society's OneDrive that is not going on the website.

# Photo standards

Every photo on the website follows these rules, so that pictures from different phones, years and people look like one set.

## The look

**Real moments, natural light, honest colour, one clear subject.**

- Show what happened: hands pouring coffee, a full room, a table being shared, a flag in a college garden.
- Daylight, or the room's own light. No flash glare.
- Colours as the eye saw them. White looks white. The Saudi flag stays its true green.
- All photos share one quiet finish: even light, soft contrast, a trace of Oxford blue in the shadows. `tools/polish_photos.py` applies it.
- Large and few. One strong photo beats five similar ones.

## Choosing a photo

Use it if **all** of these are true:

1. You can say in one sentence what it shows.
2. The subject is sharp when seen at full size.
3. It is at least 1200 px wide (1600 px for a banner). Never enlarge a photo by more than a quarter.
4. We took it, or we have the owner's written permission or an open licence.
5. The people in it have agreed (see *Permission*).

Do not use:

- anything made or filled in by AI, or stock photos that pretend to be our events
- posters, screenshots, collages, or photos with text, stickers, borders or dates on them
- photos where shop packaging, bins, bags or coats are what you notice first
- stiff award or handshake photos, if a natural one exists
- a flag that is upside down, mirrored, cut through the inscription, or lying on the ground
- the same photo twice on one page

## Permission

- **Photos the Society has already published on its own accounts** may be used here too (committee decision, December 2026).
- **New photos:** anyone who can be recognised must have said yes first, in the members' form or in writing. Record it in *People list.xlsx* on the Society's OneDrive.
- **Under 18s:** do not use a photo in which a child can be recognised, even if it was published before. Crop the child out or choose another photo.
- **Women-only events:** no photos of guests.
- **Backs of heads, hands, tables and rooms** need no permission, and often make the better photo.
- **Artists and designers:** ask before showing their work as the subject, and credit them.
- **If someone asks for a photo to come down**, take it down the same day. The Photos page promises this.
- **Do not use a named speaker's photo to advertise a different event.** It suggests they will be there.

## Polishing

Allowed: crop, straighten, balance light and colour, reduce noise, sharpen lightly.

Not allowed: filters, black and white, heavy contrast, blurring or removing people, changing faces, bodies, clothes or skies, adding anything that was not there.

If a photo needs more than this to look good, choose another photo.

## Shapes and sizes

| Shape | Used for | Saved at | Largest file |
|---|---|---|---|
| Banner 4:3 | page tops and full-screen scenes | up to 1920, and 960 px wide | 600 KB |
| Card 4:3 | past events, photo grid | 1200 and 640 px wide | 350 KB |
| Tall 3:4 | feature photos, tall grid spaces | 960 and 480 px wide | 350 KB |
| Square 1:1 | upcoming events | up to 1080, and 440 px wide | 350 KB |
| Portrait 1:1, shown as a circle | committee and members | at least 800 px wide | 350 KB |

- Banners are cropped on phones and carry a heading, so keep the subject near the middle and the lower third calm.
- Portraits: head and shoulders, face to camera, plain background, with space above the hair or headwear.
- Every personal photo is a circle with a fine gold ring. The face is just under half the circle's width and the eyes sit just above the middle, so all faces match. `swift tools/portrait_frames.swift <pictures>` works this out (on a Mac): it saves the framing of pictures sent through the members' form, and prints it for any other picture so it can be cropped by hand.
- Format is WebP. Hidden data, such as the location a phone records, is removed.
- File names: `year-month-event.webp`, for example `2025-04-eid-al-fitr.webp`. Lower case, no people's names.

## Words

- **Alt text** describes what is in the photo, in one plain sentence: "Coffee flasks and sweets on a table beside a lake". Do not start with "Photo of". Leave it empty only when the photo is decoration.
- **Caption** says the event and the year: "Eid al-Fitr, 2025".
- **Credit** every photo we did not take, in `src/content/photo-credits.json`.

## Adding event photos

1. Keep the original on the Society's OneDrive, in *Website material / 3 Other / Event photos*. Originals never go in this repository.
2. Add a line to `tools/photos.json`: the original's file name, the shape, the part to keep (`crop`: left, top, right, bottom, from 0 to 1) and the new name.
3. Run `python3 tools/polish_photos.py "<folder with the originals>" <new name>`.
4. Look at the result at full size, beside two photos already on the site. If it stands out as different, adjust the crop or choose another.
5. Add it to `src/content/past-events.json` or `src/content/gallery.json`, with its alt text or caption in English and Arabic.
6. Run `npm test`. It checks the format, size, name, hidden data and alt text.

## Where this comes from

The Society's own guidelines ask for authentic images, used with permission. The rest follows what universities publish for their own websites:

- [Cambridge](https://www.cam.ac.uk/brand-resources/guidelines/photography): real moments, natural light and colour, no effects or filters, no AI images
- [Manchester](https://staffnet.manchester.ac.uk/brand/visual-identity/guidelines/photography): straight lines, honest reportage, wide images, one rather than five
- [Maryland](https://brand.umd.edu/photography-guidelines): original photos over stock, natural look, and wide, medium and close shots of every event

# News standards

Every story on the News page is written the same way, so that stories by different people in different years read like one voice. If someone asks for a news story in a hurry, it still follows this.

## The voice

**Plain, warm and exact. The facts do the praising.**

- Say what happened, who did it and why it matters, in words a new student would understand.
- Third person: "the Society", "the committee", never "we" or "I".
- Short sentences, British spelling, active verbs.
- No exclamation marks, emojis, hashtags or slogans.
- No praise of our own: not "amazing", "incredible", "prestigious", "world-class", "proud" or "delighted". Name the award and say who gives it instead.
- The Society does not speak for the University, the Embassy or any government, and takes no side in politics.

## What is news

| Type | Example | Goes elsewhere |
|---|---|---|
| **Achievement** | a member wins an award, publishes research, starts something | |
| **Event report** | what happened at our event, within two weeks of it | an event still to come: Events page |
| **Announcement** | a new committee, a new service, a change members need to know | a job or scholarship advert: not on News |

News is one list with no categories. The type only decides which pattern below to follow.

## The shape

Every story has the same parts, in this order. No part is skipped except where it says so.

| Part | Rule |
|---|---|
| **Date** | the day it happened or was announced, not the day it was written |
| **Headline** | 5 to 10 words, present tense: *who* + *does what*. Capitals only for the first word and names. No full stop |
| **Summary** | one sentence, 30 words at most, past tense. It adds a fact the headline does not have |
| **Photo** | one, 4:3, following the photo standards above. A portrait will do when there is none of the person at work. Leave it out if there is no suitable one |
| **Caption** | one sentence saying what is happening, then the credit: "Photo: *name*". For our own: "Photo: Oxford Saudi Society" |
| **Text** | exactly three short paragraphs, 60 to 150 words in all |
| **Links in the text** | three at most, on the words that name the thing: `[Ineos Oxford Institute](https://…)`. Each opens the exact page, not a home page. Never "click here" |
| **Button** | a link to the source, if there is one: "Read the Institute's announcement". A second one only for a film: "Watch the film" |

The three paragraphs:

| | Achievement | Event report | Announcement |
|---|---|---|---|
| **1. The news** | "Congratulations to *name*, *what they do at Oxford*, on *the achievement*." Then who gives the award and to whom | What it was, the date, the place and who came | What is changing, and from which date |
| **2. The substance** | The work itself, and who it helps | The one or two moments worth remembering | Why, and what it means for members |
| **3. The wider picture** | What comes next, or the background | Thanks to hosts and helpers, or what comes next | What to do now, and whom to contact |

## Names, dates and numbers

- **Names** are spelled as the person wrote them in the members' form or told us, and the same way on every page. Full name first, then the first name for students and members, and title with surname for academics: "Professor Sahner".
- **In the headline:** one person by full name. More than one as "Two members", with every name in the summary.
- **Say who they are at Oxford** in the first paragraph: degree or job, and college or department. If it is not known, ask. Do not guess.
- **He, she or they:** use what the person told us. Otherwise use the name.
- **The Society:** "the Oxford Saudi Society" once, then "the Society".
- **Other organisations:** full name first, with the short form in brackets if it is used again.
- **Dates:** 12 June 2026. **Times:** 18:00. No "yesterday", "recently" or "last week".
- **Numbers:** words up to ten, figures from 11. Always figures for money: £500.
- **Quotes:** one at most, real, and approved by the person who said it.

## Before it is published

1. **Permission:** everyone named has said yes to the story in writing, and to the photo. Record it in *People list.xlsx*. The names of people from a private group, such as WhatsApp, need the same yes.
2. **Facts:** every fact comes from a source you can point to: the person, the organisation's own page or our records. Two sources that disagree means asking, not choosing. Never fill a gap with a likely detail.
3. **Second reader:** one other committee member reads it, checking names, dates and the link first.
4. **Own words:** never copy an announcement. Rewrite it in this style.
5. **Nothing private:** no phone numbers, addresses, health, money troubles or visa matters.

If someone asks for a correction or to be taken out, do it the same day.

## An example

> **Latifah Almulla wins an international engineering scholarship**
> 12 June 2026
> The Oxford DPhil researcher received the IET Hudswell International Research Scholarship for work on implants that deliver medicine to the brain.

The full story is `src/content/news/iet-hudswell-scholarship.json`. Use it as the model.

## Adding a story

1. Add one file to `src/content/news/`, named after its link: lower-case words joined by hyphens, such as `rhodes-scholar-2027.json`. Or use *News* in the website editor.
2. Save the photo in `src/assets/news/` as `year-month-subject.webp`, 1200 px wide, with a smaller copy ending in `-480.webp`.
3. Write the Arabic beside the English, with the same facts in natural Arabic, not word for word. It is stored for when the Arabic version returns.
4. Run `npm test`. It checks the headline, summary, paragraphs, length, caption credit, alt text and tone words.
5. Look at the story on the review link, on a phone too, before it goes on the live website.

## Where this comes from

- [Lancaster, internal communications](https://www.lancaster.ac.uk/external-relations/communications-office/internal-communications/internal-communications/): short headlines without title case, a short summary, few quotes, no superlatives
- [Lancaster, student news](https://www.lancaster.ac.uk/external-relations/communications-office/student-communications/student-portal-news-user-guide/): most important facts first; who, what, where, when and why; check names and dates
- [University of Oxford style guide](https://www.ox.ac.uk/about/the-university/brand/style-guide): the day before the month, and capitals only where needed
