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
