(function () {
  "use strict";

  var surface = document.querySelector(".thoughts-surface");
  var stickers = Array.from(document.querySelectorAll(".thoughts-sticker"));
  var dialog = document.getElementById("thoughts-dialog");
  if (!surface || !dialog) return;

  var content = document.getElementById("thoughts-dialog-content");
  var dialogTitle = document.getElementById("thoughts-dialog-title");
  var dialogCard = dialog.querySelector(".thoughts-dialog-card");
  var closeButton = dialog.querySelector(".thoughts-dialog-close");
  var articleCache = new Map();
  var activeRequest = 0;
  var activeSticker = null;

  function stickerHash(sticker) {
    return "#idea-" + encodeURIComponent(sticker.dataset.key);
  }

  function hydrateArticle(sticker) {
    var request = ++activeRequest;
    var url = sticker.href;
    content.dataset.loading = "true";
    content.textContent = "Gathering the scraps…";

    if (articleCache.has(url)) {
      content.innerHTML = articleCache.get(url);
      content.dataset.loading = "false";
      return;
    }

    fetch(url)
      .then(function (response) {
        if (!response.ok) throw new Error("Could not load this idea.");
        return response.text();
      })
      .then(function (html) {
        if (request !== activeRequest) return;
        var documentFromResponse = new DOMParser().parseFromString(html, "text/html");
        var article = documentFromResponse.querySelector(".post-content");
        if (!article) throw new Error("Could not find the idea in the page.");
        articleCache.set(url, article.innerHTML);
        content.innerHTML = article.innerHTML;
        content.dataset.loading = "false";
      })
      .catch(function () {
        if (request !== activeRequest) return;
        content.innerHTML = '<p>That scrap would not load. <a href="' + url + '">Open it as a page instead.</a></p>';
        content.dataset.loading = "false";
      });
  }

  function openIdea(sticker) {
    if (dialog.open && activeSticker === sticker) return;
    activeSticker = sticker;
    dialogTitle.textContent = sticker.dataset.title;
    hydrateArticle(sticker);
    if (!dialog.open) dialog.showModal();
    dialogCard.scrollTop = 0;
    closeButton.focus({ preventScroll: true });
  }

  function hideIdea() {
    if (!dialog.open) return;
    activeRequest += 1;
    dialog.close();
    activeSticker.focus({ preventScroll: true });
    activeSticker = null;
  }

  function dismissIdea() {
    if (!dialog.open) return;
    var openedFromWall = history.state && history.state.thoughts === activeSticker.dataset.key;
    hideIdea();
    if (openedFromWall) {
      history.back();
    } else {
      history.replaceState(history.state, "", window.location.pathname + window.location.search);
    }
  }

  stickers.forEach(function (sticker) {
    sticker.addEventListener("click", function (event) {
      if (sticker.dataset.justDragged === "true") {
        event.preventDefault();
        sticker.dataset.justDragged = "false";
        return;
      }
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      var hash = stickerHash(sticker);
      if (window.location.hash !== hash) history.pushState({ thoughts: sticker.dataset.key }, "", hash);
      openIdea(sticker);
    });
  });

  closeButton.addEventListener("click", dismissIdea);
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) dismissIdea();
  });
  dialog.addEventListener("cancel", function (event) {
    event.preventDefault();
    dismissIdea();
  });

  function syncDialog() {
    var sticker = stickers.find(function (item) { return stickerHash(item) === window.location.hash; });
    if (sticker) openIdea(sticker);
    else hideIdea();
  }

  window.addEventListener("popstate", syncDialog);
  window.addEventListener("hashchange", syncDialog);
  window.addEventListener("pageshow", syncDialog);
  syncDialog();

  var narrowScreen = window.matchMedia("(max-width: 760px)");

  function numberValue(sticker, property) {
    return parseFloat(sticker.style.getPropertyValue(property)) || 0;
  }

  function clampPosition(percent, canvasSize, stickerSize) {
    return Math.max(0, Math.min(100 - stickerSize / canvasSize * 100, percent));
  }

  function fitStickers() {
    if (narrowScreen.matches) return;
    var width = surface.clientWidth;
    var height = surface.clientHeight;
    if (!width || !height) return;

    stickers.forEach(function (sticker) {
      var x = clampPosition(numberValue(sticker, "--sticker-x"), width, sticker.offsetWidth);
      var y = clampPosition(numberValue(sticker, "--sticker-y"), height, sticker.offsetHeight);
      sticker.style.setProperty("--sticker-visible-x", x + "%");
      sticker.style.setProperty("--sticker-visible-y", y + "%");
    });
  }

  fitStickers();
  var resizeObserver = new ResizeObserver(fitStickers);
  resizeObserver.observe(surface);
  stickers.forEach(function (sticker) { resizeObserver.observe(sticker); });

  if (surface.dataset.development !== "true") return;

  var storageKey = "thoughts-layout-v2";
  var legacyStorageKey = "ideart-layout-v2";
  var sizeInput = document.getElementById("thoughts-size");
  var rotationInput = document.getElementById("thoughts-rotation");
  var forwardButton = document.getElementById("thoughts-forward");
  var copyButton = document.getElementById("thoughts-copy");
  var resetButton = document.getElementById("thoughts-reset");
  var status = document.getElementById("thoughts-status");
  var selected = null;
  var maximumZ = stickers.reduce(function (maximum, sticker) {
    return Math.max(maximum, numberValue(sticker, "--sticker-z"));
  }, 0);

  function round(value) {
    return Math.round(value * 100) / 100;
  }

  function selectSticker(sticker) {
    stickers.forEach(function (item) { item.classList.toggle("is-selected", item === sticker); });
    selected = sticker;
    sizeInput.disabled = false;
    rotationInput.disabled = false;
    forwardButton.disabled = false;
    sizeInput.value = numberValue(sticker, "--sticker-width");
    rotationInput.value = numberValue(sticker, "--sticker-rotation");
    status.textContent = "Editing “" + sticker.dataset.title + "”.";
  }

  function serializeLayout() {
    var layout = { stickers: {} };
    stickers.forEach(function (sticker) {
      layout.stickers[sticker.dataset.key] = {
        x: round(numberValue(sticker, "--sticker-x")),
        y: round(numberValue(sticker, "--sticker-y")),
        width: round(numberValue(sticker, "--sticker-width")),
        rotate: round(numberValue(sticker, "--sticker-rotation")),
        z: Math.round(numberValue(sticker, "--sticker-z"))
      };
    });
    return layout;
  }

  function saveDraft() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(serializeLayout()));
      status.textContent = "Draft saved in this browser.";
    } catch (error) {
      status.textContent = "Could not save the draft in this browser. Use Copy layout to keep these changes.";
    }
  }

  function applyDraft() {
    var draft;
    try {
      draft = JSON.parse(localStorage.getItem(storageKey) ?? localStorage.getItem(legacyStorageKey));
    } catch (error) { return; }
    if (!draft) return;
    stickers.forEach(function (sticker) {
      var placement = draft.stickers && draft.stickers[sticker.dataset.key];
      if (!placement) return;
      sticker.style.setProperty("--sticker-x", placement.x + "%");
      sticker.style.setProperty("--sticker-y", placement.y + "%");
      sticker.style.setProperty("--sticker-width", placement.width + "%");
      sticker.style.setProperty("--sticker-rotation", placement.rotate + "deg");
      sticker.style.setProperty("--sticker-z", placement.z);
      maximumZ = Math.max(maximumZ, placement.z);
    });
    fitStickers();
    status.textContent = "Restored the draft from this browser.";
  }

  stickers.forEach(function (sticker) {
    var drag = null;

    sticker.addEventListener("pointerdown", function (event) {
      if (event.button !== 0 || narrowScreen.matches) return;
      selectSticker(sticker);
      drag = {
        id: event.pointerId,
        x: numberValue(sticker, "--sticker-visible-x"),
        y: numberValue(sticker, "--sticker-visible-y"),
        startX: event.clientX,
        startY: event.clientY,
        moved: false
      };
      sticker.setPointerCapture(event.pointerId);
      event.preventDefault();
    });

    sticker.addEventListener("pointermove", function (event) {
      if (!drag || drag.id !== event.pointerId) return;
      var distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      if (distance < 4 && !drag.moved) return;
      drag.moved = true;
      var width = surface.clientWidth;
      var height = surface.clientHeight;
      var x = drag.x + (event.clientX - drag.startX) / width * 100;
      var y = drag.y + (event.clientY - drag.startY) / height * 100;
      var left = clampPosition(x, width, sticker.offsetWidth).toFixed(2) + "%";
      var top = clampPosition(y, height, sticker.offsetHeight).toFixed(2) + "%";
      sticker.style.setProperty("--sticker-x", left);
      sticker.style.setProperty("--sticker-y", top);
      sticker.style.setProperty("--sticker-visible-x", left);
      sticker.style.setProperty("--sticker-visible-y", top);
    });

    function endDrag(event) {
      if (!drag || drag.id !== event.pointerId) return;
      if (drag.moved) {
        sticker.dataset.justDragged = "true";
        saveDraft();
      }
      drag = null;
    }

    sticker.addEventListener("pointerup", endDrag);
    sticker.addEventListener("pointercancel", endDrag);
    sticker.addEventListener("dragstart", function (event) { event.preventDefault(); });
  });

  sizeInput.addEventListener("input", function () {
    if (!selected) return;
    selected.style.setProperty("--sticker-width", sizeInput.value + "%");
    saveDraft();
  });

  rotationInput.addEventListener("input", function () {
    if (!selected) return;
    selected.style.setProperty("--sticker-rotation", rotationInput.value + "deg");
    saveDraft();
  });

  forwardButton.addEventListener("click", function () {
    if (!selected) return;
    maximumZ += 1;
    selected.style.setProperty("--sticker-z", maximumZ);
    saveDraft();
  });

  copyButton.addEventListener("click", function () {
    var json = JSON.stringify(serializeLayout(), null, 2) + "\n";
    navigator.clipboard.writeText(json).then(function () {
      status.textContent = "Copied. Replace data/thoughts.json with this layout.";
    }).catch(function () {
      status.textContent = "Clipboard access failed. Try again from localhost.";
    });
  });

  resetButton.addEventListener("click", function () {
    try {
      localStorage.removeItem(legacyStorageKey);
      localStorage.removeItem(storageKey);
    } catch (error) {
      status.textContent = "Could not reset the draft in this browser.";
      return;
    }
    window.location.reload();
  });

  applyDraft();
}());
