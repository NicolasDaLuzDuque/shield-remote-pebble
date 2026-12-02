'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const remote = require('../src/pkjs/remote');
const settingsPage = require('../src/pkjs/settings');
const {STATUS} = remote;
const config = {host: '192.168.10.8', port: 18081, shortcuts: '312'};

test('watch actions map to the exact TV Remote URLs', () => {
  const keys = [85, 24, 25, 164, 19, 20, 21, 22, 23, 4, 3, 89, 90];
  assert.deepEqual(remote.route(0), {method: 'GET', path: '/api/state'});
  keys.forEach((code, index) => {
    assert.deepEqual(remote.route(index + 1), {method: 'POST', path: '/api/key/' + code});
  });
  const apps = ['kodi', 'netflix', 'youtube', 'prime', 'disney', 'spotify', 'settings'];
  apps.forEach((name, index) => {
    assert.deepEqual(remote.route(101 + index), {method: 'POST', path: '/api/launch/' + name});
  });
  [-1, 26, 100, 108, 200, NaN, 'https://example.com', 'constructor'].forEach(action => {
    assert.equal(remote.route(action), null);
  });
});

test('accepts private IPv4 addresses and custom ports, with optional ordered shortcuts', () => {
  assert.deepEqual(remote.config(config), config);
  assert.deepEqual(remote.config({host: ' 10.1.1.9 ', port: ' 65535 ', shortcuts: ''}),
    {host: '10.1.1.9', port: 65535, shortcuts: ''});
  assert.ok(remote.config({...config, host: '172.31.255.1', port: 1}));
});

test('rejects public, ambiguous, or malformed settings', () => {
  for (const host of ['8.8.8.8', '127.0.0.1', '172.32.0.1', '172.15.0.1', '192.168.300.2',
    '192.168.01.2', 'shield.local', '::1', 'http://10.1.1.2', '10.1.1.2/a', '10.1.1.2@other']) {
    assert.equal(remote.config({...config, host}), null, host);
  }
  for (const port of [0, -1, 65536, '1.2', '0x20', '1e2', '8080/a', '', null]) {
    assert.equal(remote.config({...config, port}), null, String(port));
  }
  for (const shortcuts of ['11', '8', '12345678', '1,2', '<script>', null]) {
    assert.equal(remote.config({...config, shortcuts}), null, shortcuts);
  }
});

test('checks HTTP and application errors and sanitizes foreground text', () => {
  const check = (status, body, expected) => assert.equal(remote.decode(status, body, false).code, expected);
  check(0, '', STATUS.unreachable);
  check(403, '', STATUS.denied);
  check(404, '{"ok":true}', STATUS.rejected);
  check(200, 'not JSON', STATUS.invalid);
  check(200, '{"ok":"true"}', STATUS.invalid);
  check(200, '{"ok":false,"error":"some failure"}', STATUS.rejected);
  check(500, '{"ok":false,"error":"ADB not connected"}', STATUS.adb);
  check(200, '{"ok":true}', STATUS.online);
  assert.deepEqual(remote.decode(200, '{"ok":true,"screen":"ON","app":"com.netflix.ninja"}', true),
    {code: STATUS.online, app: 'Netflix'});
  assert.deepEqual(remote.decode(200, '{"ok":true,"screen":"OFF","app":"org.xbmc.kodi"}', true),
    {code: STATUS.asleep, app: ''});
  assert.equal(remote.decode(200, '{"ok":true,"screen":"ON","app":"arbitrary shell output"}', true).app, '');
  assert.equal(remote.decode(200, '{"ok":true}', true).code, STATUS.invalid);
});

test('sends one bodyless POST with redirect rejection and no credentials', async () => {
  const calls = [];
  const runtime = {setTimeout, clearTimeout, AbortController, fetch: async (url, options) => {
    calls.push([url, options]);
    return {status: 200, text: async () => '{"ok":true}'};
  }};
  const result = await new Promise(resolve => remote.request(config, 1, runtime, resolve));
  assert.equal(result.code, STATUS.online);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], 'http://192.168.10.8:18081/api/key/85');
  assert.equal(calls[0][1].method, 'POST');
  assert.equal(calls[0][1].redirect, 'error');
  assert.equal(calls[0][1].credentials, 'omit');
  assert.equal(calls[0][1].body, undefined);
});

test('a timed-out POST aborts once and ignores a late completion', async () => {
  let expire, complete, signal;
  let requests = 0;
  const results = [];
  const runtime = {
    setTimeout: fn => { expire = fn; return 1; }, clearTimeout() {}, AbortController,
    fetch: (url, options) => {
      requests++;
      signal = options.signal;
      return new Promise(resolve => { complete = resolve; });
    }
  };
  remote.request(config, 1, runtime, result => results.push(result.code));
  expire();
  assert.equal(signal.aborted, true);
  complete({status: 200, text: async () => '{"ok":true}'});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(requests, 1);
  assert.deepEqual(results, [STATUS.timeout]);
});

test('the emulator XHR fallback dispatches a single request', () => {
  let sent = 0;
  let code;
  class Xhr {
    open(method, url, async) {
      assert.equal(method, 'POST');
      assert.equal(url, 'http://192.168.10.8:18081/api/launch/youtube');
      assert.equal(async, true);
    }
    send() {
      sent++;
      this.status = 200;
      this.responseText = '{"ok":true}';
      this.onload();
    }
  }
  remote.request(config, 103, {setTimeout, clearTimeout, XMLHttpRequest: Xhr},
    result => { code = result.code; });
  assert.equal(sent, 1);
  assert.equal(code, STATUS.online);
});

test('offline settings page embeds an operable save form with ordered shortcuts', () => {
  const html = decodeURIComponent(settingsPage(config).split(',')[1]);
  const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
  assert.ok(html.indexOf('value="3" checked') < html.indexOf('value="1" checked'));
  assert.doesNotMatch(html, /<script src/);
  const elements = {
    host: {value: config.host}, port: {value: config.port}, error: {},
    settings: {addEventListener: (event, fn) => { elements.submit = fn; }},
    shortcuts: {addEventListener() {}, querySelectorAll: () => [{value: '1'}, {value: '3'}]}
  };
  const location = {search: ''};
  vm.runInNewContext(script, {
    document: {getElementById: name => elements[name]}, location, URLSearchParams
  });
  elements.submit({preventDefault() {}});
  const payload = JSON.parse(decodeURIComponent(location.href.split('#')[1]));
  assert.deepEqual(payload, {...config, shortcuts: '13'});
  elements.host.value = '8.8.8.8';
  elements.submit({preventDefault() {}});
  assert.equal(elements.error.hidden, false);
  assert.deepEqual(JSON.parse(decodeURIComponent(location.href.split('#')[1])), payload);
});

test('watch command IDs and the companion mappings stay paired', () => {
  const source = fs.readFileSync(require.resolve('../src/c/shield-remote-pebble.c'), 'utf8');
  assert.match(source, /HELLO = -1, REFRESH = 0, PLAY_PAUSE, VOLUME_UP, VOLUME_DOWN, MUTE,\s+TV_UP, TV_DOWN, TV_LEFT, TV_RIGHT, TV_OK, TV_BACK, TV_HOME, REWIND, FAST_FORWARD,\s+LAUNCH_FIRST = 101/);
  assert.match(source, /"Kodi", "Netflix", "YouTube", "Prime Video", "Disney\+", "Spotify", "Settings"/);
  assert.deepEqual(Object.values(STATUS), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test('ignores a repeated AppMessage even if the command has already completed', () => {
  const handlers = {};
  const requests = [];
  const replies = [];
  const source = fs.readFileSync(require.resolve('../src/pkjs/index'), 'utf8');
  vm.runInNewContext(source, {
    require: name => name === './remote' ? {...remote, request: (settings, action, runtime, cb) => {
      requests.push(action);
      cb({code: STATUS.online});
    }} : settingsPage,
    Pebble: {
      addEventListener: (name, handler) => { handlers[name] = handler; },
      sendAppMessage: message => { replies.push(message); }
    },
    localStorage: {getItem: () => JSON.stringify(config)},
    XMLHttpRequest: function () {}
  });
  handlers.ready();
  const button = {payload: {Action: 1, RequestId: 943}};
  handlers.appmessage(button);
  handlers.appmessage(button);
  assert.deepEqual(requests, [0, 1]);
  assert.equal(replies.filter(message => message.RequestId === 943).length, 1);
});
