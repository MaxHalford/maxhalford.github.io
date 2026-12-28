# Personal website

Hey man, it's you back when you first made this website.

To make changes you first have to [install Hugo](https://gohugo.io/getting-started/installing/). Then run `hugo serve --watch` and head to `localhost:1313`.

To publish the changes just push to the `dev` branch, Travis will take care of compiling the website and pushing it to the `master` branch.

## Blog images

Put JPEG, PNG, or WebP originals in `static/img/blog/<post>/` and reference them in Markdown or HTML with `/img/blog/<post>/<filename>`. Hugo generates smaller WebP variants during the regular build. The browser chooses a size for the page, and image zoom uses the original URL.

## Thoughts

Add a post under `content/blog/thoughts/` and set its sticker image in the front matter.

```yaml
thoughts:
  image: /img/blog/thoughts/my-sticker.webp
  alt: A useful description of the sticker artwork
  width: 1000
  height: 1000
```

Open `/blog/thoughts/` with Hugo running in the `development` environment. On a wide screen, you can drag, resize, and tilt the stickers. Hugo uses a two-column grid at widths of 760 pixels or less.

The editor saves a draft in the current browser. To publish the desktop positions, use **Copy layout** and replace `data/thoughts.json` with the copied JSON. Commit the file with the site changes. Use **Reset draft** to see the layout from the file again.

Posts without `thoughts.image` stay off the wall. Development builds show a warning for each one.
