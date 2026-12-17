/* Lampa: local CUB preroll filter. No account or system changes. */
(function () {
  'use strict';
  var proto = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
  if (!proto || !window.URL || !window.WeakMap || window.__cubPrerollFilterV2) return;
  var nativeOpen = proto.open, nativeSend = proto.send, nativeAbort = proto.abort;
  var marked = new WeakMap();
  var allowed = /^(cub\.best|cub\.black|durex\.monster|cubnotrip\.top|cub\.red|cub\.rip|standby\.cub\.red)$/i;

  function clear(xhr) {
    var state = marked.get(xhr);
    if (!state) return;
    state.cancelled = true;
    if (state.properties) state.properties.forEach(function (key) { delete xhr[key]; });
    marked.delete(xhr);
  }

  proto.open = function (method, url, async) {
    clear(this);
    var result = nativeOpen.apply(this, arguments);
    try {
      var u = new window.URL(String(url), window.location.href);
      if (async !== false && String(method).toUpperCase() === 'GET' &&
          /^https?:$/.test(u.protocol) && allowed.test(u.hostname) &&
          /^\/api\/ad\/get\/preroll\/?$/.test(u.pathname)) {
        marked.set(this, {url: u.href});
      }
    } catch (_) {}
    return result;
  };

  proto.send = function () {
    var xhr = this, state = marked.get(xhr);
    if (!state) return nativeSend.apply(xhr, arguments);
    var body = '{"ad":[]}';
    var properties = {
      readyState: 4, status: 200, statusText: 'OK', responseURL: state.url,
      responseText: body, response: xhr.responseType === 'json' ? {ad: []} : body,
      getResponseHeader: function (name) { return String(name).toLowerCase() === 'content-type' ? 'application/json' : null; },
      getAllResponseHeaders: function () { return 'content-type: application/json\r\n'; }
    };
    if (state.pending) throw new Error('Request already sent');
    state.pending = true;
    window.setTimeout(function () {
      if (state.cancelled) return;
      state.properties = [];
      try {
        Object.keys(properties).forEach(function (key) {
          Object.defineProperty(xhr, key, {configurable: true, value: properties[key]});
          state.properties.push(key);
        });
      } catch (_) {
        clear(xhr);
        nativeSend.call(xhr);
        return;
      }
      if (window.console && window.console.info) window.console.info('[CUB preroll filter] empty ad response');
      ['readystatechange', 'load', 'loadend'].forEach(function (name) {
        if (!state.cancelled) xhr.dispatchEvent(new window.Event(name));
      });
    }, 0);
  };

  proto.abort = function () {
    clear(this);
    return nativeAbort.apply(this, arguments);
  };
  window.__cubPrerollFilterV2 = true;  
  if (window.Lampa && window.Lampa.Noty &&
      typeof window.Lampa.Noty.show === 'function') {
    window.Lampa.Noty.show('Фильтр CUB загружен');
  }
}());
