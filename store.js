// @ts-check
/* Rules for the saved notes and activity log: pure functions, no DOM, no storage calls.
   Works in the browser (window.ThaiStore) and in Node (test.js). Format: CLAUDE.md, "Storage". */
(function (root) {
  'use strict';

  var NOTE_MAX = 2000;                    // same limit as the note field (maxlength in app.js)
  var BACKUP_DAYS = 30;                   // remind to export after this many days
  var DAY_MS = 86400000;
  var DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;   // every log and note key is a day, made by ThaiCal.key

  /** @typedef {{ id: string, icon: string, name: string }} Act */
  /** @typedef {{ v: number, acts: Act[], log: Object<string, string[]>, notes: Object<string, string> }} Data */

  /** @param {any} x */
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  /** @param {any} a @returns {boolean} */
  function isAct(a) { return isObj(a) && typeof a.id === 'string' && a.id !== '' && typeof a.icon === 'string' && typeof a.name === 'string'; }
  /** @param {any} v @returns {boolean} */
  function isIds(v) { return Array.isArray(v) && v.every(function (x) { return typeof x === 'string'; }); }
  /** @param {Act} a @returns {Act} */
  function copyAct(a) { return { id: a.id, icon: a.icon, name: a.name }; }
  /** @param {any} v */
  function version(v) { return typeof v === 'number' && v >= 1 ? v : 1; }

  /**
   * Check a backup file in full before it may replace the data on the device.
   * Rejects the whole file on the first fault, so nothing half-valid is saved.
   * @param {any} d parsed JSON of the file
   * @returns {{ ok: true, data: Data } | { ok: false, why: string }}
   */
  function validate(d) {
    if (!isObj(d)) return { ok: false, why: 'not an object' };
    if (!Array.isArray(d.acts) || !d.acts.every(isAct)) return { ok: false, why: 'acts' };
    if (!isObj(d.log)) return { ok: false, why: 'log' };
    if (d.notes !== undefined && !isObj(d.notes)) return { ok: false, why: 'notes' };
    var notes = d.notes || {}, k;
    /** @type {Object<string, string[]>} */ var log = {};
    /** @type {Object<string, string>} */ var out = {};
    for (k of Object.keys(d.log)) {
      if (!DATE_KEY.test(k) || !isIds(d.log[k])) return { ok: false, why: 'log ' + k };
      log[k] = d.log[k].slice();
    }
    for (k of Object.keys(notes)) {
      if (!DATE_KEY.test(k) || typeof notes[k] !== 'string' || notes[k].length > NOTE_MAX) return { ok: false, why: 'note ' + k };
      out[k] = notes[k];
    }
    return { ok: true, data: { v: version(d.v), acts: d.acts.map(copyAct), log: log, notes: out } };
  }

  /**
   * Repair data read from storage at start: drop the entries that would break the app, keep the rest.
   * Notes are kept at any length: a long note does no harm and is the user's text.
   * @param {any} d parsed JSON from storage
   * @returns {{ data: Data, dropped: number } | null} null when nothing usable is there (no acts list)
   */
  function clean(d) {
    if (!isObj(d) || !Array.isArray(d.acts)) return null;
    var dropped = 0, k;
    var acts = d.acts.filter(isAct).map(copyAct);
    dropped += d.acts.length - acts.length;
    /** @type {Object<string, string[]>} */ var log = {};
    /** @type {Object<string, string>} */ var notes = {};
    var srcLog = d.log == null ? {} : d.log, srcNotes = d.notes == null ? {} : d.notes;
    if (!isObj(srcLog)) { dropped++; srcLog = {}; }
    if (!isObj(srcNotes)) { dropped++; srcNotes = {}; }
    for (k of Object.keys(srcLog)) {
      var ids = Array.isArray(srcLog[k]) ? srcLog[k].filter(function (/** @type {any} */ x) { return typeof x === 'string'; }) : [];
      if (!DATE_KEY.test(k) || !Array.isArray(srcLog[k]) || ids.length !== srcLog[k].length) dropped++;
      if (DATE_KEY.test(k) && ids.length) log[k] = ids;
    }
    for (k of Object.keys(srcNotes)) {
      if (DATE_KEY.test(k) && typeof srcNotes[k] === 'string') notes[k] = srcNotes[k]; else dropped++;
    }
    return { data: { v: version(d.v), acts: acts, log: log, notes: notes }, dropped: dropped };
  }

  /** @param {Data} d @returns {boolean} true when there is anything of the user's to lose */
  function hasData(d) { return Object.keys(d.log).length > 0 || Object.keys(d.notes).length > 0; }

  /**
   * @param {string | null} lastExport ISO time of the last export, or null
   * @param {number} now ms since 1970
   * @param {boolean} has whether there is user data (hasData)
   * @returns {boolean} true when a reminder to export is due
   */
  function backupDue(lastExport, now, has) {
    if (!has) return false;
    var t = Date.parse(lastExport || '');
    return isNaN(t) || now - t > BACKUP_DAYS * DAY_MS;
  }

  root.ThaiStore = { validate: validate, clean: clean, hasData: hasData, backupDue: backupDue, NOTE_MAX: NOTE_MAX, BACKUP_DAYS: BACKUP_DAYS };
})(typeof window !== 'undefined' ? window : globalThis);
