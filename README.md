# Watrous family history

The family tree website for Jason's and Pamela's families.

- Site: hosted on GitHub Pages from this repository.
- Data, sign-in, stories and photos: Supabase project `watrous-family`.
- Living relatives are only visible to signed-in family members (enforced by database rules).
- Tree drawing: [family-chart](https://github.com/donatso/family-chart) (MIT), D3, supabase-js (vendored in `lib/`).
- The view behind the tree: `art.js` paints 14 scenes in code, one per generation, and `world.js` lights and moves them with WebGL as you change "Generations up".
