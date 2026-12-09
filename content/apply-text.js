/* ==========================================================================
   APPLY TEXT — puts the words from content/site-text.js into the page
   --------------------------------------------------------------------------
   You never need to edit this file.

   How it works: the HTML keeps its original words as a fallback. Any element
   with data-t="key" gets the text of that key. data-th="key" is the same but
   keeps simple markup such as <em>words</em>. Attributes are set through
   data-t-attr="aria-label:key,alt:other_key".

   It also gives the other scripts two small helpers:
     siteText(key, fallback)        one line, or the fallback
     siteTextList(prefix, count, fallback)  lines named prefix_1 ... prefix_N
     jerryText(path, fallback)      one of Jerry's lines, or the fallback
     jerryTextList(path, fallback)  a whole list of Jerry's lines
   ========================================================================== */

(function () {
  'use strict';

  var TEXT = window.SITE_TEXT || {};
  var JERRY = window.JERRY_TEXT || {};

  function isFilled(value) {
    return typeof value === 'string' && value !== '';
  }

  function siteText(key, fallback) {
    var value = TEXT[key];
    return isFilled(value) ? value : (fallback == null ? '' : fallback);
  }

  function siteTextList(prefix, count, fallback) {
    var out = [];
    for (var i = 1; i <= count; i++) {
      var value = TEXT[prefix + '_' + i];
      if (isFilled(value)) out.push(value);
    }
    return out.length ? out : (fallback || []).slice();
  }

  function jerryRead(path) {
    var node = JERRY;
    var parts = String(path).split('.');
    for (var i = 0; i < parts.length; i++) {
      if (node == null) return null;
      node = node[parts[i]];
    }
    if (typeof node === 'string') return [node];
    if (Object.prototype.toString.call(node) === '[object Array]') return node;
    return null;
  }

  function jerryTextList(path, fallback) {
    var list = jerryRead(path);
    var clean = [];
    if (list) {
      for (var i = 0; i < list.length; i++) {
        if (isFilled(list[i])) clean.push(list[i]);
      }
    }
    if (clean.length) return clean;
    return (fallback || []).slice();
  }

  function jerryText(path, fallback) {
    var list = jerryTextList(path, fallback ? [fallback] : []);
    if (!list.length) return fallback == null ? '' : fallback;
    return list[Math.floor(Math.random() * list.length)];
  }

  window.siteText = siteText;
  window.siteTextList = siteTextList;
  window.jerryText = jerryText;
  window.jerryTextList = jerryTextList;

  function setText(el, key, html) {
    var value = TEXT[key];
    if (!isFilled(value)) return;
    if (html) {
      el.innerHTML = value;
    } else {
      el.textContent = value;
    }
  }

  function setAttrs(el, spec) {
    var pairs = String(spec).split(',');
    for (var i = 0; i < pairs.length; i++) {
      var part = pairs[i].replace(/^\s+|\s+$/g, '');
      if (!part) continue;
      var at = part.indexOf(':');
      if (at < 1) continue;
      var attr = part.slice(0, at).replace(/^\s+|\s+$/g, '');
      var key = part.slice(at + 1).replace(/^\s+|\s+$/g, '');
      var value = TEXT[key];
      if (!isFilled(value)) continue;
      el.setAttribute(attr, value);
    }
  }

  function apply() {
    var nodes = document.querySelectorAll('[data-t]');
    var i;
    for (i = 0; i < nodes.length; i++) setText(nodes[i], nodes[i].getAttribute('data-t'), false);

    nodes = document.querySelectorAll('[data-th]');
    for (i = 0; i < nodes.length; i++) setText(nodes[i], nodes[i].getAttribute('data-th'), true);

    nodes = document.querySelectorAll('[data-t-attr]');
    for (i = 0; i < nodes.length; i++) setAttrs(nodes[i], nodes[i].getAttribute('data-t-attr'));

    window.__siteTextApplied = true;
    try {
      document.dispatchEvent(new CustomEvent('site-text-ready'));
    } catch (err) {
      /* very old browsers: the helpers above still work */
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply, { once: true });
  } else {
    apply();
  }
})();
