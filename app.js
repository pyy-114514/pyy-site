const WIP_ITEMS = [];

function u(parts, path) {
  return "https://" + parts.join(".") + path;
}

const LINKS = [
  { label: "YT", cls: "yt", img: "link-youtube.png", url: u(["youtube", "com"], "/@poyoyo-mad") },
  { label: "ニコ", cls: "", img: "link-niconico.png", url: u(["sp", "nicovideo", "jp"], "/user/134011765") },
  { label: "X", cls: "x", img: "link-x.jpeg", url: u(["x", "com"], "/PYY_poyoyo") },
  { label: "oto", cls: "oto", img: "link-otomad.jpg", url: u(["otomad", "site"], "/@PYY") },
  { label: "note", cls: "", img: "link-note.jpg", url: u(["note", "com"], "/pyy_poyoyo") }
];

const nav = document.getElementById("links");
if (nav) {
  LINKS.forEach(function (lk) {
    const a = document.createElement("a");
    a.className = ("link-btn " + lk.cls).trim();
    a.href = lk.url;
    a.target = "_blank";
    a.rel = "noopener";
    const img = document.createElement("img");
    img.src = lk.img;
    img.alt = lk.label;
    img.onerror = function () { img.replaceWith(document.createTextNode(lk.label)); };
    a.appendChild(img);
    nav.appendChild(a);
  });
}

const drawer = document.getElementById("drawer");
const drawerBg = document.getElementById("drawer-bg");

function setMenu(open) {
  if (drawer) drawer.hidden = !open;
  if (drawerBg) drawerBg.hidden = !open;
}

const menuBtn = document.getElementById("menu-btn");
const menuClose = document.getElementById("menu-close");
if (menuBtn) menuBtn.addEventListener("click", function () { setMenu(true); });
if (menuClose) menuClose.addEventListener("click", function () { setMenu(false); });
if (drawerBg) drawerBg.addEventListener("click", function () { setMenu(false); });

function applyView(name) {
  const valid = ["home", "archive", "wip"].indexOf(name) >= 0 ? name : "home";
  ["home", "archive", "wip"].forEach(function (v) {
    const el = document.getElementById("view-" + v);
    if (el) el.hidden = v !== valid;
  });
  setMenu(false);
}

function showView(name) {
  const target = name === "home" ? "" : "#" + name;
  if (location.hash !== target) {
    history.pushState(null, "", target || location.pathname + location.search);
  }
  applyView(name);
}

window.addEventListener("hashchange", function () {
  applyView(location.hash.replace(/^#/, "") || "home");
});

document.querySelectorAll(".nav-item").forEach(function (btn) {
  btn.addEventListener("click", function () { showView(btn.dataset.view); });
});

document.querySelectorAll(".site-icon, .logo-wrap").forEach(function (el) {
  el.addEventListener("click", function () {
    showView("home");
    window.scrollTo(0, 0);
  });
});

function nicoIdOf(raw) {
  const m = String(raw || "").match(/((?:sm|nm|so)[0-9]+)/);
  return m ? m[1] : "";
}

function ytIdOf(raw) {
  const s = String(raw || "");
  const patterns = [
    /[?&]v=([0-9A-Za-z_-]{11})/,
    /youtu[.]be[/]([0-9A-Za-z_-]{11})/,
    /[/]embed[/]([0-9A-Za-z_-]{11})/,
    /[/]shorts[/]([0-9A-Za-z_-]{11})/
  ];
  for (let i = 0; i < patterns.length; i++) {
    const m = s.match(patterns[i]);
    if (m) return m[1];
  }
  return "";
}

function toEmbedUrl(raw) {
  const nid = nicoIdOf(raw);
  if (nid) return u(["embed", "nicovideo", "jp"], "/watch/" + nid);
  const yid = ytIdOf(raw);
  if (yid) return u(["www", "youtube", "com"], "/embed/" + yid);
  return "";
}

function buildXShareUrl(it) {
  const title = String(it.title || "").trim();
  const nid = nicoIdOf(it.url);
  const nl = String.fromCharCode(10);
  const text = nid
    ? title + nl + u(["nico", "ms"], "/" + nid + "?ref=twitter_cap_off") + nl + nl + "#" + nid + nl + "#ニコニコ動画"
    : title + nl + String(it.url || "");
  return u(["x", "com"], "/intent/tweet?text=" + encodeURIComponent(text));
}

function makeItemCard(it, autoOpen) {
  const card = document.createElement("div");
  card.className = "card";

  const m = document.createElement("div");
  m.className = "meta";
  m.textContent = [it.date, it.source].filter(Boolean).join(" ・ ");
  card.appendChild(m);

  const a = document.createElement("a");
  a.className = "card-link";
  a.href = it.url || "#";
  a.target = "_blank";
  a.rel = "noopener";
  a.textContent = it.title || "";
  card.appendChild(a);

  const slot = document.createElement("div");
  const actions = document.createElement("div");
  actions.className = "action-row";

  const embed = toEmbedUrl(it.url);
  if (embed) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mini-btn";
    btn.textContent = "▶ プレイヤーを開く";

    function openPlayer() {
      slot.innerHTML = "";
      const f = document.createElement("iframe");
      f.className = "embed-frame";
      f.src = embed;
      f.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
      f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      f.allowFullscreen = true;
      slot.appendChild(f);
      btn.textContent = "× プレイヤーを閉じる";
    }

    btn.addEventListener("click", function () {
      if (slot.hasChildNodes()) {
        slot.innerHTML = "";
        btn.textContent = "▶ プレイヤーを開く";
      } else {
        openPlayer();
      }
    });

    card.appendChild(slot);
    actions.appendChild(btn);
    if (autoOpen) openPlayer();
  }

  if (it.url) {
    const openLink = document.createElement("a");
    openLink.className = "mini-btn";
    openLink.href = it.url;
    openLink.target = "_blank";
    openLink.rel = "noopener";
    openLink.textContent = "元サイトで開く";
    actions.appendChild(openLink);

    const share = document.createElement("a");
    share.className = "mini-btn share-btn";
    share.href = buildXShareUrl(it);
    share.target = "_blank";
    share.rel = "noopener";
    share.textContent = "Xで共有";
    actions.appendChild(share);
  }

  card.appendChild(actions);
  return card;
}

function drawItems(boxId, items, autoOpen) {
  const box = document.getElementById(boxId);
  if (!box) return;
  box.innerHTML = "";
  items.forEach(function (it) {
    box.appendChild(makeItemCard(it, autoOpen));
  });
}

let allArchive = [];
let activeSrc = "all";

function filteredArchive() {
  const input = document.getElementById("search-input");
  const q = input ? input.value.trim().toLowerCase() : "";
  return allArchive.filter(function (it) {
    const srcOk = activeSrc === "all" || it.source === activeSrc;
    const textOk = !q || String(it.title || "").toLowerCase().includes(q);
    return srcOk && textOk;
  });
}

function renderArchive(pick) {
  const list = pick || filteredArchive();
  const cnt = document.getElementById("archive-count");
  if (cnt) {
    cnt.textContent = pick ? "ランダム表示（1件）" : list.length + "件見つかりました";
  }
  drawItems("archive-list", list, Boolean(pick));
}

const searchInput = document.getElementById("search-input");
if (searchInput) {
  searchInput.addEventListener("input", function () { renderArchive(); });
}

document.querySelectorAll(".chip[data-src]").forEach(function (chip) {
  chip.addEventListener("click", function () {
    activeSrc = chip.dataset.src;
    document.querySelectorAll(".chip[data-src]").forEach(function (c) {
      c.classList.toggle("active", c === chip);
    });
    renderArchive();
  });
});

const randomBtn = document.getElementById("random-btn");
if (randomBtn) {
  randomBtn.addEventListener("click", function () {
    const pool = filteredArchive();
    if (!pool.length) return;
    const one = pool[Math.floor(Math.random() * pool.length)];
    renderArchive([one]);
  });
}

function renderWip() {
  const box = document.getElementById("wip-list");
  if (!box) return;
  box.innerHTML = "";
  if (!WIP_ITEMS.length) {
    const empty = document.createElement("div");
    empty.className = "meta";
    empty.textContent = "まだ投稿はありません（メモ：app.js の WIP_ITEMS に追加可能）";
    box.appendChild(empty);
    return;
  }
  WIP_ITEMS.forEach(function (it) {
    const card = document.createElement("div");
    card.className = "card";
    const m = document.createElement("div");
    m.className = "meta";
    m.textContent = [it.date, it.kind].filter(Boolean).join(" ・ ");
    card.appendChild(m);
    card.appendChild(document.createTextNode(it.title || ""));
    if (it.file && /\.(mp3|m4a|ogg|wav)$/i.test(it.file)) {
      const au = document.createElement("audio");
      au.className = "wip-audio";
      au.src = it.file;
      au.controls = true;
      card.appendChild(au);
    } else if (it.file && /\.(mp4|webm)$/i.test(it.file)) {
      const vd = document.createElement("video");
      vd.className = "embed-frame";
      vd.src = it.file;
      vd.controls = true;
      vd.playsInline = true;
      card.appendChild(vd);
    }
    if (it.memo) {
      const p = document.createElement("p");
      p.className = "wip-memo";
      p.textContent = it.memo;
      card.appendChild(p);
    }
    box.appendChild(card);
  });
}

applyView(location.hash.replace(/^#/, "") || "home");

const allowed = ["ニコニコ", "YouTube", "note"];
Promise.all([
  fetch("./feed.json?t=" + Date.now()).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
  fetch("./archive.json?t=" + Date.now()).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
]).then(function (res) {
  const feed = res[0] || {};
  const rawLatest = Array.isArray(feed.latest)
    ? feed.latest
    : [].concat(feed.videos || [], feed.posts || []).sort(function (a, b) {
        return (b.date || "").localeCompare(a.date || "");
      });
  const latest = rawLatest.filter(function (it) {
    return allowed.indexOf(it.source) >= 0;
  });
  drawItems("latest-list", latest, true);
  const rawArchive = Array.isArray(res[1]) && res[1].length ? res[1] : latest;
  allArchive = rawArchive.filter(function (it) {
    return allowed.indexOf(it.source) >= 0;
  });
  renderArchive();
});

renderWip();
