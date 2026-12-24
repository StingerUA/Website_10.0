/* Shared by every Orbital Atlas page: keep the current section tab in view on narrow screens. */
(() => {
  const active = document.querySelector(".oa-contextnav__links a.is-active");
  const box = active && active.parentElement;
  if (box && box.scrollWidth > box.clientWidth) box.scrollLeft = active.offsetLeft - (box.clientWidth - active.offsetWidth) / 2;
})();
