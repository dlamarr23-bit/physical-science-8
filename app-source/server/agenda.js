// The daily agenda (Donny, 2026-12-31): /agenda for students, filled in from his Lesson Plans, and the preview of each
// day on /lesson-plans. These are the rules both use, so the preview is always what students get: build.mjs puts this
// file in the site's server (/api/agenda, worker.js) and in assets/agenda-rules.js (window.PS8Agenda).
//
// Nothing here has to be filled in by hand. Each link of a lesson day becomes a box: its name tidied up, a picture for
// its kind, and hidden when it looks like a teacher's copy (a Google file, a results page, a link with no name, a note,
// or something already listed that day). Each day has a learning objective and NGSS standards (agenda-days.json, by the
// lesson's id), or its topic's. What he changes in the preview is kept with the plan: on a link (ag: {t: words, s: small
// words, p: picture, u: link for students, on: shown or not}) and on a lesson (goal, std). Lessons are kept in
// school-day order and every school year uses the same list, so his changes are there again the next year.

const PE = 'https://www.nextgenscience.org/pe/';
const PRACTICES = 'https://www.nextgenscience.org/sites/default/files/resource/files/Appendix%20F%20%20Science%20and%20Engineering%20Practices%20in%20the%20NGSS%20-%20FINAL%20060513.pdf';
const MATTER = '-matter-and-its-interactions', MOTION = '-motion-and-stability-forces-and-interactions', ENERGY = '-energy',
  WAVES = '-waves-and-their-applications-technologies-information-transfer', CELLS = '-molecules-organisms-structures-and-processes',
  ECO = '-ecosystems-interactions-energy-and-dynamics', EARTH = '-earths-systems', DESIGN = '-engineering-design';

// code: [a short name, the standard's own words, the end of its address on nextgenscience.org]
export const STANDARDS = Object.fromEntries(Object.entries({
  'MS-PS1-1': ['Atoms and molecules', 'Develop models to describe the atomic composition of simple molecules and extended structures.', MATTER],
  'MS-PS1-2': ['Signs of a chemical reaction', 'Analyze and interpret data on the properties of substances before and after the substances interact to determine if a chemical reaction has occurred.', MATTER],
  'MS-PS1-3': ['Synthetic materials', 'Gather and make sense of information to describe that synthetic materials come from natural resources and impact society.', MATTER],
  'MS-PS1-4': ['Particle motion and states of matter', 'Develop a model that predicts and describes changes in particle motion, temperature, and state of a pure substance when thermal energy is added or removed.', MATTER],
  'MS-PS1-5': ['Conservation of matter', 'Develop and use a model to describe how the total number of atoms does not change in a chemical reaction and thus mass is conserved.', MATTER],
  'MS-PS1-6': ['Heating and cooling with chemistry', 'Undertake a design project to construct, test, and modify a device that either releases or absorbs thermal energy by chemical processes.', MATTER],
  'MS-PS2-1': ["Newton's third law and collisions", "Apply Newton's Third Law to design a solution to a problem involving the motion of two colliding objects.", MOTION],
  'MS-PS2-2': ['Forces, mass, and motion', "Plan an investigation to provide evidence that the change in an object's motion depends on the sum of the forces on the object and the mass of the object.", MOTION],
  'MS-PS2-3': ['Electric and magnetic force strength', 'Ask questions about data to determine the factors that affect the strength of electric and magnetic forces.', MOTION],
  'MS-PS2-4': ['Gravity and mass', 'Construct and present arguments using evidence to support the claim that gravitational interactions are attractive and depend on the masses of interacting objects.', MOTION],
  'MS-PS2-5': ['Fields and forces at a distance', 'Conduct an investigation and evaluate the experimental design to provide evidence that fields exist between objects exerting forces on each other even though the objects are not in contact.', MOTION],
  'MS-PS3-1': ['Kinetic energy, mass, and speed', 'Construct and interpret graphical displays of data to describe the relationships of kinetic energy to the mass of an object and to the speed of an object.', ENERGY],
  'MS-PS3-2': ['Potential energy and position', 'Develop a model to describe that when the arrangement of objects interacting at a distance changes, different amounts of potential energy are stored in the system.', ENERGY],
  'MS-PS3-3': ['Controlling heat transfer', 'Apply scientific principles to design, construct, and test a device that either minimizes or maximizes thermal energy transfer.', ENERGY],
  'MS-PS3-4': ['Heat, matter, and temperature', 'Plan an investigation to determine the relationships among the energy transferred, the type of matter, the mass, and the change in the average kinetic energy of the particles as measured by the temperature of the sample.', ENERGY],
  'MS-PS3-5': ['Kinetic energy and energy transfer', 'Construct, use, and present arguments to support the claim that when the kinetic energy of an object changes, energy is transferred to or from the object.', ENERGY],
  'MS-PS4-1': ['Wave amplitude and energy', 'Use mathematical representations to describe a simple model for waves that includes how the amplitude of a wave is related to the energy in a wave.', WAVES],
  'MS-PS4-2': ['Waves and materials', 'Develop and use a model to describe that waves are reflected, absorbed, or transmitted through various materials.', WAVES],
  'MS-PS4-3': ['Digital and analog signals', 'Integrate qualitative scientific and technical information to support the claim that digitized signals are a more reliable way to encode and transmit information than analog signals.', WAVES],
  'MS-LS1-1': ['Living things are made of cells', 'Conduct an investigation to provide evidence that living things are made of cells; either one cell or many different numbers and types of cells.', CELLS],
  'MS-LS1-2': ['Parts of a cell', 'Develop and use a model to describe the function of a cell as a whole and ways the parts of cells contribute to the function.', CELLS],
  'MS-LS1-3': ['Body systems', 'Use argument supported by evidence for how the body is a system of interacting subsystems composed of groups of cells.', CELLS],
  'MS-LS1-6': ['Photosynthesis', 'Construct a scientific explanation based on evidence for the role of photosynthesis in the cycling of matter and flow of energy into and out of organisms.', CELLS],
  'MS-LS1-7': ['Energy from food', 'Develop a model to describe how food is rearranged through chemical reactions forming new molecules that support growth and/or release energy as this matter moves through an organism.', CELLS],
  'MS-LS2-2': ['Interactions in ecosystems', 'Construct an explanation that predicts patterns of interactions among organisms across multiple ecosystems.', ECO],
  'MS-LS2-3': ['Matter and energy in ecosystems', 'Develop a model to describe the cycling of matter and flow of energy among living and nonliving parts of an ecosystem.', ECO],
  'MS-ESS2-3': ['Plate motion', 'Analyze and interpret data on the distribution of fossils and rocks, continental shapes, and seafloor structures to provide evidence of the past plate motions.', EARTH],
  'MS-ESS2-4': ['The water cycle', "Develop a model to describe the cycling of water through Earth's systems driven by energy from the sun and the force of gravity.", EARTH],
  'MS-ESS3-3': ['Human impact on the environment', 'Apply scientific principles to design a method for monitoring and minimizing a human impact on the environment.', '-earth-and-human-activity'],
  'MS-ETS1-1': ['Defining a design problem', 'Define the criteria and constraints of a design problem with sufficient precision to ensure a successful solution, taking into account relevant scientific principles and potential impacts on people and the natural environment that may limit possible solutions.', DESIGN],
  'MS-ETS1-2': ['Comparing designs', 'Evaluate competing design solutions using a systematic process to determine how well they meet the criteria and constraints of the problem.', DESIGN],
  'MS-ETS1-4': ['Testing and improving a design', 'Develop a model to generate data for iterative testing and modification of a proposed object, tool, or process such that an optimal design can be achieved.', DESIGN],
  'Science Practice 3': ['Investigations', 'Planning and carrying out investigations.', ''],
  'Science Practice 4': ['Data', 'Analyzing and interpreting data.', ''],
  'Science Practice 5': ['Math', 'Using mathematics and computational thinking.', ''],
  'Science Practice 8': ['Information', 'Obtaining, evaluating, and communicating information.', '']
}).map(([c, [name, words, end]]) => [c, { name, words, url: end ? PE + c.toLowerCase() + end : PRACTICES }]));

// the pictures a box can have (assets/type-icons/<name>.png)
export const PICTURES = ['classwork', 'reading', 'video-check', 'brainpop', 'lab', 'sim', 'practice-set', 'game', 'review-game', 'escape-room', 'live-lesson', 'self-check', 'test', 'other'];
const PICS = new Set(PICTURES);

// a topic's unit (its color on the site), chapter picture, objective and standards, from its name
const TOPICS = [
  [/safety|getting started/i, 'u0', '', 'I can work safely and follow directions in science class.', ['Science Practice 3']],
  [/cast|review|testing/i, 'u0', '', 'I can review what I have learned in science.', ['Science Practice 4']],
  [/frame/i, 'u1', 'u1-t1', 'I can use a reference point to describe motion.', ['MS-PS2-2']],
  [/speed.*graph|distance/i, 'u1', 'u1-t2', 'I can use distance and time to describe motion.', ['MS-PS2-2']],
  [/inertia|net force/i, 'u1', 'u1-t3', "I can explain how forces change an object's motion.", ['MS-PS2-2']],
  [/friction/i, 'u1', 'u1-t4', 'I can explain how friction transfers energy.', ['MS-PS2-2', 'MS-PS3-5']],
  [/mass|acceleration|collision/i, 'u1', 'u1-t5', "I can explain how mass and force affect an object's motion.", ['MS-PS2-1', 'MS-PS2-2']],
  [/kinetic/i, 'u1', 'u1-t5', 'I can explain how mass and speed affect kinetic energy.', ['MS-PS3-1']],
  [/gravity|potential/i, 'u2', 'u2-t1', 'I can explain how gravity and height affect energy.', ['MS-PS2-4', 'MS-PS3-2']],
  [/magnet|electric/i, 'u3', 'u3-t1', 'I can explain how electric and magnetic forces act at a distance.', ['MS-PS2-3', 'MS-PS2-5']],
  [/wave|light|sound/i, 'u4', 'u4-t1', 'I can describe the parts of a wave and the energy it carries.', ['MS-PS4-1']],
  [/phase/i, 'u5', 'u5-t3', 'I can explain what happens to particles during a phase change.', ['MS-PS1-4', 'MS-PS3-4']],
  [/molecular level/i, 'u5', 'u5-t2', 'I can explain how energy changes the way particles move.', ['MS-PS1-4']],
  [/heat|thermal|temperature/i, 'u5', 'u5-t1', 'I can explain how heat moves between objects.', ['MS-PS3-3', 'MS-PS3-4']],
  [/molecular comp|atom/i, 'u6', 'u6-t1', 'I can use models to describe atoms and molecules.', ['MS-PS1-1']],
  [/propert/i, 'u6', 'u6-t2', 'I can use properties to tell if a chemical reaction happened.', ['MS-PS1-2']],
  [/conservation|reaction/i, 'u6', 'u6-t3', 'I can explain why matter is conserved in a chemical reaction.', ['MS-PS1-5']],
  [/synthetic|natural/i, 'u6', 'u6-t4', 'I can explain how synthetic materials come from natural resources.', ['MS-PS1-3']]
];
export function topicInfo(t) {
  const row = TOPICS.find((r) => r[0].test((t && t.name) || '')) || [null, 'u0', '', 'I can learn something new in science today.', []];
  const unit = t && /^u[0-6]$/.test(t.unit || '') ? t.unit : row[1];
  return { unit, art: unit === row[1] ? row[2] : '', goal: row[3], std: row[4] };
}

// lesson id: [objective, [standards], chapter picture]
const DAYS = __AGENDA_DAYS__;

/* ---------- what he changed in the preview, each part checked ---------- */
const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const link = (v) => { const u = typeof v === 'string' ? v.trim().slice(0, 2000) : ''; return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; };
export function cleanAg(a) {
  if (!a || typeof a !== 'object') return null;
  const out = {};
  if (str(a.t, 160)) out.t = str(a.t, 160);
  if (str(a.s, 160)) out.s = str(a.s, 160);
  if (PICS.has(a.p)) out.p = a.p;
  if (link(a.u)) out.u = link(a.u);
  if (typeof a.on === 'boolean') out.on = a.on;
  return Object.keys(out).length ? out : null;
}
export function cleanDay(l) { // the objective and standards he changed on a lesson
  const out = {};
  if (str(l && l.goal, 400)) out.goal = str(l.goal, 400);
  if (l && Array.isArray(l.std)) out.std = l.std.filter((c, i, all) => Object.hasOwn(STANDARDS, c) && all.indexOf(c) === i).slice(0, 6);
  return out;
}

/* ---------- a link as a box ---------- */
const BRANDS = [[/edpuzzle/i, 'Edpuzzle'], [/quizlet/i, 'Quizlet'], [/kahoot/i, 'Kahoot'], [/gimkit/i, 'Gimkit'], [/blooket/i, 'Blooket'], [/\bixl\b/i, 'IXL'], [/brain\s?pop/i, 'BrainPOP'], [/wayground|quizizz/i, 'Review']];
const hostOf = (u) => { const m = /^https?:\/\/([^/?#]+)/i.exec(u || ''); return m ? m[1].toLowerCase() : ''; };
const tidy = (s) => s.replace(/\(\s*\)/g, ' ').replace(/\s+/g, ' ').replace(/^[\s\-\u2013\u2014:|,]+|[\s\-\u2013\u2014:|,]+$/g, '').replace(/\s*\u2014\s*/g, ': ');
export function boxName(it) {
  let s = tidy(String(it.t || '').replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]/gu, ' ')
    .replace(/\.(mp4|mkv|mov|pdf)\b/gi, ' ').replace(/\|\s*\d+\w{0,2}( grade.*)?$/i, ' ').replace(/\bPear\s?(Assessment|Deck)\b/gi, ' '));
  const host = hostOf(it.u), brand = BRANDS.find((b) => b[0].test(host)) || BRANDS.find((b) => b[0].test(s));
  if (!brand || /youtu/.test(host)) return s;
  const rest = tidy(s.replace(new RegExp(brand[0].source, 'gi'), ' ')).replace(/^\((.*)\)$/, '$1');
  return !rest || rest.toLowerCase() === brand[1].toLowerCase() ? brand[1] : brand[1] + ': ' + rest.replace(/^review\s*[-:]\s*/i, '');
}
function pictureOf(it, name) {
  const host = hostOf(it.u), u = it.u || '';
  if (/youtu|edpuzzle/.test(host)) return 'video-check';
  if (/gimkit|blooket|kahoot/.test(host)) return 'game';
  if (/quizlet|ixl\.com|classroom\.google/.test(host) || /pages\.dev\/flashcards/.test(u)) return 'practice-set';
  if (/wayground|quizizz/.test(host)) return 'review-game';
  if (/brainpop/i.test(name) || /brainpop/.test(host)) return 'brainpop';
  if (/escape room/i.test(name)) return 'escape-room';
  if (/\b(test|benchmark)\b/i.test(name)) return 'test';
  if (/\blab\b/i.test(name)) return 'lab';
  if (/\bsim(ulation)?\b|phet|skate park/i.test(name) || /phet\.colorado|sites\.google/.test(host)) return 'sim';
  if (/article|reading/i.test(name)) return 'reading';
  const kind = (/[?&]kind=([a-z-]+)/.exec(u) || [])[1];
  if (PICS.has(kind)) return kind;
  return /peardeck|edulastic/.test(host) ? 'self-check' : 'other';
}
// Pages that only open for the teacher, or that would show the answers: the box has words, and no link, unless he adds one.
const teacherPage = (u) => /gimkit\.com\/(view|edit)|dashboard\.blooket\.com|create\.kahoot\.it|(peardeck|edulastic)\.com\/author|(wayground|quizizz)\.com\/(activity\/)?admin|classroom\.google\.com\/.*copy_preview/i.test(u);

// Every link of a lesson, in order: {id, t, s, p, u, on, why: the reason it starts hidden, auto: on before he changed it, own: the plain words}
export function boxesOf(lesson) {
  const seen = new Set();
  return ((lesson && lesson.items) || []).map((it) => {
    const ag = cleanAg(it.ag) || {}, name = boxName(it), u = link(it.u);
    let why = '';
    if (!u) why = 'a note';
    else if (/(docs|drive|script)\.google\.com|forms\.gle|kami\.app/.test(hostOf(u))) why = 'Google file';
    else if (/pages\.dev\/(launchpad|lesson-plans|pass\/tests)/.test(u)) why = 'results page';
    else if (!String(it.t || '').trim() || !name || name === 'YouTube') why = 'no name';
    else if (seen.has(name.toLowerCase()) || seen.has(u)) why = 'already listed';
    const on = typeof ag.on === 'boolean' ? ag.on : !why;
    if (on) { seen.add(name.toLowerCase()); if (u) seen.add(u); }
    const own = name || 'Assignment';
    return { id: it.id, t: ag.t || own, s: ag.s || '', p: ag.p || pictureOf(it, name), u: ag.u || (teacherPage(u) ? '' : u), on, why, auto: !why, own, noLink: !ag.u && Boolean(u) && teacherPage(u) };
  });
}
export function dayOf(plan, lesson) {
  const topic = (plan.topics || []).find((t) => t.id === lesson.topic), info = topicInfo(topic), own = cleanDay(lesson);
  const pre = Object.hasOwn(DAYS, lesson.id) ? DAYS[lesson.id] : null;
  const art = (pre && pre[2] && pre[2].startsWith(info.unit) && pre[2]) || info.art || (info.unit === 'u0' ? '' : info.unit);
  return { topic: topic ? topic.name : '', unit: info.unit, art, goal: own.goal || (pre && pre[0]) || info.goal, std: own.std || (pre && pre[1].length ? pre[1] : info.std),
    boxes: boxesOf(lesson), changed: Boolean(own.goal || own.std || ((lesson.items || []).some((it) => cleanAg(it.ag)))) };
}

/* ---------- which day is which ---------- */
const at = (d) => new Date(d + 'T00:00:00Z');
const next = (d) => new Date(at(d).getTime() + 864e5).toISOString().slice(0, 10);
// The dates of the first n school days of a school year: weekdays, without the days off, up to the last day of school.
export function schoolDays(cal, n) {
  const out = [], off = (cal.off || []);
  for (let d = cal.first, g = 0; out.length < n && g < 500 && (!cal.last || d <= cal.last); d = next(d), g++) {
    const w = at(d).getUTCDay();
    if (w && w < 6 && !off.some((o) => o.a <= d && d <= o.b)) out.push(d);
  }
  return out;
}
// What a student's page is sent: this school year's days up to today and nothing later, and only the boxes that are on.
export function agendaFor(plan, today) {
  const years = Object.keys(plan.cal).sort(), year = years.filter((y) => plan.cal[y].first <= today).pop() || years[0], cal = plan.cal[year];
  const dates = schoolDays(cal, plan.lessons.length);
  const days = dates.filter((d) => d <= today).map((d, i) => {
    const o = dayOf(plan, plan.lessons[i]);
    return { d, topic: o.topic, unit: o.unit, art: o.art, goal: o.goal, std: o.std,
      items: o.boxes.filter((b) => b.on).map((b) => { const x = { t: b.t, p: b.p }; if (b.s) x.s = b.s; if (b.u) x.u = b.u; return x; }) };
  });
  return { today, first: cal.first, last: cal.last || '', next: dates.find((d) => d > today) || '', off: (cal.off || []).map((o) => ({ a: o.a, b: o.b, t: o.t })), days };
}
