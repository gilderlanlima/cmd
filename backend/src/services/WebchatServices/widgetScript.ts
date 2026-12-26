// Script do widget de Web Chat entregue em /webchat/widget.js. JS puro, sem dependencias,
// isolado do site do cliente por Shadow DOM. Nao use crase nem ${} dentro do texto abaixo.
export const widgetScript = `(function () {
  var s = document.currentScript;
  if (!s || window.__bosWebchat) return;
  var url = new URL(s.src);
  var token = url.searchParams.get("token");
  var base = url.origin;
  if (!token) return;
  window.__bosWebchat = true;

  var KEY = "bos_wc_" + token;
  var store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
  if (!store.id) {
    var a = new Uint8Array(16);
    (window.crypto || window.msCrypto).getRandomValues(a);
    store.id = Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
    save();
  }

  function api(path, opts) {
    return fetch(base + "/webchat/" + token + path, opts).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    });
  }

  // O site pode informar quem esta logado: window.BosWebchat = { name, phone, company }.
  var ctx = window.BosWebchat || {};
  if (ctx.name && !store.name) store.name = String(ctx.name);
  if (ctx.phone && !store.phone) store.phone = String(ctx.phone);
  if (ctx.company) store.company = String(ctx.company);

  var color = "#0B5FFF", title = "Atendimento", greeting = "Ola! Como podemos ajudar?";
  var host = document.createElement("div");
  host.style.cssText = "position:fixed;right:20px;bottom:20px;z-index:2147483000;";
  var root = host.attachShadow({ mode: "open" });
  root.innerHTML =
    '<style>' +
    ':host{all:initial}*{box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
    '.btn{width:56px;height:56px;border-radius:50%;border:0;cursor:pointer;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 20px rgba(0,0,0,.25);position:relative}' +
    '.badge{position:absolute;top:-2px;right:-2px;min-width:20px;height:20px;border-radius:10px;background:#e53935;color:#fff;font-size:12px;display:none;align-items:center;justify-content:center;padding:0 5px}' +
    '.panel{position:absolute;right:0;bottom:70px;width:340px;max-width:calc(100vw - 24px);height:480px;max-height:calc(100vh - 110px);background:#fff;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.25);display:none;flex-direction:column;overflow:hidden}' +
    '.panel.open{display:flex}' +
    '.head{color:#fff;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;font-weight:600;font-size:15px}' +
    '.x{background:none;border:0;color:#fff;font-size:22px;cursor:pointer;line-height:1}' +
    '.list{flex:1;overflow-y:auto;padding:14px;background:#f5f6f8;display:flex;flex-direction:column;gap:8px}' +
    '.m{max-width:80%;padding:8px 12px;border-radius:12px;font-size:14px;line-height:1.4;white-space:pre-wrap;word-wrap:break-word}' +
    '.m.them{background:#fff;color:#1f2937;align-self:flex-start;border-bottom-left-radius:4px}' +
    '.note{align-self:center;font-size:12px;color:#6b7280;background:#e9ecf1;border-radius:10px;padding:4px 12px;margin:4px 0}' +
    '.rate{align-self:center;background:#fff;border-radius:12px;padding:10px 14px;text-align:center;font-size:13px;color:#374151;box-shadow:0 1px 3px rgba(0,0,0,.08)}' +
    '.stars{display:flex;justify-content:center;gap:4px;margin-top:6px}' +
    '.star{background:none;border:0;cursor:pointer;padding:2px;color:#cbd5e1;line-height:0}.star.on{color:#f59e0b}' +
    '.m.me{color:#fff;align-self:flex-end;border-bottom-right-radius:4px}' +
    '.form{display:flex;gap:8px;padding:10px;border-top:1px solid #e5e7eb;background:#fff}' +
    '.form input{flex:1;border:1px solid #d1d5db;border-radius:20px;padding:9px 14px;font-size:14px;outline:none}' +
    '.form button{border:0;border-radius:20px;color:#fff;padding:0 16px;font-size:14px;cursor:pointer}' +
    '.name{padding:20px;display:flex;flex-direction:column;gap:10px;background:#fff;flex:1;justify-content:center}' +
    '.name p{margin:0;color:#374151;font-size:14px}.name input{border:1px solid #d1d5db;border-radius:8px;padding:10px;font-size:14px;outline:none}' +
    '.err{color:#c62828 !important;font-size:12px !important;min-height:14px}.name button{border:0;border-radius:8px;color:#fff;padding:10px;font-size:14px;cursor:pointer}' +
    '</style>' +
    '<div class="panel" id="panel"><div class="head" id="head"><span id="title"></span><button class="x" id="close" aria-label="Fechar">&times;</button></div>' +
    '<div class="name" id="name"><p>Para começar, nos diga como falar com você.</p><input id="nameInput" maxlength="60" placeholder="Seu nome"><input id="phoneInput" maxlength="20" inputmode="tel" placeholder="Seu WhatsApp com DDD"><p class="err" id="err"></p><button id="nameBtn">Iniciar conversa</button></div>' +
    '<div class="list" id="list" style="display:none"></div>' +
    '<form class="form" id="form" style="display:none"><input id="text" maxlength="2000" placeholder="Digite sua mensagem" autocomplete="off"><button type="submit" id="send">Enviar</button></form></div>' +
    '<button class="btn" id="launcher" aria-label="Abrir chat"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.8-.9L3 20l1.1-4.8A8.4 8.4 0 1 1 21 11.5z"/></svg><span class="badge" id="badge"></span></button>';
  document.body.appendChild(host);

  function $(id) { return root.getElementById(id); }
  var sentProfile = false, open = false, lastId = 0, unseen = 0, seen = {}, timer = null;

  function paint() {
    $("head").style.background = color;
    $("launcher").style.background = color;
    $("send").style.background = color;
    $("nameBtn").style.background = color;
    $("title").textContent = title;
  }

  function bubble(text, mine) {
    var d = document.createElement("div");
    d.className = "m " + (mine ? "me" : "them");
    if (mine) d.style.background = color;
    fmtText(d, text);
    var list = $("list");
    list.appendChild(d);
    list.scrollTop = list.scrollHeight;
  }

  // *texto* vira negrito (como no WhatsApp); monta nos de texto, sem innerHTML.
  function fmtText(el, text) {
    String(text).split(/(\\*[^*\\n]+\\*)/).forEach(function (p) {
      if (p.length > 2 && p.charAt(0) === "*" && p.charAt(p.length - 1) === "*") {
        var b = document.createElement("b");
        b.textContent = p.slice(1, -1);
        el.appendChild(b);
      } else if (p) {
        el.appendChild(document.createTextNode(p));
      }
    });
  }

  function precisaDeDados() { return !store.name || !store.phone; }

  function fmt(iso) {
    var d = new Date(iso);
    function z(n) { return ("0" + n).slice(-2); }
    return z(d.getDate()) + "/" + z(d.getMonth() + 1) + "/" + d.getFullYear() + " as " + z(d.getHours()) + ":" + z(d.getMinutes());
  }

  function note(text) {
    var d = document.createElement("div");
    d.className = "note";
    d.textContent = text;
    var list = $("list");
    list.appendChild(d);
    list.scrollTop = list.scrollHeight;
  }

  var STAR = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>';
  function rateBox(ticketId) {
    var box = document.createElement("div");
    box.className = "rate";
    box.innerHTML = '<div>Como foi o atendimento?</div><div class="stars"></div>';
    var stars = box.querySelector(".stars");
    var btns = [];
    function paintStars(n) { btns.forEach(function (b, i) { b.className = "star" + (i < n ? " on" : ""); }); }
    for (var i = 1; i <= 5; i++) {
      (function (n) {
        var b = document.createElement("button");
        b.type = "button"; b.innerHTML = STAR; b.setAttribute("aria-label", n + " de 5");
        b.onmouseenter = function () { paintStars(n); };
        b.onmouseleave = function () { paintStars(0); };
        b.onclick = function () {
          api("/rating", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ visitorId: store.id, ticketId: ticketId, rating: n })
          }).then(function () { box.textContent = "Obrigado pela sua avaliacao!"; })
            .catch(function () { box.textContent = "Nao foi possivel enviar a avaliacao."; });
        };
        btns.push(b); stars.appendChild(b);
      })(i);
    }
    var list = $("list");
    list.appendChild(box);
    list.scrollTop = list.scrollHeight;
  }

  function showChat() {
    $("name").style.display = "none";
    $("list").style.display = "flex";
    $("form").style.display = "flex";
    if (!$("list").childNodes.length) bubble(greeting, false);
  }

  function poll() {
    var q = "";
    if (!sentProfile && store.name) {
      sentProfile = true;
      q = "&name=" + encodeURIComponent(store.name) + "&phone=" + encodeURIComponent(store.phone || "") + "&company=" + encodeURIComponent(store.company || "");
    }
    api("/messages?visitorId=" + store.id + "&after=" + lastId + q).then(function (r) {
      r.messages.forEach(function (m) {
        if (seen[m.id]) return;
        seen[m.id] = true;
        if (m.kind === "agent") {
          note(m.body + " esta atendendo voce");
          return;
        }
        if (m.kind === "closed") {
          note("Atendimento encerrado em " + fmt(m.createdAt));
          if (!m.rated) rateBox(m.ticketId);
          return;
        }
        lastId = Math.max(lastId, m.id);
        bubble(m.body, !m.fromMe);
        if (m.fromMe && !open) unseen++;
      });
      var b = $("badge");
      b.textContent = String(unseen);
      b.style.display = unseen > 0 ? "flex" : "none";
    }).catch(function () {});
  }

  function toggle(v) {
    open = v;
    $("panel").classList.toggle("open", v);
    if (v) { unseen = 0; poll(); if (!precisaDeDados()) { showChat(); $("text").focus(); } else { prepararForm(); } }
  }

  $("launcher").onclick = function () { toggle(!open); };
  $("close").onclick = function () { toggle(false); };
  function prepararForm() {
    $("nameInput").style.display = store.name ? "none" : "block";
    $("phoneInput").style.display = store.phone ? "none" : "block";
    if (store.name) $("nameInput").value = store.name;
    if (store.phone) $("phoneInput").value = store.phone;
  }

  $("nameBtn").onclick = function () {
    var n = (store.name || $("nameInput").value).trim();
    var p = String(store.phone || $("phoneInput").value).replace(/\\D/g, "");
    if (!n) { $("err").textContent = "Informe seu nome."; return; }
    if (p.length < 10 || p.length > 13) { $("err").textContent = "Informe o WhatsApp com DDD, por exemplo 11 91234-5678."; return; }
    $("err").textContent = "";
    store.name = n; store.phone = p; save(); showChat(); $("text").focus();
  };
  $("form").onsubmit = function (e) {
    e.preventDefault();
    var t = $("text").value.trim();
    if (!t) return;
    $("text").value = "";
    api("/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitorId: store.id, name: store.name, phone: store.phone, company: store.company, body: t })
    }).then(poll).catch(function () { bubble("Nao foi possivel enviar. Tente novamente.", false); });
  };

  api("/config").then(function (c) {
    color = c.color || color; title = c.title || title; greeting = c.greeting || greeting; paint();
  }).catch(function () { paint(); });

  if (!precisaDeDados()) { showChat(); }
  poll();
  timer = setInterval(function () { if (open || !precisaDeDados()) poll(); }, 4000);
})();
`;
