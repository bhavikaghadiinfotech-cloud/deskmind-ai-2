
(function () {
  "use strict";

  const script = document.currentScript;

  if (!script) return;

  const agentId = script.getAttribute("data-agent-id");

  if (!agentId) {
    console.error("DeskMind AI: Agent ID is missing.");
    return;
  }

  const baseUrl = new URL(script.src).origin;

  function init() {
    if (document.getElementById("deskmind-widget")) return;

    const iframe = document.createElement("iframe");

    iframe.id = "deskmind-widget";
    iframe.src =
      baseUrl + "/embed/" + encodeURIComponent(agentId);

    iframe.title = "DeskMind AI Chat Assistant";

    Object.assign(iframe.style, {
      position: "fixed",
      bottom: "16px",
      right: "16px",
      width: "80px",
      height: "80px",
      border: "none",
      background: "transparent",
      zIndex: "2147483647",
      colorScheme: "normal"
    });

    window.addEventListener("message", function (event) {
      if (event.origin !== baseUrl) return;
      if (event.source !== iframe.contentWindow) return;

      if (event.data?.type === "deskmind:resize") {
        const open = event.data.open === true;

        iframe.style.width = open
          ? "min(400px, calc(100vw - 32px))"
          : "80px";

        iframe.style.height = open
          ? "min(600px, calc(100dvh - 32px))"
          : "80px";
      }
    });

    document.body.appendChild(iframe);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, {
      once: true
    });
  } else {
    init();
  }
})();
