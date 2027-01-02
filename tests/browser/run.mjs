/* Plays the built game in a phone-sized browser. Needs Playwright with Chromium on the machine; it is not a
   dependency of the game: `node tests/browser/run.mjs [folder for screenshots] [part of a scenario's name]`. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from '../../scripts/serve.mjs';
import { COOK } from '../../site/src/catalog.js';
import { DECOR, SLOTS, costOfDecor, isToy } from '../../site/src/decor.js';
import { STORY_IDEAS } from '../../site/src/puzzles/stories.js';
import { toCode } from '../../site/src/storage.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(import.meta.dirname, '../..');
const [shots, only = ''] = process.argv.slice(2);
const work = await mkdtemp(join(tmpdir(), 'pet-game-'));
const build = (version, folder) => {
  execFileSync('node', [join(root, 'scripts/build.mjs'), version, folder]);
};
const site = join(work, 'site');
build('test-1', site);
const next = join(work, 'next');
build('test-2', next);
const oldSave = JSON.parse(readFileSync(join(root, 'tests/saves/v1-prototype.json'), 'utf8'));

const browser = await chromium.launch();
const open = async (folder, save) => {
  const server = await serve(folder);
  const url = `http://127.0.0.1:${server.address().port}/`;
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  if (save)
    await page.addInitScript((raw) => {
      if (!localStorage.moko2) localStorage.moko2 = raw;
    }, JSON.stringify(save));
  const ready = () => page.waitForSelector('body[data-ready]', { state: 'attached', timeout: 45000 });
  await page.goto(url);
  await ready();
  const act = (name) => page.locator(`[data-a="${name}"]`).first().click();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.moko2));
  const pin = async (digits) => {
    for (const digit of digits) await act(`key:${digit}`);
  };
  /* Swap the save under a running game, without it writing its own over the top on the way out. */
  const reopenWith = async (change) => {
    await page.evaluate(
      (raw) => {
        localStorage.moko2 = raw;
        Storage.prototype.setItem = () => {};
      },
      JSON.stringify({ ...(await saved()), ...change }),
    );
    await page.reload();
    await ready();
  };
  const shot = (name) => shots && page.screenshot({ path: join(shots, `${name}.png`) });
  return { server, url, context, page, errors, ready, act, saved, pin, shot, reopenWith };
};
/* A game on its own copy of the site, so a new version can be released while it is open. */
const liveGame = async () => {
  const folder = await mkdtemp(join(work, 'live-'));
  const release = (from) => cpSync(from, folder, { recursive: true });
  release(site);
  const g = await open(folder, played());
  await g.page.evaluate(() => navigator.serviceWorker.ready);
  await g.page.waitForFunction(() => navigator.serviceWorker.controller);
  const version = () => g.page.evaluate(async () => (await import('/src/version.js')).VERSION);
  const runs = async (wanted) => {
    for (let i = 0; i < 60 && (await version().catch(() => '')) !== wanted; i++)
      await g.page.waitForTimeout(250);
    assert.equal(await version(), wanted);
    await g.ready();
  };
  const show = (hidden) =>
    g.page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  return { ...g, folder, release, version, runs, putAway: () => show(true), bringBack: () => show(false) };
};
/* What the 3D playroom says about itself: the toy in use, where the pet is, and where each toy is on screen. */
const playroomOf = async (page) => {
  await page.waitForFunction(() => document.body.dataset.s?.startsWith('room '));
  const [, toy, pet, spots] = (await page.evaluate(() => document.body.dataset.s)).split(' ');
  return { toy, pet, spots: JSON.parse(spots) };
};
const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const played = (extra) => ({ ...oldSave, seen: Date.now(), day: today, last: today - 1, ...extra });
/* A game with so many minutes of her turn left. */
const withTime = (minutes, extra, math = true) =>
  played({
    v: 3,
    levels: { 'basic-math': oldSave.lv },
    paid: [],
    tasks: [],
    ...extra,
    turn: { given: 30, left: minutes * 6e4, math },
  });
const turnOver = (g) => g.page.waitForFunction(() => JSON.parse(localStorage.moko2).turn.left === 0);
const ownPath = { at: 'puzzle-1c-add', from: 'puzzle-1c-add', asked: true, check: null };

const scenarios = {
  async 'first start: a parent picks the pet, and friends still come'() {
    const g = await open(site);
    await g.shot('first-start');
    await g.act('here');
    await g.shot('pick-pet');
    await g.act('adopt:kumo');
    let S = await g.saved();
    assert.deepEqual([S.pets, S.cur, S.picked], [['kumo'], 'kumo', true]);
    assert.notEqual(S.friend, 'kumo');
    assert.match(await g.page.textContent('#sheet'), /Grown-ups: choose 4 numbers/);
    await g.shot('first-pin');
    await g.pin('12341234');
    assert.ok(
      await g.page.locator('[data-a="questions"]').isVisible(),
      'her level is the first thing to choose',
    );
    await g.act('tab:front');
    await g.act('tab:settings');
    await g.act('petchoice');
    await g.shot('pet-choice');
    await g.act('adopt:mint');
    await g.act('movein:mint');
    S = await g.saved();
    assert.deepEqual([[...S.pets].sort(), S.cur, S.pts], [['kumo', 'mint'], 'mint', 10]);
    await g.page.reload();
    await g.ready();
    S = await g.saved();
    assert.deepEqual([[...S.pets].sort(), S.cur], [['kumo', 'mint'], 'mint']);
    return g;
  },

  async 'everything at home can be tapped on small and large phones'() {
    const g = await open(site, played({ stampedDay: today, stock: { ...oldSave.stock, power: 3 } }));
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [390, 844],
      [430, 932],
    ]) {
      await g.page.setViewportSize({ width, height });
      await g.page.waitForTimeout(900);
      const hidden = await g.page.evaluate(() =>
        [...document.querySelectorAll('[data-spot] .tag')]
          .filter((tag) => {
            const box = tag.getBoundingClientRect();
            const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
            return box.left < 0 || box.right > innerWidth || !tag.closest('button').contains(top);
          })
          .map((tag) => tag.textContent),
      );
      assert.deepEqual(hidden, [], `${width} by ${height}`);
      assert.equal(await g.page.locator('[data-spot] .tag').count(), 7);
      assert.ok(
        await g.page.evaluate(() => {
          const box = document.querySelector('[data-spot="clock"]').getBoundingClientRect();
          const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return box.left >= 0 && box.width >= 44 && !!top.closest('[data-a="clock"]');
        }),
        `the clock on ${width} by ${height}`,
      );
      await g.shot(`home-${width}`);
    }
    await g.page.setViewportSize({ width: 390, height: 844 });
    return g;
  },

  async 'the clock on the wall opens, and shows the real time'() {
    const g = await open(site, played({ stampedDay: today }));
    await g.page.clock.setFixedTime(new Date(new Date().setHours(10, 45, 0, 0)));
    await g.act('clock');
    assert.equal(await g.page.locator('#told h1').textContent(), '45 minutes past 10');
    assert.equal(await g.page.locator('#told p').first().textContent(), 'in the morning');
    await g.shot('clock');
    await g.page.clock.setFixedTime(new Date(new Date().setHours(10, 46, 0, 0)));
    await g.page.waitForFunction(
      () => document.querySelector('#told h1').textContent.startsWith('46'),
      null,
      { timeout: 10000 },
    );
    await g.page.locator('#sheet [data-a="close"]').click();
    return g;
  },

  async 'the day 3 present and day 7 friend work without Moko'() {
    const save = (trail) =>
      played({
        pets: ['kumo'],
        cur: 'kumo',
        friend: 'moko',
        own: [],
        wear: {},
        room: 'plain',
        trail,
        path: { ...ownPath, today: { rooms: 1, puzzles: 5, first: 5 } },
      });
    const g = await open(site, save(2));
    const collect = async () => {
      await g.act('pin');
      await g.pin('4821');
      await g.act('kid');
      await g.act('collect');
    };
    await collect();
    let S = await g.saved();
    assert.deepEqual([S.trail, S.own], [3, ['star1']]);
    await g.reopenWith(save(6));
    await collect();
    S = await g.saved();
    assert.deepEqual([S.trail, S.pets, S.cur], [0, ['kumo', 'moko'], 'moko']);
    return g;
  },

  async 'turn: the pet yawns and falls asleep, and a parent hands over a new turn in two taps'() {
    const g = await open(site, withTime(0.2));
    await g.shot('turn-near');
    await g.act('glass');
    await g.shot('turn-glass');
    await g.page.locator('#sheet [data-a="close"]').click();
    await g.page.waitForSelector('.inbed', { timeout: 20000 });
    await g.page.waitForTimeout(2500);
    await g.shot('turn-asleep');
    assert.match((await g.page.locator('#tabs button').allInnerTexts()).join(' '), /^Explore\s*1? Home$/);
    assert.equal(await g.page.locator('[data-a="friends"]').count(), 0);
    await g.page.evaluate(() => {
      const real = Date.now;
      Date.now = () => real() + 864e5;
    });
    await g.page.waitForTimeout(2500);
    assert.ok(await g.page.locator('.inbed').isVisible(), 'a new day wakes nobody');
    await g.page.reload();
    await g.ready();
    assert.ok(await g.page.locator('.inbed').isVisible(), 'nor does opening it again');

    const parent = async () => {
      await g.act('pin');
      await g.pin('4821');
    };
    await parent();
    await g.shot('turn-parent');
    await g.act('freemath:0');
    await g.act('turn:10');
    assert.equal(await g.page.locator('.inbed').count(), 0);
    const { turn } = await g.saved();
    assert.deepEqual([turn.given, turn.math], [10, false]);
    assert.ok(turn.left > 9.9 * 6e4 && turn.left <= 10 * 6e4);
    await g.page.waitForTimeout(1500);
    await g.shot('turn-home');
    await g.act('clock');
    await g.shot('turn-clock');
    await g.page.locator('#sheet [data-a="close"]').click();

    await parent();
    await g.act('tab:front');
    await g.act('endturn');
    assert.ok(await g.page.locator('.inbed').isVisible());
    assert.equal(await g.page.locator('#tabs').isVisible(), false, 'math has stopped too');
    await parent();
    await g.act('turn:0');
    await g.page.waitForTimeout(1500);
    assert.equal(await g.page.locator('.inbed').count(), 0);
    assert.equal(await g.page.locator('[data-a="glass"]').count(), 0);
    return g;
  },

  async 'parent side: daily things on the first page, everything else still there behind Settings'() {
    const path = { ...ownPath, rooms: { 'puzzle-1c-add': [0, 3] } };
    const g = await open(site, withTime(12, { path, money: 'gold', trail: 2, last: today - 1, lost: 3 }));
    const enter = async () => {
      await g.act('pin');
      await g.pin('4821');
    };
    const tap = (name) => g.page.locator(`[data-a="${name}"]`).last().tap(); // a sheet lies over the page
    const wide = () => g.page.evaluate(() => document.querySelector('#view').scrollWidth - innerWidth);
    await enter();
    for (const [width, height] of [
      [320, 568],
      [390, 844],
    ]) {
      await g.page.setViewportSize({ width, height });
      for (const n of [10, 20, 30, 0])
        assert.ok(
          await g.page.evaluate((name) => {
            const box = document.querySelector(`[data-a="${name}"]`).getBoundingClientRect();
            const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
            return box.height >= 44 && !!top?.closest(`[data-a="${name}"]`);
          }, `turn:${n}`),
          `${n} minutes can be tapped without scrolling on ${width} by ${height}`,
        );
      for (const [name, up] of [
        ['front', ''],
        ['habits', 'front'],
        ['math', 'front'],
        ['settings', 'front'],
        ['prices', 'settings'],
      ]) {
        if (name === 'prices') await tap('tab:settings');
        if (up) await tap(`tab:${name}`);
        assert.ok((await wide()) <= 0, `${name} on ${width}`);
        await g.shot(`parent-${name}-${width}`);
        if (up) await tap(`tab:${up}`);
      }
      await tap('tab:front');
    }

    // A present, taken back, and a habit of their own.
    await tap('give:2');
    assert.equal((await g.saved()).paid.length, 1);
    await tap('undo');
    assert.equal((await g.saved()).paid.length, 0);
    await tap('tab:habits');
    await tap('habit:0');
    await g.page.fill('#hname', 'Fed the cat');
    await tap('hsave');
    assert.equal((await g.saved()).habits.at(-1).name, 'Fed the cat');
    await tap('tab:front');

    await tap('tab:math');
    await tap('levels');
    await tap('move:1');
    assert.notEqual((await g.saved()).path.at, path.at);
    await tap('move:-1');
    await tap('close');
    await tap('trails');
    await tap('regain');
    await tap('addday');
    let S = await g.saved();
    assert.deepEqual([S.trail, S.lost, S.path.at], [6, 0, path.at]);
    await tap('close');
    await tap('tab:front');

    await tap('tab:settings');
    await tap('selling');
    await tap('mkt:after');
    await tap('ask:on');
    await tap('close');
    assert.match(await g.page.textContent('#view'), /Market\s*After math/);
    await tap('tab:prices');
    const { price } = await g.saved();
    await g.page.click('[data-keep="prices"] summary');
    for (let i = 0; i < 2; i++) await tap('cost:berry:1'); // the list stays open
    await tap('money');
    await tap('cash:yen');
    await tap('close');
    S = await g.saved();
    assert.deepEqual([S.mkt, S.ask, S.money, S.price.berry], ['after', 'on', 'yen', price.berry + 2]);
    await tap('tab:settings');
    await tap('safe');
    await g.shot('parent-backup');
    await tap('backup');
    assert.match(await g.page.inputValue('#code'), /^MOKO/);
    await tap('close');
    await tap('kid');
    assert.equal(await g.page.locator('#tabs').isVisible(), true);
    return g;
  },

  async 'turn: a warning fits its bubble, and a sheet that shows the time goes away with the time'() {
    const g = await open(site, withTime(0.5));
    await g.act('pin');
    const rows = await g.page
      .locator('.keys button')
      .evaluateAll((keys) => new Set(keys.map((key) => key.getBoundingClientRect().top)).size);
    assert.equal(rows, 4, 'the PIN keys stand in rows of three');
    await g.shot('pin-keys');
    await g.page.locator('#sheet [data-a="close"]').click();
    await g.act('use:brush');
    await g.page.waitForFunction(() =>
      /Finish this first/.test(document.getElementById('toast').textContent),
    );
    await g.shot('turn-warning');
    const fits = await g.page.evaluate(() => {
      const bubble = document.getElementById('toast');
      return bubble.scrollHeight <= bubble.clientHeight && parseFloat(getComputedStyle(bubble).fontSize) < 24;
    });
    assert.ok(fits, 'the words stay inside the bubble');

    await g.reopenWith(withTime(0.3));
    await g.act('glass');
    await g.page.waitForSelector('.inbed', { timeout: 40000 });
    assert.equal(await g.page.locator('#sheet').isVisible(), false);
    return g;
  },
  async 'turn: a parent adds minutes, ends it for good, and nobody finds the parent side open'() {
    const g = await open(site, withTime(8, { stampedDay: today, last: today, path: ownPath }));
    const isOnHerSide = () => g.page.locator('[data-a="pin"]').isVisible();
    const show = (hidden) =>
      g.page.evaluate((value) => {
        Object.defineProperty(document, 'hidden', { configurable: true, value });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    const parent = async () => {
      await g.act('pin');
      await g.pin('4821');
    };
    await parent();
    await g.shot('turn-add');
    assert.equal(await g.page.textContent('[data-a="turn:10"]'), '+10 min');
    await g.act('turn:10');
    const { turn } = await g.saved();
    assert.ok(turn.left > 17 * 6e4 && turn.given === 30, `${turn.left / 6e4} of ${turn.given} minutes`);

    await parent();
    await show(true);
    await show(false);
    assert.ok(await isOnHerSide(), 'the phone was locked on the parent side');
    await parent();
    await g.act('tab:settings');
    await g.act('safe');
    await g.act('backup');
    await show(true);
    await show(false);
    assert.ok(await g.page.locator('#code').isVisible(), 'time to paste the code somewhere');
    await g.page.locator('#sheet [data-a="close"]').click();

    await g.act('tab:front');
    await g.act('endturn');
    await g.page.waitForSelector('.giveback');
    await g.page.waitForTimeout(1500);
    await g.shot('turn-ended');
    assert.equal(await g.page.locator('#tabs').isVisible(), false, 'math is closed too');
    await g.page.reload();
    await g.ready();
    assert.equal(await g.page.locator('#tabs').isVisible(), false, 'nor does it come back');

    await parent();
    await g.act('turn:0');
    await g.page.waitForTimeout(1500);
    assert.equal(await g.page.locator('.inbed').count(), 0);
    await show(true);
    await g.page.evaluate(() => {
      const real = Date.now;
      Date.now = () => real() + 61 * 6e4;
    });
    await show(false);
    await g.page.waitForSelector('.inbed');
    assert.ok(await g.page.locator('[data-a="tab:desk"]').isVisible(), 'math is as the parent chose');
    return g;
  },
  async 'turn: math uses no minutes, and goes on earning coins when they are gone'() {
    const g = await open(site, withTime(0.25, { trail: 3, last: today - 1, path: ownPath }));
    await g.act('tab:desk');
    await g.page.waitForTimeout(500);
    const { left } = (await g.saved()).turn;
    await g.page.waitForTimeout(6000);
    assert.equal((await g.saved()).turn.left, left);
    await g.act('tab:home');
    await g.page.waitForSelector('.inbed', { timeout: 30000 });
    await g.act('tab:desk');
    await g.page.waitForTimeout(2500);
    await g.shot('turn-explore');
    const room = async (n) => {
      const { pts } = await g.saved();
      await g.act(`room:puzzle-1c-add:${n}`);
      await g.page.click('#serve');
      for (let i = 0; i < 5; i++) await finishPuzzle(g);
      await g.page.locator('[data-a="chest"]').click({ timeout: 15000 });
      assert.ok((await g.saved()).pts > pts, `room ${n} pays`);
    };
    await g.act('cave:puzzle-1c-add');
    await room(1);
    await g.shot('turn-chest');
    assert.ok((await g.page.locator('[data-a^="onward:puzzle"]').count()) > 0, 'she can go on');
    await g.act('onward:home');
    await g.page.waitForSelector('.inbed');
    assert.equal((await g.saved()).trail, 4);
    await g.act('tab:desk');
    await g.act('cave:puzzle-1c-add');
    await room(2);
    return g;
  },

  async 'turn: with math stopping too, a room ends in peace and nothing new can start'() {
    const g = await open(site, withTime(0.25, { trail: 2, last: today - 1, path: ownPath }, false));
    await g.act('tab:desk');
    await g.act('cave:puzzle-1c-add');
    await g.act('room:puzzle-1c-add:1');
    await turnOver(g);
    await g.page.click('#serve');
    for (let i = 0; i < 5; i++) await finishPuzzle(g);
    await g.page.locator('[data-a="chest"]').click({ timeout: 15000 });
    const S = await g.saved();
    assert.equal(S.path.today.rooms, 1);
    assert.ok(S.pts > oldSave.pts, 'she is paid in full');
    assert.equal(await g.page.locator('[data-a^="onward:puzzle"]').count(), 0);
    await g.act('onward:home');
    await g.page.waitForSelector('.inbed');
    assert.equal((await g.saved()).trail, 3);
    assert.equal(await g.page.locator('[data-a="trailroom"]').count(), 0);
    return g;
  },

  async 'turn: with math stopping too, one room for the trail stays open'() {
    const g = await open(site, withTime(0, { trail: 2, last: today - 1, path: ownPath }, false));
    await g.shot('turn-trail');
    await g.act('trailroom');
    await g.page.click('#serve');
    await finishPuzzle(g);
    await g.page.waitForFunction(() => JSON.parse(localStorage.moko2).path.now);
    await g.page.click('#back');
    await g.page.waitForSelector('.inbed');
    assert.equal((await g.saved()).path.now.i, 1, 'half a room is kept');
    await g.act('trailroom');
    for (let i = 0; i < 4; i++) await finishPuzzle(g);
    await g.page.locator('[data-a="chest"]').click({ timeout: 15000 });
    await g.act('onward:home');
    await g.page.waitForSelector('.inbed');
    assert.equal((await g.saved()).trail, 3);
    assert.equal(await g.page.locator('[data-a="trailroom"]').count(), 0);
    return g;
  },

  async 'turn: its end lets a market round finish, and stops a care game that goes on and on'() {
    const g = await open(
      site,
      withTime(0.25, { mkt: 'day', batch: { r: 'cookies', n: 5, cooked: true }, stall: null }),
    );
    await g.act('tab:market');
    await g.act('stand');
    if (await g.page.locator('[data-a="stall"]').count()) await g.act('stall');
    await turnOver(g);
    await g.page.waitForTimeout(2500);
    assert.match(await g.page.evaluate(() => document.body.dataset.s), /^market/);
    await g.page.click('#back');
    await g.page.waitForSelector('.inbed');
    assert.equal((await g.saved()).batch.n, 5, 'what she cooked is there next time');

    await g.reopenWith(withTime(1));
    // Two minutes of play in a few seconds: each beat may count at most five seconds.
    await g.page.evaluate(() => {
      const real = performance.now.bind(performance);
      const from = real();
      performance.now = () => from + (real() - from) * 5;
    });
    await g.act('use:brush');
    await g.page.waitForSelector('.inbed', { timeout: 60000 });
    return g;
  },

  async 'turn: counts only real play: not a phone left open, put away, or on the parent side'() {
    const g = await open(site, withTime(20));
    const left = () => g.saved().then((S) => S.turn.left / 6e4);
    const speedUp = (by) =>
      g.page.evaluate((times) => {
        const real = performance.now.bind(performance);
        const from = real();
        performance.now = () => from + (real() - from) * times;
      }, by);
    const show = (hidden) =>
      g.page.evaluate((value) => {
        Object.defineProperty(document, 'hidden', { configurable: true, value });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    await show(true);
    const before = await left();
    await g.page.waitForTimeout(4000);
    await show(false);
    assert.ok(before - (await left()) < 0.05, 'put away');
    await g.act('pin');
    await g.pin('4821');
    const parent = await left();
    await g.page.waitForTimeout(3000);
    assert.equal(await left(), parent, 'parent side');
    await g.act('kid');
    await speedUp(60);
    await g.page.waitForTimeout(12000); // twelve minutes of nobody touching it
    await show(true);
    assert.ok(parent - (await left()) < 2.2, `left open: ${parent - (await left())}`);
    return g;
  },

  async 'turn: the update from the daily limit gives one turn, and a later one wakes nobody'() {
    const g = await liveGame();
    const become = async (change) => {
      await g.page.evaluate((extra) => {
        localStorage.moko2 = JSON.stringify({ ...JSON.parse(localStorage.moko2), ...extra });
        Storage.prototype.setItem = () => {};
      }, change);
      await g.page.reload();
      await g.ready();
    };
    await become({ v: 2, turn: undefined, bedtime: { daily: 30, left: 0, from: Date.now(), ended: true } });
    assert.equal(await g.page.locator('.inbed').count(), 0);
    await become({ turn: { given: 30, left: 0, math: true } });
    assert.ok(await g.page.locator('.inbed').isVisible());
    g.release(next);
    await g.putAway();
    await g.bringBack();
    await g.runs('test-2');
    assert.ok(await g.page.locator('.inbed').isVisible());
    assert.equal((await g.saved()).turn.left, 0);
    return g;
  },

  async 'a backup code brings everything to a new phone'() {
    const save = played(); // From today, or the new day would reset today's habits.
    const g = await open(site);
    await g.act('here');
    await g.act('restore');
    await g.page.fill('#code', toCode(save).slice(0, -20));
    await g.act('readcode');
    await g.page.fill('#code', toCode(save));
    await g.act('readcode');
    await g.shot('restore');
    await Promise.all([g.page.waitForEvent('load'), g.act('putback')]);
    await g.ready();
    const S = await g.saved();
    for (const key of [
      'pts',
      'pets',
      'cur',
      'own',
      'wear',
      'room',
      'pin',
      'ownMoney',
      'habits',
      'batch',
      'sells',
    ])
      assert.deepEqual(S[key], save[key], key);
    await g.page.waitForTimeout(500);
    await g.shot('restored-home');
    return g;
  },

  async 'forgot PIN: guessing gets a wait, two right answers set a new PIN, nothing else changes'() {
    const g = await open(site, played());
    const type = async (number) => {
      for (const digit of String(number)) await g.act(`digit:${digit}`);
      await g.act('answer');
    };
    const question = () => g.page.locator('#sheet p').first().textContent();
    const solve = (q) => {
      const n = q.match(/\d+/g).map(Number);
      if (q.includes('coat')) return (n[0] * (100 - n[1])) / 100;
      if (q.includes('flight')) return n[0] * 60 + n[1];
      if (q.includes('Dinner')) return n[0] / n[1];
      return n[0] * n[1] + n[2];
    };
    const before = await g.saved();
    await g.act('pin');
    await g.act('forgot');
    await g.shot('forgot-pin');
    for (let i = 0; i < 3; i++) await type(1);
    assert.match(await g.page.textContent('#sheet'), /Too many tries/);
    await g.page.reload();
    await g.ready();
    await g.act('pin');
    await g.act('forgot');
    assert.match(await g.page.textContent('#sheet'), /Too many tries/, 'reopening does not skip the wait');
    await g.reopenWith({ rest: 0 });
    await g.act('pin');
    await g.act('forgot');
    await type(solve(await question()));
    await type(solve(await question()));
    assert.equal((await g.saved()).pin, '4821', 'the old PIN stays until a new one is chosen');
    await g.pin('90909090');
    assert.equal(await g.page.locator('body.grown').count(), 1);
    const after = await g.saved();
    assert.equal(after.pin, '9090');
    for (const key of ['pts', 'own', 'pets', 'trail', 'price', 'habits', 'tasks', 'ownMoney', 'sells'])
      assert.deepEqual(after[key], before[key], key);
    return g;
  },

  async 'offline, then an update that keeps her progress, then a broken update that is ignored'() {
    const folder = join(work, 'live');
    cpSync(site, folder, { recursive: true });
    const g = await open(folder, played());
    const version = () => g.page.evaluate(async () => (await import('/src/version.js')).VERSION);
    const keys = () => g.page.evaluate(() => caches.keys());
    await g.page.evaluate(() => navigator.serviceWorker.ready);
    await g.context.setOffline(true);
    await g.page.reload();
    await g.ready();
    assert.equal((await g.saved()).pts, 137);
    await g.context.setOffline(false);

    cpSync(next, folder, { recursive: true });
    await g.page.reload();
    for (let i = 0; i < 60 && (await version().catch(() => '')) !== 'test-2'; i++)
      await g.page.waitForTimeout(250);
    assert.equal(await version(), 'test-2');
    await g.ready();
    const S = await g.saved();
    for (const key of ['pts', 'own', 'pets', 'pin', 'ownMoney']) assert.deepEqual(S[key], oldSave[key], key);

    const worker = readFileSync(join(folder, 'sw.js'), 'utf8');
    writeFileSync(join(folder, 'sw.js'), worker.replace('"version":"test-2"', '"version":"test-3"'));
    writeFileSync(join(folder, 'src/money.js'), 'half a file');
    await g.page.reload();
    await g.ready();
    await g.page.waitForTimeout(1500);
    assert.equal(await version(), 'test-2');
    assert.equal((await g.saved()).pts, 137);
    assert.ok((await keys()).includes('moko-test-2'));
    g.errors.length = 0; // The refused download is reported in the console, as it should be.
    return g;
  },

  async 'updates: an app that is only brought back gets the new version right then'() {
    const g = await liveGame();
    await g.page.mouse.click(195, 500); // She was playing before the phone was put away.
    g.release(next);
    await g.putAway();
    await g.bringBack();
    await g.runs('test-2');
    assert.equal((await g.saved()).pts, 137);
    return g;
  },

  async 'updates: never during a game, then a hint, and the button updates with nothing lost'() {
    const g = await liveGame();
    await g.act('use:tub');
    await g.page.mouse.click(195, 420);
    g.release(next);
    await g.putAway();
    await g.bringBack();
    await g.page.mouse.click(195, 420);
    await g.page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration()).waiting);
    await g.page.waitForTimeout(500);
    assert.equal(await g.version(), 'test-1');
    assert.match(await g.page.evaluate(() => document.body.dataset.s), /^bath/);
    await g.page.click('#back');
    await g.page.waitForSelector('.bar .dot');
    await g.shot('update-hint');
    await g.act('pin');
    await g.pin('4821');
    await g.act('tab:front');
    await g.shot('update-banner');
    const before = await g.saved();
    await g.act('update');
    await g.runs('test-2');
    assert.match(await g.page.textContent('#toast'), /Updated to version test-2/);
    await g.shot('update-done');
    const after = await g.saved();
    for (const key of Object.keys(before).filter((k) => !['seen', 'need', 'turn'].includes(k)))
      assert.deepEqual(after[key], before[key], key);
    const used = before.turn.left - after.turn.left;
    assert.ok(used >= 0 && used < 6e4, 'her turn goes on where it was');
    assert.equal(await g.page.locator('.bar .dot').count(), 0);
    return g;
  },

  async 'updates: the button says when it is up to date, offline or the download failed'() {
    const g = await liveGame();
    await g.act('pin');
    await g.pin('4821');
    await g.act('tab:front');
    await g.act('tab:settings');
    const press = async (answer) => {
      await g.act('update');
      await g.page.waitForSelector(`#view :text("${answer}")`, { timeout: 20000 });
      assert.equal(await g.version(), 'test-1');
    };
    await press('This is the newest version');
    await g.shot('update-latest');
    // Playwright's offline switch doesn't reach the check for a new sw.js, so take the site itself away.
    const { port } = g.server.address();
    g.server.close();
    g.server.closeAllConnections();
    await press('Is this phone online?');
    await new Promise((done) => g.server.listen(port, '127.0.0.1', done));
    g.release(next);
    writeFileSync(join(g.folder, 'src/money.js'), 'half a file');
    await press("The download didn't finish");
    g.release(next);
    await g.act('update');
    await g.runs('test-2');
    assert.equal((await g.saved()).pts, 137);
    g.errors.length = 0; // The refused download is reported in the console, as it should be.
    return g;
  },

  async 'the daily quest: one tap from the map, a little extra, and none left after it'() {
    const path = { ...ownPath, rooms: { 'puzzle-1c-add': [0, 3, 3] } };
    const g = await open(site, played({ path, money: 'gold', stampedDay: today, last: today, paid: [] }));
    const { pts } = await g.saved();
    await g.act('tab:desk');
    await g.page.waitForTimeout(400);
    await g.shot('quest-map');
    assert.equal(await g.page.locator('.stop .present').count(), 1);
    await g.act('cave:puzzle-1c-add');
    assert.equal(await g.page.locator('.door.next .present').count(), 1);
    await g.shot('quest-cave');
    await g.act('map');
    await g.act('quest');
    for (let i = 0; i < 5; i++) await finishPuzzle(g);
    await g.act('chest');
    await g.shot('quest-treasure');
    assert.match(await g.page.textContent('#sheet'), /\+15.*Daily quest: 5 extra!/s);
    const S = await g.saved();
    assert.deepEqual([S.pts, S.path.quest.done, S.tickets], [pts + 15, true, 4], 'two tickets on top of two');
    await g.act('onward:home');
    await g.act('tab:desk');
    assert.equal(await g.page.locator('.quest, .present').count(), 0, 'nothing more until tomorrow');
    assert.equal(await g.page.locator('.stop.here').count(), 1);
    return g;
  },

  async 'the daily quest: a parent picks a skill, tries it, and reads what became of extra lessons'() {
    const old = JSON.parse(readFileSync(join(root, 'tests/saves/v3-turn.json'), 'utf8'));
    const path = { ...ownPath, rooms: { 'puzzle-1c-add': [0, 3, 3] } };
    const g = await open(
      site,
      played({ ...old, path, day: today, last: today, stampedDay: today, paid: [] }),
    );
    await g.act('pin');
    await g.pin(old.pin);
    await g.act('tab:math');
    const text = () => g.page.textContent('#ui');
    assert.match(await text(), /Your extra lessons.*Comes up as a daily quest.*once her map gets there/s);
    await g.page.locator('[data-a="readlessons"]').scrollIntoViewIfNeeded();
    await g.shot('quest-old-lessons');
    await g.act('readlessons');
    let S = await g.saved();
    assert.deepEqual([S.tasks, S.path.picks.length, S.pts], [[], 3, old.pts]);
    await g.act('about:puzzle-1c-add:1');
    await g.shot('quest-skill');
    await g.act('try:puzzle-1c-add:1');
    await finishPuzzle(g);
    await g.page.waitForSelector('#ui:not(.off)');
    const after = await g.saved();
    for (const key of ['pts', 'path', 'trail', 'met']) assert.deepEqual(after[key], S[key], key);
    await g.act('about:puzzle-1c-add:1');
    await g.act('pick:puzzle-1c-add:1');
    S = await g.saved();
    assert.deepEqual([S.path.quest.room, S.path.quest.why], [21, 'pick']);
    await g.page.locator('.skills').first().scrollIntoViewIfNeeded();
    await g.page.waitForTimeout(2800);
    await g.shot('quest-parent');
    await g.act('about:puzzle-1c-add:1');
    await g.act('unpick:puzzle-1c-add:1');
    assert.equal((await g.saved()).path.picks.length, 3);
    await g.act('kid');
    await g.act('tab:desk');
    assert.equal(await g.page.locator('.quest').count(), 1);
    return g;
  },

  async 'the math map: a parent sets her start, she plays rooms without a limit, and caves open'() {
    const g = await open(site, played({ trail: 1 }));
    const before = await g.saved();
    const visible = (selector) => g.page.locator(selector).first().waitFor();
    await g.act('tab:desk');
    await g.shot('map-first');
    await g.act('pin');
    await g.pin('4821');
    await g.shot('journey-parent');
    await g.act('questions');
    await g.shot('question-1');
    await g.act('level:1C');
    await g.act('answered');
    await g.act('skill:compare');
    await g.shot('question-2');
    await g.act('answered');
    await g.act('skill:take');
    await g.act('answered');
    await g.shot('plan');
    await g.act('begin');
    let S = await g.saved();
    assert.deepEqual([S.path.at, S.pts], ['puzzle-1c-add', before.pts]);
    assert.ok(S.path.easy.includes('puzzle-1c-compare'));
    await g.act('kid');
    await g.page.evaluate(() => document.querySelector('[data-a="collect"]')?.click());
    const coins = (await g.saved()).pts;
    await g.act('tab:desk');
    await g.shot('map');
    await g.act('cave:puzzle-1c-patterns');
    assert.match(await g.page.textContent('#toast'), /First, finish/);
    await g.act('cave:puzzle-1c-add');
    await g.shot('cave');
    assert.equal(await g.page.locator('[data-a="room:puzzle-1c-add:2"]:disabled').count(), 1);
    await g.act('room:puzzle-1c-add:1');
    await finishPuzzle(g);
    await g.page.waitForFunction(() => document.body.dataset.s.endsWith('order1'));
    await g.shot('room');
    // Leaving halfway, even closing the app, keeps the torches that are lit.
    await g.page.reload();
    await g.ready();
    await g.act('tab:desk');
    await g.act('cave:puzzle-1c-add');
    await g.act('room:puzzle-1c-add:1');
    for (let i = 1; i < 5; i++) await finishPuzzle(g);
    await visible('[data-a="chest"]');
    await g.shot('chest');
    S = await g.saved();
    assert.equal(
      S.pts,
      coins + 15,
      'the coins, 5 of them for the quest, are hers before she opens the chest',
    );
    assert.deepEqual([S.path.rooms['puzzle-1c-add'], S.path.now], [[0, 3], null]);
    await g.act('chest');
    await g.page.waitForTimeout(400);
    await g.shot('treasure');
    await g.act('onward:puzzle-1c-add:1');
    // The first room of the day moved the trail; a present may be in the way of playing again.
    if (await g.page.locator('#sheet [data-a="close"], #sheet [data-a="show"]').count()) {
      await g.page.locator('#sheet .go').first().click();
      await g.act('tab:desk');
      await g.act('cave:puzzle-1c-add');
      await g.act('room:puzzle-1c-add:1');
    }
    assert.notEqual((await g.saved()).trail, before.trail);
    return g;
  },

  async 'the map stays clear: one row that slides away, and nothing for grown-ups but the gear'() {
    for (const [width, money] of [
      [320, 'yen'],
      [390, 'gold'],
    ]) {
      const g = await open(site, played({ trail: 2, money, pts: 1234 }));
      await g.page.setViewportSize({ width, height: 700 });
      await g.act('tab:desk');
      await g.shot(`map-clear-${width}`);
      const boxes = await g.page.locator('#head .bar > *').evaluateAll((all) =>
        all.map((el) => {
          const { left, right, height } = el.getBoundingClientRect();
          return { left, right, height };
        }),
      );
      assert.equal(boxes.length, 3);
      boxes.forEach(({ left, right, height }, i) => {
        assert.ok(left >= (boxes[i - 1]?.right ?? 0) && right <= width - 12 && height < 60, `${width}: ${i}`);
      });
      assert.equal(await g.page.locator('#head .tucked, #head.tucked').count(), 0);
      const scroll = (by) => g.page.evaluate((y) => document.querySelector('#view').scrollBy(0, y), by);
      await scroll(300);
      await g.page.waitForSelector('#head.tucked');
      await g.page.waitForTimeout(400);
      await g.shot(`map-tucked-${width}`);
      await scroll(-60);
      await g.page.waitForSelector('#head:not(.tucked)');
      await g.page.waitForTimeout(400);
      await g.act('trail');
      assert.match(await g.page.textContent('#sheet h1'), /Day 2 of 7/);
      await g.shot(`trail-${width}`);
      await g.act('close');
      assert.equal(await g.page.locator('.quest').count(), 1);
      await g.act('tab:shop');
      assert.equal(await g.page.locator('#head.tucked').count(), 0);
      if (width === 390) return g;
      assert.deepEqual(g.errors, []);
      await g.context.close();
      g.server.close();
    }
  },

  async 'a child who is just starting: the first land, and every question is said out loud'() {
    const g = await open(site, played({ stampedDay: today, last: today }));
    // No voice in a test browser, so listen to what the game wants to say.
    await g.page.evaluate(() => {
      window.said = [];
      window.SpeechSynthesisUtterance = function (text) {
        this.text = text;
      };
      Object.defineProperty(window, 'speechSynthesis', {
        value: {
          getVoices: () => [{ localService: true, lang: 'en-US' }],
          speak: (words) => window.said.push(words.text),
          cancel() {},
        },
      });
    });
    await g.act('pin');
    await g.pin('4821');
    await g.act('questions');
    await g.shot('question-1-early');
    await g.act('level:1A');
    await g.act('answered');
    await g.shot('question-2-early');
    await g.act('answered');
    await g.act('answered');
    await g.shot('plan-early');
    await g.act('begin');
    await g.act('kid');
    await g.page.evaluate(() => document.querySelector('[data-a="collect"]')?.click());
    const { pts } = await g.saved();
    await g.act('tab:desk');
    await g.shot('map-meadow');
    await g.act('cave:puzzle-1a-count');
    await g.act('room:puzzle-1a-count:1');
    await g.page.waitForSelector('#math.demo');
    await g.shot('demo-early');
    for (let i = 0; i < 5; i++) await finishPuzzle(g);
    await g.act('chest');
    const S = await g.saved();
    assert.deepEqual(
      [S.path.at, S.path.rooms['puzzle-1a-count'], S.pts - pts],
      ['puzzle-1a-count', [0, 3], 15], // 5 of them for the daily quest
    );
    const said = await g.page.evaluate(() => window.said);
    assert.ok(said.filter((text) => text.startsWith('How many berries?')).length >= 5, said.join());
    return g;
  },

  async 'rooms pay a little the second time, and finished caves and gates move her along'() {
    const [ADD, COMPARE, PATTERNS, GATE] = ['add', 'compare', 'patterns', 'mix'].map((x) => `puzzle-1c-${x}`);
    // Each room is one puzzle from its end, and today's quest is done.
    const quest = { day: today, stop: ADD, room: 1, skill: `${ADD}/1`, why: 'new', done: true };
    const almost = (at, stop, room, extra) => ({
      path: {
        at,
        quest,
        asked: true,
        easy: [COMPARE],
        check: null,
        now: { stop, room, i: 4, stars: 4 },
        ...extra,
      },
    });
    const g = await open(site, played({ stampedDay: today, last: today, ...almost(ADD, ADD, 1) }));
    const finish = async (stop, room, name) => {
      await g.act('tab:desk');
      if (name) await g.shot(`map-${name}`);
      await g.act(`cave:${stop}`);
      if (name) await g.shot(`cave-${name}`);
      await g.act(`room:${stop}:${room}`);
      if (name) await g.page.waitForTimeout(700);
      if (name) await g.shot(`room-${name}`);
      const { pts } = await g.saved();
      await finishPuzzle(g);
      await g.act('chest');
      const S = await g.saved();
      return [S.path.at, S.pts - pts, S];
    };
    let [at, pay, S] = await finish(ADD, 1);
    assert.deepEqual([at, pay], [ADD, 10]);
    await g.reopenWith(almost(ADD, ADD, 1, { rooms: S.path.rooms }));
    [at, pay] = await finish(ADD, 1);
    assert.deepEqual([at, pay], [ADD, 2]);
    await g.reopenWith(almost(ADD, ADD, 3, { rooms: { [ADD]: [0, 3, 3] }, check: [3, 3] }));
    [at, pay, S] = await finish(ADD, 3);
    assert.deepEqual([at, pay], [COMPARE, 10], 'three perfect rooms take her ahead');
    await g.shot('treasure-ahead');
    await g.reopenWith(almost(COMPARE, COMPARE, 0));
    [at] = await finish(COMPARE, 0, 'quick');
    assert.equal(at, PATTERNS, 'an easy cave takes one room');
    await g.reopenWith(almost(GATE, GATE, 0));
    [at] = await finish(GATE, 0, 'gate');
    assert.equal(at, 'puzzle-1d-measure');
    await g.act('onward');
    await g.reopenWith(almost('puzzle-2b-take', 'puzzle-2b-take', 1));
    [, , S] = await finish('puzzle-2b-take', 1, 'castle');
    for (const key of ['own', 'pets', 'pin']) assert.deepEqual(S[key], oldSave[key], key);
    await g.act('onward:home');
    await g.act('pin');
    await g.pin('4821');
    await g.act('tab:math');
    await g.shot('journey-later');
    await g.act('levels');
    await g.act('move:-1');
    assert.equal((await g.saved()).path.at, 'puzzle-2a-mix');
    return g;
  },

  async 'mastery: a room with a slip brings practice, an old puzzle comes back, and a parent sees it'() {
    const done = { 'puzzle-1c-add': [0, 3] };
    const path = { at: 'puzzle-1c-add', from: 'puzzle-1c-add', asked: true, check: null, rooms: done };
    const g = await open(site, played({ path, stampedDay: today, last: today }));
    const roomOf = async (n) => {
      await g.act('tab:desk');
      if (await g.page.locator('[data-a="cave:puzzle-1c-add"]').count()) await g.act('cave:puzzle-1c-add');
      if (n) await g.act(`room:puzzle-1c-add:${n}`);
    };
    await roomOf(2);
    // The first puzzle is from the room she did before, the others from this one.
    const kinds = [];
    for (let i = 0; i < 5; i++) {
      await g.page.waitForFunction(
        () => document.querySelector('#serve') && !document.querySelector('#hint')?.disabled,
      );
      if (await g.page.locator('#math.demo').count()) await g.page.click('#serve');
      const q = await puzzleOnScreen(g);
      kinds.push(q.kind);
      if (i === 1) {
        await enter(g, { ...q, answer: q.cards.map(() => true) });
        await g.page.click('#serve');
        await puzzleOnScreen(g);
        for (const [card, yes] of q.answer.entries()) if (!yes) await g.page.click(`[data-card="${card}"]`);
      } else await enter(g, q);
      await g.page.click('#serve');
      await g.page.waitForFunction((n) => document.body.dataset.s.endsWith(`order${n}`), i + 1);
    }
    assert.deepEqual(kinds, ['corners', 'basket', 'basket', 'basket', 'basket']);
    await g.page.waitForSelector('[data-a="chest"]');
    const { path: now } = await g.saved();
    assert.deepEqual([now.rooms['puzzle-1c-add'], now.owed], [[0, 3, 2], { 'puzzle-1c-add': [2] }]);
    assert.equal(now.review['puzzle-1c-add/1'].step, 1);
    await g.act('chest');
    assert.equal(await g.page.locator('[data-a="onward:puzzle-1c-add:22"]').count(), 1, 'practice is next');
    await g.act('onward:home');
    await roomOf(0);
    await g.shot('mastery-cave');
    assert.equal(await g.page.locator('[data-a="room:puzzle-1c-add:3"]:disabled').count(), 1);
    await g.act('room:puzzle-1c-add:22');
    for (let i = 0; i < 5; i++) await finishPuzzle(g);
    await g.page.waitForSelector('[data-a="chest"]');
    await g.act('chest');
    await g.act('onward:home');
    await roomOf(0);
    assert.equal(await g.page.locator('[data-a="room:puzzle-1c-add:3"]:enabled').count(), 1);
    await g.act('map');
    await g.act('pin');
    await g.pin('4821');
    await g.act('tab:math');
    await g.page.locator('.skills').first().scrollIntoViewIfNeeded();
    await g.shot('mastery-skills');
    assert.match(
      await g.page.textContent('.skills[open]'),
      /Corner sums\s*Knows it.*Pick to make the total\s*Knows it/s,
    );
    return g;
  },

  async 'an example plays to the end by itself: a hand solves it, then it is her turn'() {
    const g = await open(site, played());
    await g.page.evaluate(async () => {
      const { World } = await import('/src/world/index.js');
      const { getPack } = await import('/src/exercises.js');
      globalThis.Board = (await import('/src/world/board.js')).Board;
      document.getElementById('ui').className = 'off';
      const { levels } = getPack('puzzle-1c-add');
      World.play('math', { n: 2, lv: 5, levels, met: [], friend: 'mint', fill: 1 });
    });
    await g.page.waitForSelector('#guide .carried');
    await g.shot('example-carried');
    await g.page.waitForSelector('#again:enabled', { timeout: 45000 });
    assert.equal(await g.page.locator('#guide').count(), 0, 'the hand is gone');
    assert.match(await g.page.textContent('.step'), /^\d+ \+ \d+ = \d+$/);
    const solved = () => Board.peek().state.every((tile) => tile !== null);
    assert.ok(await g.page.evaluate(solved));
    await g.shot('example-done');
    // Her own is another puzzle, and it is empty.
    await g.page.click('#serve');
    assert.equal(await g.page.evaluate(solved), false);
    await puzzleOnScreen(g);
    // Someone who asked the phone for less motion gets the same example without the hand.
    await g.page.emulateMedia({ reducedMotion: 'reduce' });
    await g.page.click('#tell');
    await g.page.waitForFunction(() => Board.peek().state.some((tile) => tile !== null));
    assert.equal(await g.page.locator('#guide').count(), 0);
    return g;
  },

  async 'a puzzle: tiles can be dragged, and a wrong answer waits for a change'() {
    const g = await open(site, played());
    await startPuzzle(g, 'puzzle-1c-add', 3);
    const q = await puzzleOnScreen(g);
    const middle = async (selector) => {
      const box = await g.page.locator(selector).first().boundingBox();
      return [box.x + box.width / 2, box.y + box.height / 2];
    };
    const drag = async (from, to) => {
      await g.page.mouse.move(...(await middle(from)));
      await g.page.mouse.down();
      await g.page.mouse.move(...(await middle(to)), { steps: 6 });
      await g.shot('puzzle-drag');
      await g.page.mouse.up();
    };
    const board = () => g.page.evaluate(async () => (await import('/src/world/board.js')).Board.peek().state);
    // One tile too far along, so it is wrong.
    for (const [slot, tile] of q.answer.entries())
      await drag(`.tray2 [data-tile="${tile}"]`, `[data-slot="${(slot + 1) % q.answer.length}"]`);
    assert.deepEqual(await board(), [q.answer.at(-1), ...q.answer.slice(0, -1)]);
    await g.page.click('#serve');
    assert.match(await g.page.textContent('#say'), /is \d+, not \d+/);
    await g.shot('puzzle-wrong');
    await puzzleOnScreen(g);
    assert.equal(await g.page.locator('#serve:enabled').count(), 0, 'the same answer cannot be rung twice');
    // Help tells her how to think, once. Her tiles stay where she put them.
    const mine = await board();
    await g.page.click('#hint');
    await g.shot('help-clue');
    assert.deepEqual(await board(), mine);
    assert.equal(await g.page.locator('#hint:enabled').count(), 0, 'help waits for a try');
    for (let i = q.answer.length - 1; i >= 0; i--) await g.page.click(`[data-from="${i}"]`);
    await enter(g, q);
    await g.page.click('#serve');
    await g.page.waitForFunction(() => document.body.dataset.s.endsWith('order1'));
    assert.match(await g.page.textContent('#say'), /You fixed it/);
    return g;
  },

  async 'a cross-number: keys fill the boxes, a mistake is easy to fix, and it fits the smallest phone'() {
    const g = await open(site, played());
    const { page } = g;
    const state = () => page.evaluate(() => Board.peek().state);
    const press = async (...digits) => {
      for (const digit of digits) await page.click(`[data-digit="${digit}"]`);
    };
    await startPuzzle(g, 'puzzle-2a-cross', 3);
    const q = await puzzleOnScreen(g);
    await press(4, 2);
    assert.equal((await state())[0], 42, 'without choosing a box, the first empty one is filled');
    await page.click('[data-erase]');
    assert.equal((await state())[0], 4);
    await press(1, 7, 9);
    assert.equal((await state())[0], 417, 'never more than three digits');
    await page.click('[data-box="2"]');
    await press(5);
    await page.click('[data-box="0"]');
    await press(8);
    assert.deepEqual((await state()).slice(0, 3), [8, null, 5], 'tapping a full box starts it over');
    await enter(g, { ...q, answer: q.answer.map((n, i) => (i ? n : n + 1)) });
    await page.click('#serve');
    assert.ok(await page.locator('.crossing .bad').count());
    assert.match(await page.textContent('#say'), /^\d+ \+ \d+ is not \d+$/);
    await g.shot('cross-wrong');
    await page.waitForFunction(() => !Board.peek().lock);
    await enter(g, q);
    assert.equal(await page.locator('.crossing .bad').count(), 0);
    await page.setViewportSize({ width: 320, height: 568 });
    const hidden = await page.evaluate(() => {
      const panel = document.getElementById('math');
      const help = document.getElementById('tell').getBoundingClientRect();
      const over = (r) => r.right > help.left && r.top < help.bottom;
      const small = [...document.querySelectorAll('.box, .keys button')].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width < 38 || r.height < 40;
      });
      const covered = [...document.querySelectorAll('.crossing > *')].filter((el) =>
        over(el.getBoundingClientRect()),
      );
      return [panel.scrollHeight - panel.clientHeight, small.length, covered.length];
    });
    assert.deepEqual(hidden, [0, 0, 0], 'nothing to scroll, no tiny keys, nothing under the question mark');
    await g.shot('cross-small');
    await page.click('#serve');
    await page.waitForFunction(() => document.body.dataset.s.endsWith('order1'));
    return g;
  },

  async 'an example of a cross-number types every digit, then hands over an empty one'() {
    const g = await open(site, played());
    await g.page.evaluate(async () => {
      const { World } = await import('/src/world/index.js');
      const { getPack } = await import('/src/exercises.js');
      globalThis.Board = (await import('/src/world/board.js')).Board;
      document.getElementById('ui').className = 'off';
      const { levels } = getPack('puzzle-2a-cross');
      World.play('math', { n: 2, lv: 4, levels, met: [], friend: 'mint', fill: 1 });
    });
    await g.page.waitForFunction(() => Board.peek()?.state.filter((n) => n !== null).length === 2, null, {
      timeout: 90000,
    });
    assert.equal(await g.page.locator('#guide').count(), 1);
    await g.shot('cross-example');
    await g.page.waitForSelector('#again:enabled', { timeout: 90000 });
    assert.ok(await g.page.evaluate(() => Board.peek().state.join() === Board.peek().q.answer.join()));
    await g.page.click('#serve');
    await puzzleOnScreen(g);
    assert.ok(await g.page.evaluate(() => Board.peek().state.every((n) => n === null)));
    return g;
  },

  async 'the map has room for a fifth cave, and it can be played from there'() {
    const at = 'puzzle-2a-cross';
    const g = await open(site, played({ stampedDay: today, last: today, path: { ...ownPath, at } }));
    await g.act('tab:desk');
    await g.page.waitForTimeout(500);
    await g.shot('cross-map');
    await g.act(`cave:${at}`);
    await g.shot('cross-cave');
    await g.act(`room:${at}:1`);
    await finishPuzzle(g);
    return g;
  },

  async 'help never solves a puzzle, and a stuck child gets an example and then an easier one'() {
    const g = await open(site, played());
    const peek = () =>
      g.page.evaluate(async () => {
        const { q, state, demo } = (await import('/src/world/board.js')).Board.peek();
        return { q, state, demo };
      });
    const missOnce = async (q) => {
      await g.page.evaluate(async () => {
        globalThis.missed = (await import('/src/world/board.js')).Board.peek().q;
      });
      await enter(g, wrongFor(q));
      await g.page.click('#serve');
    };
    const newQuestion = () => g.page.waitForFunction(() => Board.peek().q !== globalThis.missed);
    const demoOver = async () => {
      await g.page.waitForSelector('#again:enabled', { timeout: 60000 });
      const { q } = await peek();
      await g.shot('help-example');
      await g.page.click('#serve');
      return q;
    };
    await startPuzzle(g, 'puzzle-1c-add', 3);
    const q = await puzzleOnScreen(g);
    // Pressing Help over and over does nothing: no tile moves and no torch is lit.
    for (let i = 0; i < 12; i++) await g.page.locator('#hint').click({ force: true });
    assert.deepEqual(
      (await peek()).state,
      q.answer.map(() => null),
    );
    assert.match(await g.page.textContent('#hint'), /You try/);
    await missOnce(q);
    await puzzleOnScreen(g);
    // After a try, Help shows a different puzzle being solved. Then her own is back as she left it.
    const mine = (await peek()).state;
    await g.page.click('#hint');
    assert.notDeepEqual(await demoOver(), q);
    const back = await peek();
    assert.deepEqual([back.q, back.state], [q, mine]);
    for (let i = q.answer.length - 1; i >= 0; i--) await g.page.click(`[data-from="${i}"]`);
    // The second miss brings an example by itself, the third an easier puzzle.
    await missOnce(q);
    await demoOver();
    assert.deepEqual((await peek()).q, q);
    for (let i = q.answer.length - 1; i >= 0; i--) await g.page.click(`[data-from="${i}"]`);
    await missOnce(q);
    await newQuestion();
    if ((await peek()).demo) await demoOver();
    const easier = await puzzleOnScreen(g);
    await enter(g, easier);
    await g.page.click('#serve');
    await g.page.waitForFunction(() => document.body.dataset.s.endsWith('order1'));
    assert.match(await g.page.textContent('#say'), /You fixed it/);

    // With only a few answers to pick from, a wrong one brings another question.
    await startPuzzle(g, 'puzzle-1a-count', 1);
    const first = await puzzleOnScreen(g);
    assert.ok(first.options, 'a question with answers to pick from');
    await g.shot('help-count');
    if (await g.page.locator('[data-mark]').count()) {
      await g.page.locator('[data-mark]').first().click();
      assert.deepEqual(
        await g.page.evaluate(async () => (await import('/src/world/board.js')).Board.peek().marks),
        [0],
      );
      await g.shot('help-marks');
    }
    await missOnce(first);
    await g.shot('help-missed');
    await newQuestion();
    return g;
  },

  async 'nothing is free when supplies run out, and she is shown how to earn or buy more'() {
    const none = Object.fromEntries(Object.keys(oldSave.stock).map((k) => [k, 0]));
    const g = await open(site, played({ stock: none, pts: 0, basics: true }));
    const dialog = async (what) => {
      await g.act(`use:${what}`);
      const text = await g.page.textContent('#sheet');
      await g.shot(`empty-${what}-${(await g.saved()).pts}`);
      return text;
    };
    for (const [what, word] of [
      ['fridge', 'food'],
      ['tub', 'soap'],
      ['lamp', 'electricity'],
    ]) {
      const text = await dialog(what);
      assert.match(text, new RegExp(`No ${word} left.*Go exploring`));
      assert.doesNotMatch(text, /free|water/i);
      await g.act('close');
    }
    // The cheapest food is enough to be sent to the Shop.
    const cheapest = Math.min(
      ...['berry', 'rice', 'blue', 'carrot', 'lemon', 'broc'].map((k) => oldSave.price[k]),
    );
    await g.reopenWith(played({ stock: none, pts: cheapest }));
    assert.match(await dialog('fridge'), /Go to the Shop/);
    // One bite is all she has, so the meal ends there.
    await g.reopenWith(played({ stock: { ...none, berry: 1 } }));
    await g.act('use:fridge');
    await g.page.waitForFunction(() => document.body.dataset.s.startsWith('feed'));
    await g.shot('one-bite');
    return g;
  },
  async 'she buys a toy, plays with it, and it is still there next time'() {
    const price = costOfDecor('drums', 'normal');
    const g = await open(site, played({ pts: price + 5 }));
    await g.act('tab:shop');
    await g.act('aisle:toys');
    await g.shot('shop-toys');
    await g.act('item:drums');
    await g.act('buy:drums');
    let S = await g.saved();
    assert.equal(S.pts, 5, 'she pays the price on the tag');
    assert.ok(S.decor.own.includes('drums') && S.own.includes('crown') === oldSave.own.includes('crown'));
    await g.page.waitForTimeout(1500);
    const { spots } = await playroomOf(g.page);
    await g.page.touchscreen.tap(...spots.drums);
    await g.page.waitForFunction(() => document.body.dataset.s.startsWith('room drums near'));
    await g.shot('playroom-drums');
    await g.page.reload();
    await g.ready();
    await g.act('place:play');
    assert.ok((await playroomOf(g.page)).spots.drums, 'the drums are where she left them');
    S = await g.saved();
    assert.deepEqual([S.pts, S.decor.own], [5, ['ball', 'drums']]);
    return g;
  },

  async 'a word problem: bags move, the pencil draws, and it fits the smallest phone'() {
    const g = await open(site, played());
    const { page } = g;
    await page.setViewportSize({ width: 320, height: 568 });
    const tight = [];
    for (const rule of STORY_IDEAS)
      for (const size of [5, 5, 5]) {
        await page.evaluate(
          async (level) => {
            const { World } = await import('/src/world/index.js');
            document.getElementById('ui').className = 'off';
            World.play('math', { n: 1, lv: 1, levels: [level], boss: { locks: 3, open: 0 } });
          },
          { name: rule, type: 'story', about: [rule], size },
        );
        await puzzleOnScreen(g);
        const over = await page.evaluate(() => {
          const panel = document.getElementById('math');
          return panel.scrollHeight - panel.clientHeight;
        });
        await g.shot(`story-small-${rule}-${size}`);
        if (over > 0) tight.push(`${rule} ${size} scrolls by ${over}`);
      }
    assert.deepEqual(tight, []);
    await page.setViewportSize({ width: 390, height: 844 });
    await startPuzzle(g, 'puzzle-2a-story', 2);
    await puzzleOnScreen(g);
    const drag = async (selector, dx, dy) => {
      const box = await page.locator(selector).first().boundingBox();
      await page.mouse.move(box.x + 20, box.y + 20);
      await page.mouse.down();
      await page.mouse.move(box.x + 20 + dx, box.y + 20 + dy, { steps: 5 });
      await page.mouse.up();
      return [box, await page.locator(selector).first().boundingBox()];
    };
    const [from, to] = await drag('[data-bag]', 30, 25);
    assert.ok(to.x - from.x > 20 && to.y - from.y > 3, 'the bag stays where she left it');
    await drag('[data-bag]', -900, -900);
    const inside = await page.evaluate(() => {
      const [desk, bag] = ['[data-desk]', '[data-bag]'].map((s) =>
        document.querySelector(s).getBoundingClientRect(),
      );
      return bag.left >= desk.left - 1 && bag.top >= desk.top - 1;
    });
    assert.ok(inside, 'and never leaves the desk');
    await page.click('[data-pencil]');
    await drag('[data-desk]', 150, 60);
    await page.click('[data-digit="9"]');
    await g.shot('story-desk');
    assert.equal(await page.locator('.desk polyline').count(), 1, 'typing keeps what she drew');
    await page.click('[data-wipe]');
    assert.equal(await page.locator('.desk polyline').count(), 0);
    assert.equal(await page.evaluate(() => Board.peek().state[0]), 9, 'cleaning the desk keeps her answer');
    return g;
  },

  async 'super boss: a key opens a lock, being stuck trains her, and the friend moves in'() {
    const stop = 'puzzle-2a-story';
    const path = { ...ownPath, at: stop, rooms: { [stop]: [0, 3] } };
    const g = await open(site, played({ stampedDay: today, last: today, pts: 50, path }));
    const { page } = g;
    await g.act('tab:desk');
    await page.locator('.boss').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await g.shot('boss-map');
    await g.act('boss:mines');
    await g.shot('boss-no-key');
    assert.equal(await page.locator('[data-a="fight:mines"]').count(), 0, 'no key, no lock');
    await g.act(`find:${stop}`);
    await g.act(`room:${stop}:2`);
    for (let i = 0; i < 5; i++) await finishPuzzle(g);
    await g.act('chest');
    await page.waitForTimeout(400);
    await g.shot('boss-key');
    assert.match(await page.textContent('#sheet'), /You found a key!/);
    await g.act('onward:home');
    await g.reopenWith({
      path: { ...(await g.saved()).path, now: { stop, room: 3, i: 2, stars: 1, old: 0 } },
    });
    const before = await g.saved();
    await g.act('tab:desk');
    await g.act('boss:mines');
    await g.shot('boss-ready');
    await g.act('fight:mines');
    const q = await puzzleOnScreen(g);
    assert.equal(q.size, 5);
    await g.shot('boss-lock');
    for (let i = 0; i < 3; i++) {
      await page.waitForFunction(() => !Board.peek().lock || Board.peek().demo);
      if (await page.evaluate(() => Board.peek().demo)) {
        assert.ok(await page.evaluate(() => Board.peek().q.size < 5), 'the example is a smaller one');
        await g.shot('boss-example');
        await page.click('#serve');
        await page.waitForFunction(() => !Board.peek().lock);
        assert.deepEqual(await page.evaluate(() => Board.peek().q), q, 'and her own puzzle waits');
      }
      await enter(g, { ...q, answer: [q.answer[0] + 1] });
      await page.click('#serve');
    }
    await page.waitForFunction(() => !Board.peek().lock && Board.peek().q.size < 5, null, { timeout: 20000 });
    await g.shot('boss-training');
    const small = await puzzleOnScreen(g);
    assert.equal(small.rule, q.rule, 'she trains on the same idea');
    await finishPuzzle(g);
    await page.waitForFunction(() => !Board.peek().lock && Board.peek().q.size === 5, null, {
      timeout: 20000,
    });
    const again = await puzzleOnScreen(g);
    assert.equal(again.rule, q.rule);
    assert.notDeepEqual(again.lines.concat(again.bags), q.lines.concat(q.bags), 'with new numbers');
    await enter(g, again);
    await page.click('#serve');
    await page.waitForSelector('[data-a="afterboss"]');
    await g.shot('boss-open');
    assert.ok(
      await page.evaluate(() => document.querySelector('#view').scrollTop > 2000),
      'the map is where she left it',
    );
    let S = await g.saved();
    assert.deepEqual([S.path.boss, S.pts], [{ mines: 1 }, before.pts + 10]);
    assert.deepEqual(S.path.now, before.path.now, 'a room she left halfway is still waiting');
    assert.ok(!S.decor.own.includes('bigunicorn'));

    await g.reopenWith({ path: { ...S.path, boss: { mines: 2 }, rooms: { [stop]: [0, 1, 1, 1, 1, 1, 1] } } });
    await g.act('tab:desk');
    await g.act('boss:mines');
    await g.act('fight:mines');
    await enter(g, await puzzleOnScreen(g));
    await page.click('#serve');
    await page.waitForSelector('[data-a="afterboss:visit:bigunicorn"]');
    await g.shot('boss-won');
    S = await g.saved();
    assert.deepEqual([S.path.boss, S.decor.own.includes('bigunicorn')], [{ mines: 3 }, true]);
    await g.act('afterboss:visit:bigunicorn');
    await page.waitForTimeout(1500);
    const { spots } = await playroomOf(page);
    await page.touchscreen.tap(...spots.bigunicorn);
    await page.waitForTimeout(1500);
    await g.shot('boss-ride');
    await page.touchscreen.tap(...spots.bigunicorn);
    await page.waitForTimeout(350);
    await g.shot('boss-fly');
    return g;
  },

  async 'she moves toys, puts them away and gets them out again'() {
    const decor = { own: ['ball', 'swing', 'drums'], at: { play: { f0: 'swing', f4: 'drums' } } };
    const g = await open(site, played({ decor }));
    const at = async () => (await g.saved()).decor.at.play;
    await g.act('place:play');
    await g.act('arrange:bag');
    await g.page.waitForTimeout(1500);
    let { spots } = await playroomOf(g.page);
    const drag = async ([x, y], [toX, toY]) => {
      await g.page.mouse.move(x, y);
      await g.page.mouse.down();
      await g.page.mouse.move((x + toX) / 2, (y + toY) / 2, { steps: 4 });
      await g.page.mouse.move(toX, toY, { steps: 4 });
      await g.page.waitForTimeout(700);
      await g.shot('playroom-moving');
      await g.page.mouse.up();
    };
    await drag(spots.swing, spots.drums);
    assert.deepEqual(await at(), { f0: 'drums', f4: 'swing' }, 'they change places');
    await g.page.waitForTimeout(900);
    ({ spots } = await playroomOf(g.page));
    await g.page.touchscreen.tap(...spots.drums);
    await g.page.waitForSelector('[data-a="unpack:drums"]');
    assert.deepEqual(await at(), { f4: 'swing' });
    await g.shot('playroom-bag');
    await g.act('unpack:drums');
    assert.ok(Object.values(await at()).includes('drums'));
    await g.act('arrange');
    await g.act('place:home');
    await g.page.waitForFunction(() => !document.body.dataset.s.startsWith('room '));
    return g;
  },

  async 'a full room keeps new toys in the bag, and bought walls, floors and places show'() {
    const floor = Object.keys(DECOR).filter((k) => DECOR[k].spot === 'floor');
    const inRoom = floor.slice(0, SLOTS.floor.length);
    const next = floor[SLOTS.floor.length];
    const play = Object.fromEntries(SLOTS.floor.map((slot, i) => [slot, inRoom[i]]));
    const g = await open(site, played({ pts: 5000, decor: { own: inRoom, at: { play } } }));
    const buy = async (aisle, key) => {
      await g.act('tab:shop');
      await g.act(`aisle:${aisle}`);
      await g.act(`item:${key}`);
      await g.act(`buy:${key}`);
    };
    await buy('toys', next);
    await g.page.waitForSelector(`[data-a="unpack:${next}"]`);
    await g.shot('playroom-full');
    for (const key of ['rainbows', 'rainbow', 'garden']) await buy('rooms', key);
    const { decor } = await g.saved();
    assert.deepEqual([decor.paper, decor.carpet, decor.at.play], ['rainbows', 'rainbow', play]);
    assert.ok(decor.own.includes('garden'));
    await g.shot('garden');
    return g;
  },

  async 'the smallest phone fits the playroom, its shop and its tray'() {
    const own = Object.keys(DECOR);
    const play = { f5: 'ball', f6: 'cushion', w1: 'clock' };
    const g = await open(site, played({ pts: 5000, decor: { own, at: { play } } }));
    await g.page.setViewportSize({ width: 320, height: 568 });
    /* Every spot must be within reach of her finger, also while the tray is open. */
    const reachable = async (below) => {
      await g.page.waitForTimeout(1500);
      const { spots } = await playroomOf(g.page);
      const [top, low] = await g.page.evaluate(
        (sel) => [
          document.querySelector('.places').getBoundingClientRect().bottom,
          document.querySelector(sel).getBoundingClientRect().top,
        ],
        below,
      );
      for (const [key, [, y]] of Object.entries(spots))
        assert.ok(y > top && y < low, `${key} at ${y} is between ${top} and ${low}`);
    };
    const wide = () =>
      g.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    for (const step of ['place:play', 'arrange:bag', 'arrange:paper', 'arrange', 'place:sky', 'tab:shop']) {
      await g.act(step);
      await g.page.waitForTimeout(300);
      assert.equal(await wide(), 0, `${step} is wider than the phone`);
      if (step === 'place:play') await reachable('.tools');
      if (step === 'arrange:bag') await reachable('.traybox');
      await g.shot(`small-${step.replace(':', '-')}`);
    }
    for (const aisle of ['toys', 'rooms']) {
      await g.act(`aisle:${aisle}`);
      assert.equal(await wide(), 0, `the ${aisle} aisle is wider than the phone`);
      await g.shot(`small-shop-${aisle}`);
    }
    return g;
  },
  'every toy can be played with: the first ones': () => playWith(0),
  'every toy can be played with: the next ones': () => playWith(1),
  'every toy can be played with: more': () => playWith(2),
  'every toy can be played with: the last ones': () => playWith(3),
  'care games run without errors: scratch, food, bath, sleep': () => playThrough(0, 4),
  'care games run without errors: stars, bubbles': () => playThrough(4, 6),
  'lesson, kitchen and market run without errors': () => playThrough(6, 9),
  async 'the play market is open when the real one is shut, and pays no coins'() {
    // The real market has been today, and tomorrow's cookies wait on the shelf.
    const batch = { r: 'cookies', n: 5, cooked: true };
    const sold = { r: 'cookies', day: today, served: 4, got: 10, sold: 5, price: 2, done: true };
    const g = await open(site, played({ batch, stall: sold, sells: 4, mkt: 'day', tickets: 2 }));
    const tap = (name) => g.page.locator(`[data-a="${name}"]`).last().tap(); // a sheet lies over the page
    await tap('tab:market');
    const before = await g.saved();
    await g.shot('play-market');
    await tap('playmarket');
    await g.shot('play-market-recipes');
    await tap('playcook:pancakes');
    await cook(g, 'pancakes');
    await tap('playstand');
    await tap('tag:-1'); // everyone likes a low price
    await g.shot('play-market-price');
    await tap('playstall');
    await sellAll(g, 'play-market');
    await g.page.waitForTimeout(1200); // the sheet slides in and the stickers land
    await g.shot('play-market-end');
    let S = await g.saved();
    assert.equal(S.stickers.length, 4);
    assert.ok(S.stickers.every((k) => k.endsWith('-pancakes')));
    assert.deepEqual([S.tickets, S.playing], [1, null], 'one game uses one ticket');
    const { stickers: _, seen: __, turn: _a, tickets: _c, ...rest } = S;
    const { stickers: ___, seen: ____, turn: _b, tickets: _d, ...same } = before;
    assert.deepEqual(rest, same, 'coins, ingredients, treats and the real market stay as they were');

    // Leaving halfway loses nothing, and the ticket stays good for what she began.
    await tap('playmarket');
    await tap('playcook:cookies');
    await g.page.waitForFunction(() => document.body.dataset.s.startsWith('cook'));
    await g.page.locator('#back').tap();
    await g.page.waitForSelector('#ui:not(.off)');
    S = await g.saved();
    assert.deepEqual([S.pts, S.batch, S.stickers.length], [before.pts, batch, 4]);
    assert.deepEqual([S.tickets, S.playing], [0, { r: 'cookies', cooked: false }]);
    await g.shot('play-market-waiting');
    await tap('playmarket');
    await cook(g, 'cookies');
    await tap('close');
    await tap('playmarket');
    await tap('playstand');
    await tap('playstall');
    await sellAll(g);
    await g.page.waitForTimeout(1200);
    await g.shot('play-market-last');
    assert.equal(await g.page.locator('#sheet [data-a="playmarket"]').count(), 0);
    await tap('close');
    await g.shot('play-market-none');
    await tap('playmarket');
    await g.page.waitForTimeout(600);
    await g.shot('play-market-no-tickets');
    assert.equal(await g.page.locator('[data-a^="playcook"]').count(), 0, 'no ticket, no cooking');
    const stickers = (await g.saved()).stickers.length;
    await tap('tab:desk');
    assert.match(await g.page.locator('#tabs [aria-current]').textContent(), /Explore/);

    // The real market tomorrow needs no ticket and pays real coins.
    await g.reopenWith({ stall: { ...sold, day: today - 1 } });
    await tap('tab:market');
    await tap('stand');
    await tap('stall');
    await sellAll(g);
    S = await g.saved();
    assert.equal(S.pts, before.pts + 10);
    assert.deepEqual([S.batch, S.sells, S.stickers.length, S.tickets], [null, 5, stickers, 0]);
    return g;
  },
  async 'the play market fits the smallest phone and leaves with the market'() {
    const save = played({ mkt: 'after', stampedDay: 0, trail: 0, batch: null, stall: null, sells: 0 });
    const g = await open(site, { ...save, money: 'yen' });
    await g.page.setViewportSize({ width: 320, height: 568 });
    for (const tickets of [2, 0]) {
      await g.reopenWith({ tickets });
      await g.act('tab:market');
      await g.act('playmarket');
      await g.page.waitForTimeout(600); // the sheet slides in
      await g.shot(`play-market-small-${tickets}`);
      const { bottom, wide } = await g.page.evaluate(() => {
        const box = document.querySelector('#sheet > div');
        return {
          bottom: document.querySelector('[data-a="close"]').getBoundingClientRect().bottom,
          wide: box.scrollWidth - box.clientWidth,
        };
      });
      assert.ok(bottom <= 568 && wide <= 0, `${bottom} ${wide}`);
    }
    await g.act('close');
    await g.reopenWith({ mkt: 'off' });
    assert.equal(await g.page.locator('[data-a="tab:market"]').count(), 0);
    return g;
  },
  'cookies can be cooked to the end': () => cookToTheEnd('cookies', 'nori'),
  'pancakes can be cooked to the end': () => cookToTheEnd('pancakes', 'moko'),
  'cupcakes can be cooked to the end': () => cookToTheEnd('cupcakes', 'kumo'),
};

/* A quarter of the toys, one at a time: bring it out, tap it, drag over it, and put it away again. */
async function playWith(quarter) {
  const own = Object.keys(DECOR)
    .filter(isToy)
    .filter((_, i) => i % 4 === quarter);
  const g = await open(site, played({ decor: { own, at: { play: {} } } }));
  await g.act('place:play');
  for (const key of own) {
    await g.act('arrange:bag');
    await g.act(`unpack:${key}`);
    await g.act('arrange');
    await g.page.waitForTimeout(1500);
    const [x, y] = (await playroomOf(g.page)).spots[key];
    await g.page.mouse.move(x, y);
    await g.page.mouse.down();
    await g.page.mouse.move(x + 40, y + 15, { steps: 4 });
    await g.page.mouse.up();
    await g.page.waitForTimeout(1200);
    const { toy, pet } = await playroomOf(g.page);
    assert.equal(toy, key, `tapping the ${key}`);
    if (!['bubbler', 'butterflies'].includes(key))
      // These come to the pet instead.
      assert.notEqual(pet, 'free', `the pet joins in with the ${key}`);
    await g.act('arrange:bag');
    await g.page.waitForTimeout(1500);
    await g.page.touchscreen.tap(...(await playroomOf(g.page)).spots[key]);
    await g.page.waitForSelector(`[data-a="unpack:${key}"]`);
    await g.act('arrange');
  }
  return g;
}

/* Every step of a recipe, with the taps she would use. */
async function cookToTheEnd(recipe, pet) {
  const g = await open(
    site,
    played({ pets: [pet], cur: pet, batch: { r: recipe, n: 0, cooked: false }, stall: null }),
  );
  await g.act('tab:market');
  await g.act('cook');
  await cook(g, recipe);
  assert.equal((await g.saved()).batch.cooked, true);
  return g;
}
async function cook(g, recipe) {
  const { width, height } = g.page.viewportSize();
  const state = () => g.page.evaluate(() => document.body.dataset.s.split(' '));
  const reach = (stage) =>
    g.page.waitForFunction((s) => document.body.dataset.s.startsWith(`cook ${s}`), stage, { timeout: 20000 });
  const tap = (x, y) => g.page.touchscreen.tap(width * x, height * y);
  await reach('mix');
  const parts = Object.keys(COOK[recipe].need);
  const gap = parts.length > 3 ? 0.205 : 0.253;
  for (let i = 0; i < 40 && (await state())[1] === 'mix'; i++) {
    await tap(0.5 + (parts.indexOf((await state())[2]) - (parts.length - 1) / 2) * gap, 0.716);
    await g.page.waitForTimeout(250);
  }
  await reach('stir');
  await g.page.mouse.move(width / 2, height / 2);
  await g.page.mouse.down();
  for (let i = 0; i < 80 && (await state())[1] === 'stir'; i++)
    await g.page.mouse.move(width / 2 + (i % 2 ? 90 : -90), height / 2 + (i % 4 < 2 ? 30 : -30));
  await g.page.mouse.up();
  await g.page.waitForFunction(() => /Tap the oven/.test(document.getElementById('say').textContent));
  await tap(0.5, 0.52);
  await reach('top');
  await g.page.waitForTimeout(1000); // They slide from the oven to the table.
  const treats = [
    [0.23, 0.655],
    [0.5, 0.655],
    [0.77, 0.655],
    [0.37, 0.61],
    [0.63, 0.61],
  ];
  for (const [i, spot] of treats.entries()) {
    await tap(...spot);
    assert.equal(await g.page.locator('#dots .ok').count(), i + 1, `${recipe}: treat ${i + 1} is decorated`);
  }
  await g.shot(`cooked-${recipe}`);
  await g.page.waitForSelector('#ui:not(.off)', { timeout: 20000 });
}
/* Serve every customer with real touches, giving the right change. */
async function sellAll(g, shot) {
  const sale = () => g.page.evaluate(() => document.body.dataset.s);
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    if (await g.page.evaluate(() => !document.getElementById('ui').classList.contains('off'))) return;
    const [, step, n, due] = (await sale()).match(/^market (\w+) n(\d+) due(\d+) lock0/) || [];
    if (step === 'hand') {
      for (let i = 0; i < +n; i++) await g.page.locator('[data-give]:not(.gone)').first().tap();
      if (shot) await g.shot(`${shot}-hand`);
    } else if (step === 'pay') {
      for (let left = +due; left > 0;) {
        const coins = await g.page
          .locator('[data-coin]')
          .evaluateAll((all) => all.map((b) => +b.dataset.coin));
        const coin = Math.max(...coins.filter((c) => c <= left));
        await g.page.locator(`[data-coin="${coin}"]`).tap();
        left -= coin;
      }
      if (shot && +due) await g.shot(`${shot}-change`);
      await g.page.locator('#serve').tap();
    }
    await g.page.waitForTimeout(200);
  }
  assert.fail(`still selling: ${await sale()}`);
}

async function playThrough(from, to) {
  const g = await open(site, played({ pin: '4821' }));
  const mode = () => g.page.evaluate(() => document.body.dataset.s.split(' ')[0]);
  const wiggle = async () => {
    for (let i = 0; i < 4; i++) {
      await g.page.mouse.move(195, 420);
      await g.page.mouse.down();
      for (let j = 0; j < 8; j++) await g.page.mouse.move(120 + j * 20, 420 + (j % 3) * 60);
      await g.page.mouse.up();
      await g.page.waitForTimeout(150);
    }
  };
  const games = [
    ['pet', ['use:brush']],
    ['feed', ['use:fridge']],
    ['bath', ['use:tub']],
    ['sleep', ['use:bed']],
    ['play', ['use:chest', 'stars']],
    ['wand', ['use:chest', 'bubbles']],
    ['math', ['tab:desk', 'quest']],
    ['cook', ['tab:market', 'cook'], { batch: { r: 'pancakes', n: 0, cooked: false }, stall: null }],
    ['market', ['tab:market', 'stand', 'stall'], { mkt: 'day', stall: null }],
  ];
  for (const [name, taps, extra] of games.slice(from, to)) {
    if (extra) await g.reopenWith(played(extra));
    else await g.act('tab:home');
    for (const tap of taps) await g.act(tap);
    await g.page.waitForFunction((n) => document.body.dataset.s.startsWith(n), name, { timeout: 5000 });
    await wiggle();
    await g.shot(`game-${name}`);
    assert.equal(await mode(), name);
    await g.page.locator('#back').click({ timeout: 3000 });
    await g.page.waitForSelector('#ui:not(.off)');
    assert.deepEqual(g.errors, [], name);
  }
  return g;
}

/* ---------- Puzzles ---------- */
const startPuzzle = async (g, pack, lv) => {
  await g.page.evaluate(
    async ([id, level]) => {
      const { World } = await import('/src/world/index.js');
      const { getPack } = await import('/src/exercises.js');
      document.getElementById('ui').className = 'off';
      const { levels, practice } = getPack(id);
      const all = [...levels, ...practice];
      World.play('math', { n: 2, lv: level, levels: all, met: [], friend: 'mint', fill: 1 });
    },
    [pack, lv],
  );
  await g.page.click('#serve');
};
const puzzleOnScreen = async (g) => {
  // Waiting works only on something the page can answer at once, so the board is fetched first.
  await g.page.evaluate(async () => {
    globalThis.Board = (await import('/src/world/board.js')).Board;
  });
  await g.page.waitForFunction(() => Board.peek() && !Board.peek().lock);
  return g.page.evaluate(() => Board.peek().q);
};
/* The same question with a wrong answer in place of the right one. */
const wrongFor = (q) => ({
  ...q,
  answer: q.options ? (q.answer + 1) % q.options.length : [q.answer.at(-1), ...q.answer.slice(0, -1)],
});
/* Puts the answer on the board with the same taps she would use. */
const enter = async (g, q) => {
  const { page } = g;
  const tap = async (selector, times = 1) => {
    for (let i = 0; i < times; i++) await page.locator(selector).first().click();
  };
  const touch = async (selector, x, y) => {
    const box = await page.locator(selector).boundingBox();
    const view = selector.includes('clock') ? [200, 200] : [340, 118];
    await page.mouse.move(box.x + (x / view[0]) * box.width, box.y + (y / view[1]) * box.height);
  };
  if (q.options) await tap(`[data-option="${q.answer}"]`);
  else if (q.tiles) for (const tile of q.answer) await tap(`.tray2 [data-tile="${tile}"]`);
  else if (q.cards) for (const [i, yes] of q.answer.entries()) yes && (await tap(`[data-card="${i}"]`));
  else if (q.kind === 'cross')
    for (const [i, n] of q.answer.entries()) {
      await tap(`[data-box="${i}"]`);
      for (const digit of String(n)) await tap(`[data-digit="${digit}"]`);
    }
  else if (q.kind === 'story') for (const digit of String(q.answer[0])) await tap(`[data-digit="${digit}"]`);
  else if (q.kind === 'path') {
    for (const [i, cell] of q.answer.entries()) {
      const box = await page.locator(`[data-cell="${cell}"]`).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      if (!i) await page.mouse.down();
    }
    await page.mouse.up();
  } else if (q.kind === 'blocks')
    for (const [i, n] of q.answer.entries()) n && (await tap(`[data-block="${i}:1"]`, n));
  else if (q.kind === 'hops') for (const hop of q.answer) await tap(`[data-hop="${hop}"]`);
  else if (q.kind === 'clock') {
    const now = q.from ?? 0;
    const at = (part, far) => [
      100 + Math.sin(part * 2 * Math.PI) * far,
      100 - Math.cos(part * 2 * Math.PI) * far,
    ];
    // The long hand by dragging, the hour with its button.
    await touch('[data-clock]', ...at((now % 60) / 60, 70));
    await page.mouse.down();
    await touch('[data-clock]', ...at((q.answer % 60) / 60, 70));
    await page.mouse.up();
    await tap('[data-turn="60"]', (Math.floor(q.answer / 60) - Math.floor(now / 60) + 12) % 12);
  } else {
    const x = q.kind === 'ribbon' ? 16 + q.answer * 20.5 : 20 + q.answer * 15;
    await touch('[data-slide]', x - 40, 50);
    await page.mouse.down();
    await touch('[data-slide]', x, 50);
    await page.mouse.up();
  }
};
const finishPuzzle = async (g) => {
  // A question she has just solved stays up for a moment.
  await g.page.waitForFunction(
    () => document.querySelector('#serve') && !document.querySelector('#hint')?.disabled,
  );
  if (await g.page.locator('#math.demo').count()) await g.page.click('#serve');
  await enter(g, await puzzleOnScreen(g));
  await g.page.click('#serve');
  assert.match(await g.page.textContent('#say'), /^(?!.*(not|That|Look|Yours|Your|You)\b)/);
};
async function solveAll(stage, topic, part) {
  const g = await open(site, played());
  const pack = `puzzle-${stage}-${topic}`;
  const file = JSON.parse(readFileSync(join(root, `site/exercises/${pack}.json`), 'utf8'));
  const first = part === 'practice' ? file.levels.length + 1 : 1;
  for (const [i, level] of file[part].entries()) {
    const name = `${pack}-${part}-${i + 1}`;
    await startPuzzle(g, pack, first + i);
    const q = await puzzleOnScreen(g);
    const wide = await g.page.evaluate(
      () =>
        [...document.querySelectorAll('#math *')].filter((el) => {
          const box = el.getBoundingClientRect();
          return box.width && (box.left < -1 || box.right > innerWidth + 1);
        }).length,
    );
    assert.equal(wide, 0, `${name} is wider than the phone`);
    await enter(g, q);
    await g.shot(name);
    await g.page.click('#serve');
    await g.page
      .waitForFunction(() => document.body.dataset.s.endsWith('order1'), null, { timeout: 4000 })
      .catch(() => assert.fail(`${name}, ${level.name}: ${JSON.stringify(q)}`));
    assert.match(await g.page.textContent('#say'), /Just right/, name);
  }
  return g;
}

/* Every level of every cave, each cave on its own so that a few can run side by side. */
const CAVES = {
  '1a': ['count', 'shapes', 'compare'],
  '1b': ['add', 'take', 'sort'],
  '1c': ['add', 'compare', 'patterns'],
  '1d': ['numbers', 'measure', 'solve'],
  '2a': ['places', 'compare', 'add', 'cross', 'story'],
  '2b': ['take', 'expressions', 'solve'],
};
for (const [stage, topics] of Object.entries(CAVES))
  for (const topic of topics) {
    scenarios[`puzzles of ${stage}-${topic} can be played to the end`] = () =>
      solveAll(stage, topic, 'levels');
    if (stage > '1b')
      scenarios[`practice of ${stage}-${topic} can be played to the end`] = () =>
        solveAll(stage, topic, 'practice');
  }

let failed = 0;
await Promise.all(
  Object.entries(scenarios)
    .filter(([name]) => name.includes(only))
    .map(async ([name, run]) => {
      try {
        const g = await run();
        assert.deepEqual(g.errors, []);
        await g.context.close();
        g.server.close();
        console.log(`ok   ${name}`);
      } catch (error) {
        failed++;
        console.log(`FAIL ${name}\n${error.stack}`);
      }
    }),
);
await browser.close();
await rm(work, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
