/* Drawn people: one simple figure, many heads. For the queue at the counter, the bank and the group in Wrocław. */
window.SamPeople = (() => {
  'use strict';
  const INK = '#14161B', SKIN = '#E8B48C', HAIR = '#1D1A1C';
  const LOOKS = [ // [behind the head, in front of it]
    h => ['', `<path fill="${h}" d="M27 44C22 20 36 8 53 8c17 0 26 13 20 36-2-8-5-13-9-16-8 3-22 3-29-1-4 4-7 9-8 17z"/>`],
    h => [`<path fill="${h}" d="M22 88C19 60 20 8 50 8s31 52 28 80c-6 3-14 3-18 0H40c-4 3-12 3-18 0z"/>`, `<path fill="${h}" d="M28 42C28 22 38 15 50 15s22 7 22 27c-5-5-9-10-11-15-8 7-20 11-33 15z"/>`],
    h => [`<circle fill="${h}" cx="50" cy="10" r="9"/>`, `<path fill="${h}" d="M28 41C26 20 38 11 50 11s24 9 22 30c-4-9-11-14-22-14s-18 5-22 14z"/>`],
    h => [`<g fill="${h}"><circle cx="30" cy="30" r="12"/><circle cx="70" cy="30" r="12"/><circle cx="27" cy="46" r="9"/><circle cx="73" cy="46" r="9"/><circle cx="40" cy="16" r="12"/><circle cx="60" cy="16" r="12"/><circle cx="50" cy="12" r="11"/></g>`, `<g fill="${h}"><circle cx="37" cy="24" r="8"/><circle cx="50" cy="21" r="8"/><circle cx="63" cy="24" r="8"/></g>`],
    h => [`<path fill="${h}" d="M22 96C18 74 20 6 50 6s32 68 28 90z"/>`, `<path fill="${h}" fill-rule="evenodd" d="M50 9c17 0 25 14 24 34-1 20-11 33-24 33S27 63 26 43C25 23 33 9 50 9zm0 12c-11 0-16 9-16 21 0 14 7 25 16 25s16-11 16-25c0-12-5-21-16-21z"/>`],
    h => ['', `<path fill="${h}" d="M28 33C28 17 37 9 50 9s22 8 22 24H28z"/><rect fill="${h}" x="26" y="29" width="62" height="7" rx="3.500"/>`],
    h => ['', `<path fill="${h}" d="M29 40c0 24 8 34 21 34s21-10 21-34c-3 9-8 13-13 13-5-2-11-2-16 0-5 0-10-4-13-13z"/><path fill="${h}" d="M28 38C25 18 36 10 50 10s25 8 22 28c-3-9-9-13-22-13s-19 4-22 13z"/>`],
    h => ['', `<path fill="${h}" d="M27 42C24 18 38 8 54 9c14 1 21 12 19 33-3-7-6-11-9-14-14 1-25-1-31-6-3 5-5 11-6 20z"/><g fill="none" stroke="${INK}" stroke-width="2.400"><circle cx="41.500" cy="44" r="7.500"/><circle cx="58.500" cy="44" r="7.500"/><path d="M49 43h2"/></g>`]
  ];
  const svg = inner => `<svg viewBox="0 0 100 124" aria-hidden="true">${inner}</svg>`;
  const body = (shirt, skin) => `<path fill="${shirt}" d="M4 124C4 94 22 82 50 82s46 12 46 42z"/><path fill="${skin}" d="M41 66h18v17c0 6-18 6-18 0z"/>`;
  const eyes = `<g fill="${INK}"><circle cx="42" cy="44" r="2.600"/><circle cx="58" cy="44" r="2.600"/></g>`;
  const line = (d, c = '', w = 2.6) => `<path class="${c}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" d="${d}"/>`;
  const ears = `<ellipse fill="${SKIN}" cx="28.500" cy="46" rx="4" ry="6"/><ellipse fill="${SKIN}" cx="71.500" cy="46" rx="4" ry="6"/>`;

  const bust = ([look, skin, hair, shirt]) => { const [back, front] = LOOKS[look](hair);
    return svg(`${back}${body(shirt, skin)}<ellipse fill="${skin}" cx="50" cy="44" rx="21.500" ry="26"/>${eyes}${line('M43 55q7 7 14 0')}${front}`); };
  /* Sam: hair tied back, moustache and goatee. Smiles, or does not understand a word (.hm) */
  const sam = shirt => svg(`${body(shirt, SKIN)}${ears}<ellipse fill="${SKIN}" cx="50" cy="44" rx="21.500" ry="26"/>${eyes}${line('M37.500 37.500q4-2.500 8-.5M54.500 37q4-2 8 .5')}${line('M43.500 58.500q6.500 6 13 0', 'yes')}${line('M44 61q3-3.500 6 0t6 0', 'hm')}<path fill="${HAIR}" d="M40 56.500c2.500-5 7-5.800 10-3.500 3-2.300 7.500-1.500 10 3.500-4-1.700-7-1.200-10 .3-3-1.500-6-2-10-.3zM44 66c4-1.700 8-1.700 12 0 .3 4-2.800 6-6 6s-6.300-2-6-6zM27.500 42C25 19 37 9.500 50 9.500S75 19 72.500 42c-1.500-8-4-14-9-17-8-2-19-2-27 0-5 3-7.500 9-9 17z"/>`);
  const samBack = shirt => svg(`${body(shirt, SKIN)}${ears}<path fill="${HAIR}" d="M27.500 46C24 20 36 9.500 50 9.500S76 20 72.500 46C71 59 63 68.500 50 68.500S29 59 27.500 46z"/><path fill="none" stroke="#3D3431" stroke-width="2" stroke-linecap="round" d="M33 30q7 2 10 5M67 30q-7 2-10 5M36 57q6-3 9-9M64 57q-6-3-9-9"/><circle cx="50" cy="40" r="9" fill="#332B28"/><path fill="none" stroke="#4E433F" stroke-width="2" stroke-linecap="round" d="M44.500 38q5.500-4 11 0M46 43q4-2.500 8 0"/><text x="50" y="111" text-anchor="middle" font-family="Sam Display" font-weight="900" font-size="15" fill="#FFC02E">SAM</text>`);

  /* look, skin, hair or cloth, shirt */
  const GROUP = [
    [3, '#A8693F', '#1D1A1C', '#FFC02E'], [1, '#F2C9A1', '#6B3A22', '#D62E47'], null, [0, '#F6D7B8', '#C98B3C', '#21B8C4'], [4, '#E8B48C', '#D62E47', '#2FB574'],
    [7, '#8A5430', '#14161B', '#F6F2EA'], [2, '#E8B48C', '#3A2419', '#FF7F3F'], [6, '#F2C9A1', '#8C4A22', '#14161B'], [1, '#C98A5E', '#1D1A1C', '#5AA9FF'], [5, '#F2C9A1', '#D62E47', '#0F5F66'],
    [0, '#C98A5E', '#1D1A1C', '#2FB574'], [3, '#F2C9A1', '#8C2F1B', '#14161B'], [7, '#F6D7B8', '#6B3A22', '#FFC02E'], [2, '#8A5430', '#14161B', '#D62E47'], [6, '#C98A5E', '#2A1B14', '#F6F2EA'],
    [1, '#F6D7B8', '#C98B3C', '#0F5F66'], [5, '#C98A5E', '#FFC02E', '#14161B'], [4, '#F2C9A1', '#0F7F89', '#FF7F3F'], [0, '#8A5430', '#14161B', '#21B8C4'], [2, '#F2C9A1', '#8C4A22', '#2FB574']];
  const QUEUE = [
    [0, '#E8B48C', '#1D1A1C', '#D62E47'], [4, '#F2C9A1', '#0F7F89', '#14161B'], [6, '#D9A274', '#2A1B14', '#F6F2EA'], [7, '#E8B48C', '#8A8F99', '#0F5F66'], [4, '#E8B48C', '#D62E47', '#2A2E38'],
    [5, '#E8B48C', '#14161B', '#FF7F3F'], [4, '#F2C9A1', '#2A2E38', '#D62E47'], [0, '#C98A5E', '#3A2419', '#2FB574'], [6, '#E8B48C', '#8A8F99', '#14161B'], [4, '#D9A274', '#FF7F3F', '#14161B'],
    [7, '#D9A274', '#1D1A1C', '#F6F2EA'], [4, '#E8B48C', '#2FB574', '#14161B'], [0, '#F2C9A1', '#8A8F99', '#0F7F89'], [6, '#C98A5E', '#1D1A1C', '#D62E47']];
  return { bust, sam, samBack, GROUP, QUEUE };
})();
