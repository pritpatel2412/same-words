// A small change in perspective follows the pointer without moving the text or controls.
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const scene = document.querySelector(".scene");
const backdrop = scene.querySelector(".backdrop");
let frame;
function aim(x, y) {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    backdrop.style.setProperty("--dx", x * 12 + "px");
    backdrop.style.setProperty("--dy", y * 8 + "px");
  });
}
scene.onpointermove = event => {
  if (event.pointerType !== "mouse" || reduce.matches) return;
  const rect = scene.getBoundingClientRect();
  aim((event.clientX - rect.left) / rect.width - .5, (event.clientY - rect.top) / rect.height - .5);
};
scene.onpointerleave = () => aim(0, 0);
for (let i = 0; i < 23; i++) {
  const particle = document.createElement("i");
  particle.style.left = Math.random() * 90 + "%";
  particle.style.top = Math.random() * 105 + "%";
  particle.style.animationDelay = -Math.random() * 10 + "s";
  document.getElementById("dust").append(particle);
}

// Shortcuts complement the touch controls. Never steal keys from a modal or a slider.
document.addEventListener("keydown", event => {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || document.querySelector("dialog[open]")) return;
  if (document.getElementById("round").hidden || event.target.matches("input[type=range]")) return;
  if (/^[123]$/.test(event.key)) {
    document.querySelectorAll(".play")[Number(event.key) - 1]?.click();
  }
});
