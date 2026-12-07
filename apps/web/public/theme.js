// Pone el tema antes de dibujar la página, para que no parpadee en blanco.
(function () {
  var saved = null;
  try { saved = localStorage.getItem("chaski-theme"); } catch (e) {}
  var dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", dark);
})();
