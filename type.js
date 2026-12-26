// Types out the questions, and the first answer, as they come into view.
// The words are all in the page already: without JavaScript, or when the
// visitor prefers less motion, they are simply there.
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;

  // The untyped part stays in place but transparent, so nothing on the page moves.
  const prepare = (el) => {
    const text = el.textContent;
    const rest = document.createElement("span");
    rest.className = "rest";
    rest.textContent = text;
    el.replaceChildren("", rest);
    return { el, text, rest };
  };

  const type = ({ el, text, rest }, speed) =>
    new Promise((done) => {
      const start = performance.now();
      el.classList.add("typing");
      const step = (now) => {
        const n = Math.min(text.length, Math.max(0, Math.floor((now - start) / speed)));
        el.firstChild.data = text.slice(0, n);
        rest.textContent = text.slice(n);
        if (n < text.length) return requestAnimationFrame(step);
        el.classList.remove("typing");
        el.textContent = text;
        done();
      };
      requestAnimationFrame(step);
    });

  const asks = [...document.querySelectorAll(".ask")].map(prepare);
  const title = prepare(document.querySelector("h1"));
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      seen.unobserve(target);
      const ask = asks.find((a) => a.el === target);
      type(ask, 35).then(() => ask === asks[0] && type(title, 22));
    }
  });
  for (const { el } of asks) seen.observe(el);
})();
