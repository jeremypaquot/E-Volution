/* Trophées et vitesse : calculés exclusivement depuis l'historique de poids chargé par app.js. */
const TROPHY_MILESTONES = [1, 5, 10, 15, 20, 25, 30];
const MS_PER_DAY = 86400000;
const AVG_DAYS_PER_MONTH = 30.4375;

function validWeightHistory(rows) {
  return rows
    .filter(row => Number.isFinite(row.weight) && row.date)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.id || 0) - (b.id || 0));
}

function weightProgress(rows) {
  const weights = validWeightHistory(rows);
  if (!weights.length) return { weights, peak: null, current: null, loss: 0, trophies: [], speed: null };

  const peak = weights.reduce((highest, row) => row.weight > highest.weight ? row : highest, weights[0]);
  const peakIndex = weights.indexOf(peak);
  const afterPeak = weights.slice(peakIndex);
  const current = weights.at(-1);
  const loss = peak.weight - current.weight;
  const trophies = TROPHY_MILESTONES.map(kg => ({
    kg,
    unlockedAt: afterPeak.find(row => peak.weight - row.weight >= kg)?.date || null,
  }));
  const elapsedDays = Math.round((new Date(current.date + "T12:00") - new Date(peak.date + "T12:00")) / MS_PER_DAY);
  const speed = loss > 0 && elapsedDays > 0
    ? { weekly: loss / (elapsedDays / 7), monthly: loss / (elapsedDays / AVG_DAYS_PER_MONTH), elapsedDays }
    : null;
  return { weights, peak, current, loss, trophies, speed };
}

function displayDate(date) {
  return new Date(date + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

function achievementContainer() {
  let element = document.querySelector("#achievements");
  if (!element) {
    element = document.createElement("section");
    element.id = "achievements";
    element.className = "achievements";
    document.querySelector("#profileCard")?.after(element);
  }
  return element;
}

function sessionTrophyState(keys) {
  try {
    const storageKey = "evolution:trophies:" + (user?.id || "anonymous");
    const saved = sessionStorage.getItem(storageKey);
    const previous = JSON.parse(saved || "[]");
    sessionStorage.setItem(storageKey, JSON.stringify(keys));
    return { previous: Array.isArray(previous) ? previous : [], firstRender: saved === null };
  } catch {
    return { previous: [], firstRender: true };
  }
}

function renderAchievements() {
  const container = achievementContainer();
  if (!container || typeof measured !== "function") return;
  const progress = weightProgress(measured("weight"));
  const unlockedKeys = progress.trophies.filter(trophy => trophy.unlockedAt).map(trophy => trophy.kg + ":" + trophy.unlockedAt);
  const state = sessionTrophyState(unlockedKeys);
  const trophyCards = progress.trophies.map((trophy, index) => {
    const unlocked = Boolean(trophy.unlockedAt);
    const key = trophy.kg + ":" + trophy.unlockedAt;
    const newlyUnlocked = unlocked && !state.firstRender && !state.previous.includes(key);
    return '<article class="trophy ' + (unlocked ? "unlocked" : "locked") + (newlyUnlocked ? " new-trophy" : "") + '" style="--trophy-index:' + index + '"><span class="trophy-icon" aria-hidden="true">🏆</span><strong>−' + trophy.kg + ' kg</strong><small>' + (unlocked ? "Débloqué le " + displayDate(trophy.unlockedAt) : "À débloquer") + "</small></article>";
  }).join("");

  const speed = progress.speed
    ? '<article class="loss-speed positive"><div><p class="eyebrow">RYTHME ACTUEL</p><h3>Vitesse moyenne de perte de poids</h3><p class="muted">Depuis votre poids de référence de ' + fmt(progress.peak.weight) + ' kg.</p></div><div class="speed-values"><strong>−' + fmt(progress.speed.weekly) + '<small> kg / semaine</small></strong><span>−' + fmt(progress.speed.monthly) + ' kg / mois</span></div></article>'
    : '<article class="loss-speed neutral"><div><p class="eyebrow">RYTHME ACTUEL</p><h3>Vitesse moyenne de perte de poids</h3><p class="muted">Elle apparaîtra dès qu’une perte sera mesurable entre le poids maximum et la dernière mesure.</p></div><div class="speed-values"><strong>—</strong><span>En attente de données</span></div></article>';

  const reference = progress.peak
    ? 'Référence : <strong>' + fmt(progress.peak.weight) + ' kg</strong> le ' + displayDate(progress.peak.date) + (progress.loss > 0 ? ' · perte actuelle : <strong>−' + fmt(progress.loss) + ' kg</strong>' : "")
    : "Ajoutez des mesures de poids pour commencer à débloquer vos trophées.";
  container.innerHTML = '<div class="achievements-head"><div><p class="eyebrow">MES TROPHÉES</p><h2>Chaque palier compte.</h2><p class="muted">' + reference + '</p></div></div><div class="trophy-list" aria-label="Trophées de perte de poids">' + trophyCards + "</div>" + speed;
}

function renderEnhancements() {
  try { renderAchievements(); } catch (error) { console.error("Impossible d’afficher les trophées", error); }
  try { globalThis.applySilhouetteAdjustments?.(); } catch (error) { console.error("Impossible d’afficher la silhouette", error); }
}

/* Le rendu d’origine reste prioritaire : les données et les onglets ne dépendent jamais des widgets. */
if (typeof render === "function") {
  const renderApplication = render;
  render = function () {
    renderApplication();
    renderEnhancements();
  };
}

/* Exposé pour les vérifications automatisées locales, sans dépendance Supabase. */
globalThis.EvolutionDashboard = { TROPHY_MILESTONES, weightProgress };
