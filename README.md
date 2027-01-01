# Arjun Kumar: portfolio website

**See the website: [blackkoeri.github.io/portfolio](https://blackkoeri.github.io/portfolio/)**

I am a civil engineer working on floods, rivers and drainage. The site shows my projects, certificates and photos.

- [Simulating river flow from Himalayan snow](https://blackkoeri.github.io/portfolio/projects/beas-snowmelt.html)
- [Green roofs to relieve city drains](https://blackkoeri.github.io/portfolio/projects/green-roofs.html)
- [Which infiltration model fits the ground?](https://blackkoeri.github.io/portfolio/projects/infiltration.html)
- [Six months on a river bridge](https://blackkoeri.github.io/portfolio/projects/gmada-bridge.html)
- [Buoyancé, a concrete canoe that floats](https://blackkoeri.github.io/portfolio/projects/concrete-canoe.html)

# How to edit this site

Made with plain HTML, CSS and a little JavaScript. Nothing needs to be installed: open `index.html` in a browser to see it. The 3D map needs a web server, so locally you will see a still picture unless you run `python -m http.server` in this folder.

## Files

- `index.html`: the main page
- `projects/`: one page for each project
- `style.css`: colours, fonts and layout for every page
- `script.js`: menu, photo viewer, filters, section links and interactive charts
- `terrain.js`: the 3D map of the Beas basin
- `fonts/`: the Hanken Grotesk typeface and its licence
- `images/`: full-size web photos
- `images/thumbs/`: smaller copies, so pages load quickly

## Change a number in a chart

- Canoe and infiltration charts read their numbers from the table on the page, so edit the table.
- The green roof chart reads `data-years` in `projects/green-roofs.html`. Edit the table there too.
- The snowmelt year chart is in `projects/beas-snowmelt.html`: change the label and the bar heights (`--m` and `--c`, as a percentage of 2,600 m³/s).

## Change some text

Open the page in a text editor, change the words between the tags, save, and refresh the browser.

## Add a certificate

1. Put the image in `images/`, for example `images/certificate-python.jpg`.
2. In `index.html`, find the `CERTIFICATES` section.
3. Copy everything from `<figure>` to `</figure>` and paste it where the comment says "Paste new certificates here".
4. Change both image names, the captions and the `alt` text, and remove `width` and `height`.

Check that a certificate shows no private details, such as an ID number or home address, before adding it.
