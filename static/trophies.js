/* Module passif : appelé uniquement après le rendu complet de app.js. */
(() => {
  const MILESTONES = [1, 5, 10, 15, 20, 25, 30];
  const dateLabel = date => new Date(date + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });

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
    const cards = MILESTONES.map(kg => {
      const unlockedAt = peak ? history.find(row => peak.weight - row.weight >= kg)?.date : null;
      return '<article class="trophy ' + (unlockedAt ? "unlocked" : "locked") + '"><span aria-hidden="true">🏆</span><strong>−' + kg + ' kg</strong><small>' + (unlockedAt ? "Débloqué le " + dateLabel(unlockedAt) : "À débloquer") + "</small></article>";
    }).join("");
    const info = peak ? 'Référence : <strong>' + fmt(peak.weight) + ' kg</strong> · perte actuelle : <strong>' + (loss > 0 ? "−" + fmt(loss) + " kg" : "—") + "</strong>" : "Ajoutez des mesures de poids pour commencer.";
    section.innerHTML = '<p class="eyebrow">MES TROPHÉES</p><h2>Chaque palier compte.</h2><p class="muted">' + info + '</p><div class="trophy-list">' + cards + "</div>";
  };

  window.removeRecomposition = () => {
    document.querySelector('#profileForm option[value="recomposition"]')?.remove();
    const goal = document.querySelector('#profileForm select[name="nutritionGoal"]');
    if (goal?.value === "recomposition") goal.value = "maintenance";
  };
})();
