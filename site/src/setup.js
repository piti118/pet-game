/* The parent's side of the math map: three questions, a suggested start, and moving her along. */
import { ICON } from './art.js';
import { LOCK_PAY } from './boss.js';
import { esc } from './dom.js';
import { getPack } from './exercises.js';
import {
  LANDS,
  PUZZLES_IN_ROOM,
  REPLAY_PAY,
  STAR_PAY,
  SKILLS,
  STOPS,
  doneIn,
  isGate,
  isOpen,
  knows,
  landOf,
  roomsOf,
  suggest,
  taughtIn,
} from './journey.js';
import { QUEST_PAY, isReady } from './quest.js';
import { skillOf } from './review.js';

const STAGES = {
  '1A': 'Learning to count, no reading needed',
  '1B': 'Adds and takes away up to 10',
  '1C': 'Adds and takes away bigger numbers',
  '1D': 'Numbers past 100, clocks and rulers',
  '2A': 'Adds two-digit numbers',
  '2B': 'Takes away two-digit numbers',
  '': 'Some of each, or not sure',
};
export const newAnswers = () => ({ step: 0, stage: '', easy: [], hard: [], at: null });
/** Mark a skill as easy or hard, or take the mark off. It can't be both. */
export const mark = (answers, skill) => {
  const [here, other] = answers.step === 1 ? ['easy', 'hard'] : ['hard', 'easy'];
  answers[other] = answers[other].filter((key) => key !== skill);
  answers[here] = answers[here].includes(skill)
    ? answers[here].filter((key) => key !== skill)
    : [...answers[here], skill];
};
/** The suggested start, or the one a parent changed it to. */
export const planFor = (answers) => {
  const plan = suggest(answers);
  return { ...plan, at: answers.at || plan.at };
};

export const stopName = (stop) => (isGate(stop) ? `${landOf(stop).stage} gate` : getPack(stop).title);
const choice = (action, on, title, note = '') =>
  `<button data-a="${action}" aria-pressed="${on}"><b>${esc(title)}</b>${note}</button>`;
const page = (step, title, note, body, next) =>
  `<div class="page"><p class="note">Question ${step + 1} of 3</p><h1>${title}</h1><p class="note">${note}</p>${body}<button class="go" data-a="answered">${next}</button><button class="go alt" data-a="unanswer">Back</button></div>`;
const skills = (chosen) =>
  `<div class="answers two">${Object.entries(SKILLS)
    .map(([key, [name]]) => choice(`skill:${key}`, chosen.includes(key), name))
    .join('')}</div>`;

const planView = (answers) => {
  const { at, easy, tricky } = planFor(answers);
  const from = STOPS.indexOf(at);
  const coming = STOPS.slice(from).filter((stop) => !isGate(stop));
  const note = (stop) => {
    if (easy.includes(stop)) return 'Easy for her: one quick room';
    return `${getPack(stop).levels.length} rooms and their practice${tricky.includes(stop) ? ', a tricky one' : ''}`;
  };
  return `<div class="page"><p class="note">Our suggestion</p><h1>Start at ${esc(getPack(at).title)}</h1><p class="note">${landOf(at).name}, level ${landOf(at).stage}. After that the game picks what comes next.</p>${coming
    .slice(0, 4)
    .map(
      (stop) =>
        `<div class="job plan ${landOf(stop).id}"><i></i><span><b>${esc(getPack(stop).title)}</b>${note(stop)}</span></div>`,
    )
    .join(
      '',
    )}<p class="note">Her first three rooms are a quiet check. If all are perfect she skips the rest of that cave. If all are hard she goes one cave back.</p><button class="go" data-a="begin">Start here</button><div class="row"><button class="go alt" data-a="shift:-1" ${from ? '' : 'disabled'}>A bit easier</button><button class="go alt" data-a="shift:1" ${coming.length > 1 ? '' : 'disabled'}>A bit harder</button></div><button class="go alt" data-a="unanswer">Back</button></div>`;
};
export const questions = (answers) => {
  if (answers.step === 0)
    return page(
      0,
      'Where is she now?',
      'Pick the closest. You can change it at any time.',
      `<div class="answers">${Object.entries(STAGES)
        .map(([stage, note]) =>
          choice(
            `level:${stage}`,
            answers.stage === stage,
            stage ? `${stage === '1A' ? 'Just starting,' : 'Around'} ${stage}` : 'She is mixed',
            note,
          ),
        )
        .join('')}</div>`,
      'Next',
    );
  if (answers.step === 1)
    return page(
      1,
      'What is easy for her?',
      'She gets one quick room for these.',
      skills(answers.easy),
      'Next',
    );
  if (answers.step === 2)
    return page(
      2,
      'What is tricky for her?',
      'She gets every room for these.',
      skills(answers.hard),
      'See the suggestion',
    );
  return planView(answers);
};
/** The cave before or after, without the gates. */
export const caveBeside = (stop, by) => {
  const caves = LANDS.flatMap((land) => land.stops.filter((s) => !isGate(s)));
  return caves[caves.indexOf(stop) + by] || stop;
};

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const wereRight = ({ puzzles, first }) =>
  puzzles === first ? 'All right the first time' : `${first} right the first time`;
const placeOf = (path) => `${doneIn(path, path.at)} of ${count(roomsOf(path, path.at).length, 'room')}`;
/* The caves she has been in, the newest first. */
const cavesSeen = (path) =>
  LANDS.flatMap((land) => land.stops)
    .filter((stop) => !isGate(stop) && isOpen(path, stop) && (stop === path.at || doneIn(path, stop)))
    .reverse();
/** One line for the front page of the parent side: what she needs help with, or what she did today. */
export const mathNews = (path) => {
  for (const stop of cavesSeen(path)) {
    const stuck = getPack(stop).levels.find((_, i) => knows(path, stop, i + 1) === 'help');
    if (stuck) return `<em>Needs help: ${esc(stuck.name)}</em>`;
  }
  const { puzzles, first } = path.today;
  return puzzles
    ? `${count(puzzles, 'puzzle')} today, ${first} right the first time`
    : 'No puzzles yet today';
};
export const journeyView = (path) => {
  const { at, today, asked } = path;
  return `${asked ? '' : '<button class="go" data-a="questions">Answer 3 questions to set her start</button>'}<div class="job plan ${landOf(at).id}"><i></i><span>She is at<b>${esc(stopName(at))}</b>${placeOf(path)}, level ${landOf(at).stage}</span></div><p class="note">Today: ${today.puzzles ? `${count(today.puzzles, 'puzzle')}. ${wereRight(today)}.` : 'no puzzles yet.'}</p>`;
};
/** The rules of the map, folded away for a parent who wonders. */
export const howItWorks = (pay) =>
  `<details class="more" data-keep="how"><summary>How it works</summary>${[
    `A room has ${PUZZLES_IN_ROOM} puzzles, and finishing a cave opens the next one. A new room pays ${pay(6)} to ${pay(10)}. One she has done before pays ${pay(REPLAY_PAY)}, and ${pay(STAR_PAY)} more for each new star. Rooms from long before her start pay ${pay(REPLAY_PAY)}.`,
    `The daily quest pays ${pay(QUEST_PAY)} extra. Missing it costs nothing.`,
    'Help gives a clue, and after a real try it shows how to solve another one like it. It never fills in the answer. After three wrong tries she gets an easier puzzle. Only puzzles right the first time count for stars.',
    'After a room with mistakes, a practice room comes next. When every puzzle is right the first time she can skip it. Old puzzles come back after a day, 3 days, a week, 3 weeks and 2 months.',
    `Crystal Mines has a super boss, for a child who wants something hard. It is optional. Every two rooms of Tricky stories give a key, each key opens a lock, and a lock pays ${pay(LOCK_PAY)}. After the last one a big toy moves into her playroom. It can't be bought.`,
    '"Remembers it" means she was right the first time on three later days.',
  ]
    .map((text) => `<p class="note">${text}</p>`)
    .join('')}</details>`;

const KNOWS = {
  new: 'New',
  learning: 'Learning',
  knows: 'Knows it',
  remembers: 'Remembers it',
  help: 'Needs help',
};
const TOGETHER = 1;
const WHY = {
  pick: 'You picked this',
  help: 'She has missed it more than once',
  old: "She hasn't seen it for a while",
  new: 'The next room on her map',
};
const roomName = (stop, room) =>
  room ? getPack(stop).levels[taughtIn(room) - 1].name : `${stopName(stop)}, all mixed`;
/** Today's quest, for a parent. */
export const questView = (quest) =>
  quest
    ? `<h2>Daily quest</h2><div class="job ${quest.done ? 'done' : ''}">${ICON.gift}<span><b>${esc(roomName(quest.stop, quest.room))}</b>${quest.done ? 'Done today' : WHY[quest.why]}</span></div>`
    : '';
/* What became of a lesson from before the daily quest. */
const nowIs = ({ pack, lv, rep, done }, path) => {
  if (done && !rep) return 'Done';
  if (!STOPS.includes(pack)) return lv ? 'Not in the game any more' : 'The daily quest does this now';
  if (!path.picks.includes(skillOf(pack, isGate(pack) ? 0 : lv))) return 'She has had it as a daily quest';
  return isReady(path, skillOf(pack, isGate(pack) ? 0 : lv))
    ? 'Comes up as a daily quest'
    : 'Comes up once her map gets there';
};
export const oldLessonsView = (lessons, path) =>
  lessons.length
    ? `<h2>Your extra lessons</h2><p class="note">The daily quest takes their place. She keeps every coin she earned.</p>${lessons
        .map((lesson) => {
          const pack = getPack(lesson.pack);
          const name = pack?.levels[lesson.lv - 1]?.name || (pack?.stage ? pack.title : 'Practice');
          return `<div class="job">${ICON.math}<span><b>${esc(name)}</b>${nowIs(lesson, path)}</span></div>`;
        })
        .join('')}<button class="go alt" data-a="readlessons">Got it</button>`
    : '';
/** What she knows, cave by cave, for a parent. The cave she is at is open. */
export const skillsView = (path, quest) => {
  const cave = (stop) => {
    const skills = getPack(stop).levels.map(({ name }, i) => ({
      name,
      how: knows(path, stop, i + 1),
      room: i + 1,
      isQuest:
        path.picks.includes(skillOf(stop, i + 1)) ||
        (quest && !quest.done && quest.skill === skillOf(stop, i + 1)),
    }));
    const sure = skills.filter(({ how }) => how === 'knows' || how === 'remembers').length;
    const stuck = skills.filter(({ how }) => how === 'help').slice(0, TOGETHER);
    return `<details class="skills" data-keep="${stop}" ${stop === path.at ? 'open' : ''}><summary><b>${esc(stopName(stop))}</b>${sure} of ${skills.length} known</summary><ul>${skills.map(({ name, how, room, isQuest }) => `<li><button data-a="about:${stop}:${room}"><span>${esc(name)}${isQuest ? ICON.gift : ''}</span><em class="${how}">${KNOWS[how]}</em></button></li>`).join('')}</ul>${stuck.map(({ name }) => `<p class="note">Try "${esc(name)}" together once. She has missed it more than once.</p>`).join('')}</details>`;
  };
  return `<h2>What she knows</h2><p class="note">Tap a skill to try it, or to make it the daily quest.</p>${cavesSeen(path).map(cave).join('') || '<p class="note">Nothing yet. It fills up as she plays.</p>'}`;
};
