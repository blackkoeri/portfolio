# Arjun Kumar: portfolio website

**See the website: [blackkoeri.github.io/portfolio](https://blackkoeri.github.io/portfolio/)**

I am a civil engineer working on floods, rivers and drainage. The site shows my projects, certificates and photos.

- [Simulating river flow from Himalayan snow](https://blackkoeri.github.io/portfolio/projects/beas-snowmelt.html)
- [Green roofs to relieve city drains](https://blackkoeri.github.io/portfolio/projects/green-roofs.html)
- [Which infiltration model fits the ground?](https://blackkoeri.github.io/portfolio/projects/infiltration.html)
- [Six months on a river bridge](https://blackkoeri.github.io/portfolio/projects/gmada-bridge.html)
- [Buoyancé, a concrete canoe that floats](https://blackkoeri.github.io/portfolio/projects/concrete-canoe.html)

# How to edit this site

Made with plain HTML, CSS and a little JavaScript. Nothing needs to be installed: open `index.html` in a browser to see it.

## Files

- `index.html`: the main page
- `projects/`: one page for each project
- `style.css`: colours, fonts and layout for every page
- `script.js`: photo viewer, gallery filter and year buttons
- `images/`: full-size web photos
- `images/thumbs/`: smaller copies, so pages load quickly

## Change some text

Open the page in a text editor, change the words between the tags, save, and refresh the browser.

## Add a certificate

1. Put the image in `images/`, for example `images/certificate-python.jpg`.
2. In `index.html`, find the `CERTIFICATES` section.
3. Copy everything from `<figure>` to `</figure>` and paste it where the comment says "Paste new certificates here".
4. Change both image names, the captions and the `alt` text, and remove `width` and `height`.

Check that a certificate shows no private details, such as an ID number or home address, before adding it.
