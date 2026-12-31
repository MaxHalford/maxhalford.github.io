# Personal website

Hey man, it's you back when you first made this website.

To make changes you first have to [install Hugo](https://gohugo.io/getting-started/installing/). Then run `hugo serve --watch` and head to `localhost:1313`.

To publish the changes just push to the `dev` branch, Travis will take care of compiling the website and pushing it to the `master` branch.

## Blog images

Put JPEG, PNG, or WebP originals in `static/img/blog/<post>/` and reference them in Markdown or HTML with `/img/blog/<post>/<filename>`. Hugo generates smaller WebP variants during the regular build. The browser chooses a size for the page, and image zoom uses the original URL.
