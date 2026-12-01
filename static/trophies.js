/* Module passif : appelé uniquement après le rendu complet de app.js. */
(() => {
  const MILESTONES = [1, 5, 10, 15, 20, 25, 30];
  const dateLabel = date => new Date(date + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  const daysBetween = (from, to) => Math.round((new Date(to + "T12:00") - new Date(from + "T12:00")) / 86400000);

  const setSilhouette = () => {
    const silhouette = document.querySelector("#bodyChanges .silhouette");
    if (!silhouette) return;
    silhouette.classList.toggle("female", profile?.sex === "female");
  };

  window.renderTrophies = () => {
    const profileCard = document.querySelector("#profileCard");
    if (!profileCard || typeof measured !== "function") return;
    let section = document.querySelector("#achievements");
    if (!section) {
      section = document.createElement("section");
      section.id = "achievements";
      section.className = "achievements";
      profileCard.after(section);
    }
    const weights = measured("weight");
    const peak = weights.length ? weights.reduce((highest, row) => row.weight > highest.weight ? row : highest, weights[0]) : null;
    const history = peak ? weights.slice(weights.indexOf(peak)) : [];
    const current = weights.at(-1);
    const loss = peak && current ? peak.weight - current.weight : 0;
    const elapsedDays = peak && current ? daysBetween(peak.date, current.date) : 0;
    const hasSpeed = loss > 0 && elapsedDays > 0;
    const cards = MILESTONES.map(kg => {
      const unlockedAt = peak ? history.find(row => peak.weight - row.weight >= kg)?.date : null;
      return '<article class="trophy ' + (unlockedAt ? "unlocked" : "locked") + '"><span aria-hidden="true">🏆</span><strong>−' + kg + ' kg</strong><small>' + (unlockedAt ? "Débloqué le " + dateLabel(unlockedAt) : "À débloquer") + "</small></article>";
    }).join("");
    const info = peak ? 'Référence : <strong>' + fmt(peak.weight) + ' kg</strong> · perte actuelle : <strong>' + (loss > 0 ? "−" + fmt(loss) + " kg" : "—") + "</strong>" : "Ajoutez des mesures de poids pour commencer.";
    const speed = hasSpeed
      ? '<div class="speed-values"><strong>−' + fmt(loss / (elapsedDays / 7)) + '<small> kg / semaine</small></strong><span>−' + fmt(loss / (elapsedDays / 30.4375)) + ' kg / mois</span></div>'
      : '<div class="speed-values pending"><strong>—</strong><span>En attente de données</span></div>';
    section.innerHTML = '<p class="eyebrow">MES TROPHÉES</p><h2>Chaque palier compte.</h2><p class="muted">' + info + '</p><div class="trophy-list">' + cards + '</div><article class="loss-speed"><div><p class="eyebrow">RYTHME ACTUEL</p><h3>Vitesse moyenne de perte de poids</h3><p class="muted">' + (hasSpeed ? 'Calculée depuis votre poids de référence.' : 'Elle apparaîtra dès qu’une perte sera mesurable entre deux dates.') + '</p></div>' + speed + '</article>';
    setSilhouette();
  };

  window.removeRecomposition = () => {
    document.querySelector('#profileForm option[value="recomposition"]')?.remove();
    const goal = document.querySelector('#profileForm select[name="nutritionGoal"]');
    if (goal?.value === "recomposition") goal.value = "maintenance";
  };
})();
