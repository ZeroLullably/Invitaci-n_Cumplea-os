(() => {
  "use strict";

  const base = new URL("./", document.currentScript.src);
  const expression = name => new URL(`assets/expressions/${name}.png`, base).href;
  const navFaces = [
    { match: /(?:^|\/)index\.html(?:$|[?#])|^\.\/(?:$|[?#])|^inicio$/i, face: "content" },
    { match: /detalles/i, face: "curious" },
    { match: /asistencia|confirmar/i, face: "shy" },
    { match: /extras/i, face: "mischievous" },
    { match: /ingredientes/i, face: "thinking" }
  ];

  const widget = document.createElement("div");
  widget.id = "eliza-widget";
  widget.innerHTML = `
    <div id="eliza-popover" aria-live="polite" aria-hidden="true">
      <img id="eliza-character" src="${expression("sparkle")}" alt="Eliza saludando con una expresión alegre">
      <div id="eliza-speech">¡Holiii! ¿Qué vamos a hacer hoy?</div>
    </div>
    <button id="eliza-toggle" type="button" aria-expanded="false" aria-controls="eliza-popover">
      <span class="eliza-toggle-spark" aria-hidden="true">✧</span><span>Eliza</span>
    </button>`;
  document.body.appendChild(widget);

  const toggle = widget.querySelector("#eliza-toggle");
  const popover = widget.querySelector("#eliza-popover");
  const character = widget.querySelector("#eliza-character");
  const speech = widget.querySelector("#eliza-speech");
  let open = false;

  function setFace(face, message) {
    character.src = expression(face);
    character.alt = `Eliza: ${face}`;
    if (message) {
      speech.textContent = message;
      widget.classList.remove("is-talking");
      void speech.offsetWidth;
      widget.classList.add("is-talking");
    }
  }

  function setOpen(next) {
    open = next;
    widget.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    popover.setAttribute("aria-hidden", String(!open));
    if (open) {
      setFace("sparkle", "¡Holiii! ¿Qué vamos a hacer hoy?");
    }
  }

  toggle.addEventListener("click", () => setOpen(!open));

  document.querySelectorAll("nav a").forEach(link => {
    const href = link.getAttribute("href") || "";
    const label = (link.textContent || "").trim();
    const item = navFaces.find(entry => entry.match.test(href) || entry.match.test(label));
    if (!item) return;

    const face = document.createElement("img");
    face.className = "eliza-nav-face";
    face.src = expression(item.face);
    face.alt = "";
    face.setAttribute("aria-hidden", "true");
    link.prepend(face);

    link.addEventListener("mouseenter", () => {
      if (open) setFace(item.face, "");
    });
    link.addEventListener("focus", () => {
      if (open) setFace(item.face, "");
    });
    link.addEventListener("click", () => {
      if (open) {
        try { sessionStorage.setItem("eliza-open", "1"); } catch (_) {}
      }
    });
  });

  try {
    if (sessionStorage.getItem("eliza-open") === "1") {
      sessionStorage.removeItem("eliza-open");
      setOpen(true);
    }
  } catch (_) {}
})();
