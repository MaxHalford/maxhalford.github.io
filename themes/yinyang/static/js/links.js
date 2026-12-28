{
  const nav = document.querySelector(".links-sidebar nav");
  const sections = Array.from(nav?.querySelectorAll("a[href^='#']") ?? [], link => ({
    link,
    heading: document.getElementById(decodeURIComponent(link.hash.slice(1))),
  })).filter(section => section.heading);
  const page = document.scrollingElement;
  let active;
  let frame;
  let requestedHash = location.hash;
  let anchorLanded = false;

  function updateSection() {
    frame = null;
    const anchorLine = parseFloat(getComputedStyle(sections[0].heading).scrollMarginTop) + 1;
    const remaining = page.scrollHeight - page.clientHeight - page.scrollTop;
    const atEnd = remaining <= 1;
    const last = sections.at(-1);

    // Move the reading line toward the last heading over the final quarter-screen of scrolling.
    const lastTopAtEnd = last.heading.getBoundingClientRect().top - remaining;
    const endProgress = Math.max(0, 1 - remaining / (page.clientHeight / 4));
    const readingLine = anchorLine + Math.max(0, lastTopAtEnd - anchorLine + 1) * endProgress;
    let section = atEnd ? last : sections.findLast(({ heading }) =>
      heading.getBoundingClientRect().top <= readingLine
    );

    const requested = sections.find(({ link }) => link.hash === requestedHash);
    if (requested) {
      // Short sections near the end can share the same anchor scroll position.
      const top = requested.heading.getBoundingClientRect().top;
      if (Math.abs(top - anchorLine) <= 2 || (atEnd && top >= anchorLine - 2)) {
        section = requested;
        anchorLanded = true;
      } else if (anchorLanded) {
        requestedHash = "";
      }
    }

    const link = (section ?? sections[0]).link;
    if (link === active) return;
    active?.removeAttribute("aria-current");
    link.setAttribute("aria-current", "location");
    active = link;

    // Reveal the active link within the navigation without scrolling the page.
    const item = link.getBoundingClientRect();
    const bounds = nav.getBoundingClientRect();
    nav.scrollBy({
      left: Math.min(0, item.left - bounds.left) + Math.max(0, item.right - bounds.left - nav.clientWidth),
      top: Math.min(0, item.top - bounds.top) + Math.max(0, item.bottom - bounds.top - nav.clientHeight),
    });
  }

  function scheduleUpdate() {
    frame ??= requestAnimationFrame(updateSection);
  }

  function followHash() {
    requestedHash = location.hash;
    anchorLanded = false;
    scheduleUpdate();
  }

  if (sections.length) {
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", () => {
      active?.removeAttribute("aria-current");
      active = null;
      scheduleUpdate();
    });
    window.addEventListener("pageshow", scheduleUpdate);
    window.addEventListener("hashchange", followHash);
    nav.addEventListener("click", event => {
      if (event.target.closest("a")?.hash === location.hash) followHash();
    });
    document.fonts.ready.then(scheduleUpdate);
    scheduleUpdate();
  }
}
