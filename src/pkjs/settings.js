'use strict';

var remote = require('./remote');

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, function (character) {
    return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[character];
  });
}

function formScript() {
  var list = document.getElementById('shortcuts');
  function row(id, name, packageName, enabled, builtin) {
    return '<li data-id="' + id + '"><label><input class="enabled" type="checkbox"' + (enabled ? ' checked' : '') +
      '> Show</label><label>Name <input class="name" maxlength="20" value="' + name + '"></label><label>Package <input class="package" value="' + packageName + '"></label>' +
      '<button type="button" data-move="up">↑</button><button type="button" data-move="down">↓</button>' +
      (builtin ? '' : '<button type="button" data-delete="1">Delete</button>') + '</li>';
  }
  list.addEventListener('click', function (event) {
    var button = event.target; if (button.tagName !== 'BUTTON') return;
    var item = button.parentNode;
    if (button.dataset.move === 'up' && item.previousElementSibling) list.insertBefore(item, item.previousElementSibling);
    else if (button.dataset.move === 'down' && item.nextElementSibling) list.insertBefore(item.nextElementSibling, item);
    else if (button.dataset.delete) list.removeChild(item);
  });
  document.getElementById('add').addEventListener('click', function () {
    if (list.children.length >= 12) return;
    var used = Array.prototype.map.call(list.children, function (item) { return Number(item.dataset.id); });
    var id = 9; while (used.indexOf(id) !== -1 && id <= 12) id++;
    if (id <= 12) list.insertAdjacentHTML('beforeend', row(id, 'New app', 'com.example.app', true, false));
  });
  document.getElementById('settings').addEventListener('submit', function (event) {
    event.preventDefault();
    var apps = Array.prototype.map.call(list.children, function (item) {
      return {id: Number(item.dataset.id), name: item.querySelector('.name').value.trim(),
        package: item.querySelector('.package').value.trim(), enabled: item.querySelector('.enabled').checked};
    });
    var settings = validate({host: document.getElementById('host').value, port: document.getElementById('port').value, apps: apps});
    document.getElementById('error').hidden = Boolean(settings);
    if (settings) {
      var callback = new URLSearchParams(location.search).get('return_to');
      var target = /^http:\/\/localhost:[0-9]+\/close\?$/.test(callback) ? callback : 'pebblejs://close#';
      location.href = target + encodeURIComponent(JSON.stringify(settings));
    }
  });
}

function page(saved) {
  var current = remote.config(saved) || remote.defaultConfig();
  var rows = current.apps.map(function (app) {
    var builtin = app.id <= remote.APPS.length;
    return '<li data-id="' + app.id + '"><label><input class="enabled" type="checkbox"' + (app.enabled ? ' checked' : '') +
      '> Show</label><label>Name <input class="name" maxlength="20" value="' + escapeHtml(app.name) + '"' + (builtin ? ' readonly' : '') +
      '></label><label>Package <input class="package" value="' + escapeHtml(app.package) + '"></label><button type="button" data-move="up">↑</button>' +
      '<button type="button" data-move="down">↓</button>' + (builtin ? '' : '<button type="button" data-delete="1">Delete</button>') + '</li>';
  }).join('');
  var html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Pebble TV Remote settings</title>' +
    '<style>body{font:16px system-ui;margin:1.2rem auto;padding:0 1rem;max-width:38rem}input,button{font:inherit}input{padding:.35rem;max-width:100%;box-sizing:border-box}li{display:grid;grid-template-columns:auto 1fr 1fr auto auto auto;gap:.35rem;margin:.5rem 0;align-items:end}#error{color:#a12727}@media(max-width:34rem){li{grid-template-columns:1fr 1fr}}</style>' +
    '<h1>Pebble TV Remote</h1><form id="settings"><label>TV private IPv4 address <input id="host" value="' + escapeHtml(current.host) + '" required></label> ' +
    '<label>TV Remote HTTP port <input id="port" type="number" min="1" max="65535" value="' + current.port + '" required></label>' +
    '<p>Configure Pebble TV Remote to reach TV Remote on your Android TV device. SmartTube defaults to the stable distribution package <code>org.smarttube.stable</code>. If you use the beta or F-Droid variant, edit its package here.</p><h2>App shortcuts</h2><p>Show at most eight. Names are limited to 20 UTF-8 bytes for the watch.</p>' +
    '<ol id="shortcuts">' + rows + '</ol><button id="add" type="button">Add custom app</button><p id="error" role="alert" hidden>Check the address, port, app names, package identifiers, and eight-app limit.</p><button type="submit">Save settings</button></form>' +
    '<script>var validate=' + remote.config.toString() + ';var normalizeApps=' + remote._normalizeApps.toString() + ';var builtinApps=' + remote._builtinApps.toString() + ';var validPackage=' + remote.validPackage.toString() + ';var validLabel=' + remote._validLabel.toString() + ';var bytes=' + remote._bytes.toString() + ';var APPS=' + JSON.stringify(remote.APPS) + ';var MAX_APPS=' + remote.MAX_APPS + ';var MAX_ENABLED=' + remote.MAX_ENABLED + ';var MAX_LABEL_BYTES=' + remote.MAX_LABEL_BYTES + ';(' + formScript.toString() + ')();</script>';
  return 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
}
module.exports = page;
