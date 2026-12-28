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
  let wasAtEnd = false;

  function updateSection() {
    frame = null;
    const readingLine = parseFloat(getComputedStyle(sections[0].heading).scrollMarginTop) + 1;
    const atEnd = page.scrollHeight - page.clientHeight - page.scrollTop <= 1;
    if (wasAtEnd && !atEnd) requestedHash = "";
    wasAtEnd = atEnd;

    let section = sections.findLast(({ heading }) => heading.getBoundingClientRect().top <= readingLine);
    if (atEnd) {
      // Short sections near the end can share the same anchor scroll position.
      section = sections.find(({ link, heading }) =>
        link.hash === requestedHash && heading.getBoundingClientRect().top >= readingLine - 2
      ) ?? sections.at(-1);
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
