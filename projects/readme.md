
## Projects showcase

To simplify, I used only plain HTML/CSS/JS. I built a boilerplate for each project (`projects/blueprint.html`) that is compiled to each project's site (`projects/build/someproject.html`) by replacing the `<span id="template"></span>` with the contents of `projects/templates/someproject.html`. This is done by running `projects/compile.sh`.

Note that relative paths in the compiled projects are relative to the `projects/build` directory.

On MacOS, the `watch.sh` script can be used to automatically recompile the projects when changes are made in `.html` and `.js` files.

### Adding images and videos

Pages load the `.webp` versions; the original `.jpg`/`.png` files are kept only as sources. To convert a new image (drop `-resize` if it's already under 1600px tall):

`cwebp -q 82 -m 6 -metadata icc -resize 0 1600 image.jpg -o image.webp`

Set `width` and `height` on every `<img>` and `<video>` (`scatter.js` needs the size before the media has loaded), and give videos a `poster` and `preload="none"` so they only download when clicked.
