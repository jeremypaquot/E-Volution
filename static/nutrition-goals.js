/* L’objectif Recomposition est retiré de l’interface sans modifier les profils existants. */
function removeRecomposition() {
  const option = document.querySelector('#profileForm option[value="recomposition"]');
  option?.remove();
  const goal = document.querySelector('#profileForm select[name="nutritionGoal"]');
  if (goal?.value === "recomposition") goal.value = "maintenance";
}

removeRecomposition();
const nutritionForm = document.querySelector("#profileForm");
if (nutritionForm) new MutationObserver(removeRecomposition).observe(nutritionForm, { childList: true, subtree: true });
