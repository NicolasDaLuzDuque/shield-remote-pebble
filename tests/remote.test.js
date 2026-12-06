'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const remote = require('../src/pkjs/remote');
const settingsPage = require('../src/pkjs/settings');
const {STATUS} = remote;
const legacy = {host: '192.168.10.8', port: 18081, shortcuts: '312'};

function customConfig() {
  const settings = remote.config(legacy);
  settings.apps.push({id: 9, name: 'Jellyfin', package: 'org.jellyfin.androidtv', enabled: true});
  return settings;
}

function companion(initialStorage, request) {
  const handlers = {};
  const replies = [];
  const writes = [];
  const data = new Map(Object.entries(initialStorage || {}));
  const source = fs.readFileSync(require.resolve('../src/pkjs/index'), 'utf8');
  vm.runInNewContext(source, {
    require: name => name === './remote' ? {...remote, request} : settingsPage,
    Pebble: {addEventListener: (name, handler) => { handlers[name] = handler; }, sendAppMessage: message => replies.push(message), openURL() {}},
    localStorage: {getItem: key => data.has(key) ? data.get(key) : null, setItem: (key, value) => { data.set(key, value); writes.push([key, value]); }},
    XMLHttpRequest: function () {}, setTimeout: () => 1, clearTimeout() {}
  });
  return {handlers, replies, writes, data};
}

test('migrates v1 shortcut choices in their saved order without adding SmartTube', () => {
  const migrated = remote.config(legacy);
  assert.deepEqual(migrated.apps.slice(0, 3).map(app => [app.id, app.enabled]), [[3, true], [1, true], [2, true]]);
  assert.equal(migrated.apps.find(app => app.id === 8).enabled, false);
  assert.equal(migrated.apps.find(app => app.id === 8).package, 'org.smarttube.stable');
  assert.deepEqual(remote.defaultConfig().apps.filter(app => app.enabled).map(app => app.id), [1, 2, 3, 8]);
});

test('migrates only the legacy Settings package while preserving custom configuration', () => {
  const saved = customConfig();
  saved.apps.find(app => app.id === 7).package = 'com.android.settings';
  saved.apps.find(app => app.id === 7).enabled = true;
  saved.apps = [saved.apps[8], ...saved.apps.slice(0, 8)];
  const migrated = remote.migrateConfig(saved);
  assert.deepEqual(migrated.apps.map(app => app.id), saved.apps.map(app => app.id));
  assert.equal(migrated.apps.find(app => app.id === 7).package, 'com.android.tv.settings');
  assert.equal(migrated.apps.find(app => app.id === 7).enabled, true);
  assert.equal(migrated.apps.find(app => app.id === 9).package, 'org.jellyfin.androidtv');
  assert.strictEqual(remote.migrateConfig(migrated), migrated);
  const customized = {...saved, apps: saved.apps.map(app =>
    app.id === 7 ? {...app, package: 'org.example.settings'} : app)};
  assert.equal(remote.migrateConfig(customized).apps.find(app => app.id === 7).package, 'org.example.settings');
});

test('companion persists the corrected Settings package once before launching it', () => {
  const saved = customConfig();
  saved.apps.find(app => app.id === 7).package = 'com.android.settings';
  saved.apps.find(app => app.id === 7).enabled = true;
  const requested = [];
  const instance = companion({'shield-remote-settings-v2': JSON.stringify(saved)}, (settings, action, runtime, done) => {
    requested.push([settings, action]); done({code: STATUS.online});
  });
  instance.handlers.ready();
  const persisted = JSON.parse(instance.data.get('shield-remote-settings-v2'));
  assert.equal(persisted.apps.find(app => app.id === 7).package, 'com.android.tv.settings');
  assert.equal(instance.writes.filter(([key]) => key === 'shield-remote-settings-v2').length, 1);
  instance.handlers.appmessage({payload: {Action: 107, RequestId: 107}});
  assert.deepEqual(remote.route(requested.at(-1)[1], requested.at(-1)[0]),
    {method: 'POST', path: '/api/launch/com.android.tv.settings'});
});

test('validates custom package identifiers and Unicode label byte budget', () => {
  const valid = customConfig();
  assert.equal(remote.config(valid).apps[8].name, 'Jellyfin');
  for (const value of ['com.example.app;rm', 'com.example.app/other', 'com.example.$app', 'one', '1com.example.app']) {
    const bad = customConfig(); bad.apps[8].package = value;
    assert.equal(remote.config(bad), null, value);
  }
  const tooLong = customConfig(); tooLong.apps[8].name = '🙂🙂🙂🙂🙂🙂';
  assert.equal(remote.config(tooLong), null);
});

test('routes enabled builtin and custom app IDs only to encoded package launch URLs', () => {
  const settings = customConfig();
  settings.apps.find(app => app.id === 8).enabled = true;
  assert.deepEqual(remote.route(108, settings), {method: 'POST', path: '/api/launch/org.smarttube.stable'});
  assert.deepEqual(remote.route(109, settings), {method: 'POST', path: '/api/launch/org.jellyfin.androidtv'});
  settings.apps[8].enabled = false;
  assert.equal(remote.route(109, settings), null);
  assert.equal(remote.route(113, settings), null);
});

test('packs enabled labels and stable IDs within the 256 byte AppMessage inbox budget', () => {
  const settings = customConfig();
  assert.equal(remote.wireShortcuts(settings), '3:YouTube;1:Kodi;2:Netflix;9:Jellyfin');
  assert.ok(Buffer.byteLength(remote.wireShortcuts(settings), 'utf8') < 256);
});

test('serializes a valid configuration with no enabled shortcuts as an empty update', () => {
  const settings = customConfig();
  settings.apps.forEach(app => { app.enabled = false; });
  assert.equal(remote.config(settings).apps.filter(app => app.enabled).length, 0);
  assert.equal(remote.wireShortcuts(settings), '');
});

test('watch shortcut receiver bounds and terminates an empty update without accessing Tuple flexible-array members', () => {
  const source = fs.readFileSync(require.resolve('../src/c/shield-remote-pebble.c'), 'utf8');
  const receiver = source.slice(source.indexOf('static void read_shortcuts'), source.indexOf('static void receive'));
  assert.match(receiver, /!value \|\| value->type != TUPLE_CSTRING \|\| value->length >= 256/);
  assert.match(receiver, /if \(value->length == 0\) \{\s+app_count = 0;\s+if \(page == APPS\) selection = 0;\s+return;\s+\}/);
  assert.match(receiver, /memcpy\(wire, value->value, value->length\);\s+wire\[value->length\] = '\\0';/);
  assert.doesNotMatch(receiver, /value->value->cstring/);
});

test('accepts private IPv4 addresses and ports, rejecting malformed settings', () => {
  assert.equal(remote.config(legacy).port, 18081);
  for (const host of ['8.8.8.8', '127.0.0.1', '192.168.01.2', 'shield.local', 'http://10.1.1.2']) {
    assert.equal(remote.config({...legacy, host}), null, host);
  }
  for (const port of [0, 65536, '1.2', '0x20', '8080/a', '', null]) assert.equal(remote.config({...legacy, port}), null, String(port));
});

test('checks HTTP and application errors and sanitizes foreground text', () => {
  assert.equal(remote.decode(0, '', false).code, STATUS.unreachable);
  assert.equal(remote.decode(403, '', false).code, STATUS.denied);
  assert.equal(remote.decode(200, 'not JSON', false).code, STATUS.invalid);
  assert.deepEqual(remote.decode(200, '{"ok":true,"screen":"ON","app":"org.smarttube.stable"}', true), {code: STATUS.online, app: 'SmartTube'});
  assert.equal(remote.decode(200, '{"ok":true,"screen":"ON","app":"arbitrary shell output"}', true).app, '');
});

test('sends one bodyless POST with redirect rejection and no credentials', async () => {
  const calls = []; const settings = remote.config(legacy);
  const runtime = {setTimeout, clearTimeout, AbortController, fetch: async (url, options) => { calls.push([url, options]); return {status: 200, text: async () => '{"ok":true}'}; }};
  const result = await new Promise(resolve => remote.request(settings, 103, runtime, resolve));
  assert.equal(result.code, STATUS.online);
  assert.equal(calls[0][0], 'http://192.168.10.8:18081/api/launch/com.google.android.youtube.tv');
  assert.equal(calls[0][1].redirect, 'error'); assert.equal(calls[0][1].credentials, 'omit'); assert.equal(calls[0][1].body, undefined);
});

test('a timed-out POST aborts once and ignores a late completion', async () => {
  let expire, complete, signal; const results = []; const settings = remote.config(legacy);
  const runtime = {setTimeout: fn => { expire = fn; return 1; }, clearTimeout() {}, AbortController,
    fetch: (url, options) => { signal = options.signal; return new Promise(resolve => { complete = resolve; }); }};
  remote.request(settings, 103, runtime, result => results.push(result.code)); expire();
  assert.equal(signal.aborted, true); complete({status: 200, text: async () => '{"ok":true}'});
  await new Promise(resolve => setImmediate(resolve)); assert.deepEqual(results, [STATUS.timeout]);
});

test('the emulator XHR fallback dispatches a single request', () => {
  let sent = 0;
  let result;
  class Xhr {
    open(method, url, async) {
      assert.equal(method, 'POST');
      assert.equal(url, 'http://192.168.10.8:18081/api/launch/com.google.android.youtube.tv');
      assert.equal(async, true);
    }
    send() {
      sent++;
      this.status = 200;
      this.responseText = '{"ok":true}';
      this.onload();
    }
  }
  remote.request(remote.config(legacy), 103, {setTimeout, clearTimeout, XMLHttpRequest: Xhr},
    value => { result = value; });
  assert.equal(sent, 1);
  assert.equal(result.code, STATUS.online);
});

test('generated settings script saves an edited custom shortcut without injected globals', () => {
  const settings = customConfig(); settings.apps[8].name = '<Jelly & Friends>';
  const html = decodeURIComponent(settingsPage(settings).split(',')[1]);
  assert.match(html, /\\u003cJelly \\u0026 Friends\\u003e/); assert.doesNotMatch(html, /<Jelly & Friends>/);
  const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
  const listeners = {};
  const list = {children: settings.apps.map(app => ({dataset: {id: String(app.id)}, querySelector: selector => {
    if (selector === '.name') return {value: app.id === 9 ? 'Jellyfin TV' : app.name};
    if (selector === '.package') return {value: app.id === 9 ? 'org.jellyfin.androidtv' : app.package};
    return {checked: app.enabled};
  }})), addEventListener: (name, fn) => { listeners.list = fn; }};
  const elements = {host: {value: settings.host}, port: {value: settings.port}, error: {},
    add: {addEventListener: (name, fn) => { listeners.add = fn; }},
    settings: {addEventListener: (name, fn) => { listeners.submit = fn; }}, shortcuts: list};
  const location = {search: ''};
  vm.runInNewContext(script, {document: {getElementById: name => elements[name]}, location, URLSearchParams});
  listeners.submit({preventDefault() {}});
  const saved = JSON.parse(decodeURIComponent(location.href.split('#')[1]));
  assert.equal(elements.error.hidden, true);
  assert.deepEqual(saved.apps.find(app => app.id === 9),
    {id: 9, name: 'Jellyfin TV', package: 'org.jellyfin.androidtv', enabled: true});
});

test('generated editor marks strict IPv4 and collapsed package errors inline', () => {
  const settings = customConfig();
  const html = decodeURIComponent(settingsPage(settings).split(',')[1]);
  const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
  const listeners = {};
  const input = value => ({value, attributes: {}, focusCount: 0,
    setAttribute(name, value) { this.attributes[name] = value; }, focus() { this.focusCount++; }});
  let customDetails;
  const rows = settings.apps.map(app => {
    const name = input(app.name); const packageName = input(app.id === 9 ? 'invalid package' : app.package);
    const details = {open: false}; if (app.id === 9) customDetails = details;
    return {dataset: {id: String(app.id)}, querySelector: selector => {
      if (selector === '.name') return name;
      if (selector === '.package') return packageName;
      if (selector === '.enabled') return {checked: app.enabled};
      if (selector === '.package-details') return details;
    }};
  });
  const errors = {host: {textContent: ''}, port: {textContent: ''}, custom: {textContent: ''}};
  const host = input('192.168.999.999'); const port = input(String(settings.port));
  const elements = {host, port, 'host-error': errors.host, 'port-error': errors.port,
    'custom-limit-error': errors.custom, error: {hidden: true, textContent: ''},
    'shortcut-summary': {textContent: ''}, add: {addEventListener() {}},
    settings: {addEventListener: (name, fn) => { listeners[name] = fn; }},
    shortcuts: {children: rows, addEventListener() {}}};
  rows.forEach(row => { elements['app-error-' + row.dataset.id] = {textContent: ''}; });
  const location = {search: ''};
  vm.runInNewContext(script, {document: {getElementById: name => elements[name]}, location, URLSearchParams});
  listeners.submit({preventDefault() {}});
  assert.match(errors.host.textContent, /private IPv4/);
  assert.equal(host.attributes['aria-invalid'], 'true');
  assert.equal(host.focusCount, 1);
  assert.match(elements['app-error-9'].textContent, /dotted Android package/);
  assert.equal(customDetails.open, true);
  assert.equal(location.href, undefined);
});

test('settings editor renders accessible sections, progressive package fields, and inline errors', () => {
  const html = decodeURIComponent(settingsPage(customConfig()).split(',')[1]);
  assert.match(html, /<section[^>]+aria-labelledby="connection-heading"/);
  assert.match(html, /id="shortcut-summary"/);
  assert.match(html, /<details class="package-details"/);
  assert.match(html, /class="field-error"[^>]+aria-live="polite"/);
  assert.match(html, /class="save-bar"/);
  assert.match(html, /min-height:44px/);
  assert.match(html, /data-action="move-up"/);
  assert.match(html, /data-action="delete"/);
  assert.match(html, /#shortcuts,\.shortcut-row\{min-width:0\}/);
  assert.match(html, /\.row-actions\{display:flex;flex-wrap:wrap/);
  assert.doesNotMatch(html, /grid-template-columns:auto 1fr 1fr auto auto auto/);
});

test('companion migrates legacy settings, persists an edited custom app, reloads it, and launches it', () => {
  const requested = [];
  const first = companion({'shield-remote-settings-v1': JSON.stringify(legacy)}, (settings, action, runtime, done) => {
    requested.push([settings, action]); done({code: STATUS.online});
  });
  first.handlers.ready();
  const edited = customConfig();
  first.handlers.webviewclosed({response: JSON.stringify(edited)});
  assert.deepEqual(JSON.parse(first.data.get('shield-remote-settings-v2')), edited);
  const restarted = companion(Object.fromEntries(first.data), (settings, action, runtime, done) => {
    requested.push([settings, action]); done({code: STATUS.online});
  });
  restarted.handlers.ready();
  restarted.handlers.appmessage({payload: {Action: 109, RequestId: 501}});
  const launch = requested.at(-1);
  assert.equal(launch[1], 109);
  assert.deepEqual(remote.route(launch[1], launch[0]), {method: 'POST', path: '/api/launch/org.jellyfin.androidtv'});
});

test('configuration changes discard pending action and probe replies before issuing fresh requests', () => {
  const pending = [];
  const instance = companion({'shield-remote-settings-v2': JSON.stringify(remote.config(legacy))},
    (settings, action, runtime, done) => pending.push({settings, action, done}));
  instance.handlers.ready();
  instance.handlers.appmessage({payload: {Action: 1, RequestId: 77}});
  const edited = customConfig();
  instance.handlers.webviewclosed({response: JSON.stringify(edited)});
  assert.deepEqual(pending.map(request => request.action), [0, 1, 0]);
  pending[0].done({code: STATUS.online, app: 'old probe'});
  pending[1].done({code: STATUS.online});
  assert.equal(instance.replies.some(message => message.RequestId === 77 || message.Connection === STATUS.online), false);
  pending[2].done({code: STATUS.asleep});
  instance.handlers.appmessage({payload: {Action: 109, RequestId: 78}});
  assert.deepEqual(remote.route(pending[3].action, pending[3].settings),
    {method: 'POST', path: '/api/launch/org.jellyfin.androidtv'});
  pending[3].done({code: STATUS.online});
  assert.equal(instance.replies.filter(message => message.RequestId === 78).length, 1);
});

test('ignores a repeated AppMessage even after its command completes', () => {
  const requests = [];
  const instance = companion({'shield-remote-settings-v2': JSON.stringify(remote.config(legacy))},
    (settings, action, runtime, done) => { requests.push(action); done({code: STATUS.online}); });
  instance.handlers.ready();
  const command = {payload: {Action: 1, RequestId: 943}};
  instance.handlers.appmessage(command);
  instance.handlers.appmessage(command);
  assert.deepEqual(requests, [0, 1]);
  assert.equal(instance.replies.filter(message => message.RequestId === 943).length, 1);
});

test('watch protocol has bounded label storage and parses stable app IDs', () => {
  const source = fs.readFileSync(require.resolve('../src/c/shield-remote-pebble.c'), 'utf8');
  assert.match(source, /#define MAX_APPS 12/);
  assert.match(source, /#define MAX_LABEL_BYTES 20/);
  assert.match(source, /read_shortcuts/);
  assert.match(source, /app_ids\[MAX_APPS\]/);
  assert.match(source, /app_message_open\(256, 64\)/);
});
