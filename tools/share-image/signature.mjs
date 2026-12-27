/**
 * @brief Résume ce que montre l'image d'aperçu : le titre, les systèmes et leurs projets.
 *
 * @param {object} content JSON d'une langue (data/fr.json)
 *
 * @returns {string} texte qui change dès que l'image est à refaire
 */
export function signature({ meta, projects }) {
  const systems = projects.systems.map(
    (system) => [system.id, system.projects.map((project) => project.id)],
  );
  return JSON.stringify([meta.title, systems]);
}
