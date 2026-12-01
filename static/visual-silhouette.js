/* Ajustements des repères visuels et sélection de la silhouette du profil. */
function adjustSilhouette() {
  const card = document.querySelector("#bodyChanges .silhouette");
  const profile = document.querySelector("#profileCard");
  if (!card || !profile) return;

  card.classList.toggle("female", profile.textContent.includes("Femme"));

  const svg = card.querySelector("svg");
  if (!svg) return;
  const set = (selector, attributes) => {
    const element = svg.querySelector(selector);
    if (element) Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  };

  set(".waistline-zone", { cy: 194, rx: 43, ry: 12 });
  set(".waist-zone", { cy: 224, rx: 40, ry: 12 });

  const callouts = svg.querySelectorAll(".callout");
  const moveCallout = (callout, y, startX, endX, label) => {
    if (!callout) return;
    setCallout(callout, "path", { d: `M${startX} ${y} H${endX}` });
    setCallout(callout, "circle", { cx: endX + 6, cy: y });
    const texts = callout.querySelectorAll("text");
    setText(texts[0], 205, y - 10, label);
    setText(texts[1], 205, y + 4);
  };
  const setCallout = (callout, selector, attributes) => {
    const element = callout.querySelector(selector);
    if (element) Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  };
  const setText = (element, x, y, content) => {
    if (!element) return;
    element.setAttribute("x", x);
    element.setAttribute("y", y);
    if (content) element.textContent = content;
  };

  moveCallout(callouts[0], 194, 183, 249, "TAILLE");
  moveCallout(callouts[1], 224, 180, 249, "VENTRE");
}

const silhouetteObserver = new MutationObserver(adjustSilhouette);
const silhouetteContainer = document.querySelector("#bodyChanges");
const silhouetteProfile = document.querySelector("#profileCard");
if (silhouetteContainer) silhouetteObserver.observe(silhouetteContainer, { childList: true, subtree: true });
if (silhouetteProfile) silhouetteObserver.observe(silhouetteProfile, { childList: true, subtree: true });
adjustSilhouette();
