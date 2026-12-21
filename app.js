const WIP_ITEMS = [
  // { date: "2026-12-21", kind: "没音声", title: "テスト音声", file: "wip/test.mp3", memo: "サビ前のボツ案" },
  // { date: "2026-12-21", kind: "没動画", title: "短いテスト映像", file: "wip/test.mp4", memo: "動きの確認用" }
];

function u(host, path) {
  return "https://" + host + path;
}

const LINKS = [
  { label: "YT", cls: "yt", img: "link-youtube.png", url: u("youtube.com", "/@poyoyo-mad") },
  { label: "ニコ", cls: "", img: "link-niconico.png", url: u("sp.nicovideo.jp", "/user/134011765") },
  { label: "X", cls: "x", img: "link-x.jpeg", url: u("x.com", "/PYY_poyoyo") },
  { label: "oto", cls: "oto", img: "link-otomad.jpg", url: u("otomad.site", "/@PYY") },
  { label: "note", cls: "", img: "link-note.jpg", url: u("note.com", "/pyy_poyoyo") }
];

const nav = document.getElementById("links");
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

const drawer = document.getElementById("drawer");
const drawerBg = document.getElementById("drawer-bg");

function setMenu(open) {
  drawer.hidden = !open;
  drawerBg.hidden = !open;
}

document.getElementById("menu-btn").addEventListener("click", function () { setMenu(true); });
document.getElementById("menu-close").addEventListener("click", function () { setMenu(false); });
drawerBg.addEventListener("click", function () { setMenu(false); });

function showView(name) {
  ["home", "archive", "wip"].forEach(function (v) {
    document.getElementById("view-" + v).hidden = v !== name;
  });
  setMenu(false);
}

document.querySelectorAll(".nav-item").forEach(function (btn) {
  btn.addEventListener("click", function () { showView(btn.dataset.view); });
});

document.querySelectorAll(".site-icon, .logo-wrap").forEach(function (el) {
  el.addEventListener("click", function () {
    showView("home");
    window.scrollTo(0, 0);
  });
});

function toEmbedUrl(raw) {
  const s = String(raw || "");
  const nico = s.match(/((?:sm|nm|so)\d+)/);
  if (nico) {
    const nicoHost = ["embed", "nicovideo", "jp"].join(".");
    return u(nicoHost, "/watch/" + nico[1]);
  }
  const yt = s.match(/(?:v=|youtu\.be\/)([0-9A-Za-z_-]{11})/);
  if (yt) {
    const ytHost = ["www", "youtube", "com"].join(".");
    return u(ytHost, "/embed/" + yt[1]);
  }
  return "";
}

function makeVideoCard(it, autoOpen) {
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

  const embed = toEmbedUrl(it.url);
  if (embed) {
    const slot = document.createElement("div");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mini-btn";
    btn.textContent = "▶ プレイヤーを開く";

    function openPlayer() {
      slot.innerHTML = "";
      const f = document.createElement("iframe");
      f.className = "embed-frame";
      f.src = embed;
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
    card.appendChild(btn);
    if (autoOpen) openPlayer();
  }
  return card;
}

function drawVideos(boxId, items, autoOpen) {
  const box = document.getElementById(boxId);
  box.innerHTML = "";
  items.forEach(function (it) {
    box.appendChild(makeVideoCard(it, autoOpen));
  });
}

function drawPosts(items) {
  const box = document.getElementById("posts");
  box.innerHTML = "";
  items.forEach(function (it) {
    const a = document.createElement("a");
    a.className = "card";
    a.href = it.url || "#";
    a.target = "_blank";
    a.rel = "noopener";
    const m = document.createElement("div");
    m.className = "meta";
    m.textContent = [it.date, it.source].filter(Boolean).join(" ・ ");
    a.appendChild(m);
    a.appendChild(document.createTextNode(it.title || ""));
    box.appendChild(a);
  });
}

let allArchive = [];
let activeSrc = "all";

function filteredArchive() {
  const q = document.getElementById("search-input").value.trim().toLowerCase();
  return allArchive.filter(function (it) {
    const srcOk = activeSrc === "all" || it.source === activeSrc;
    const textOk = !q || String(it.title || "").toLowerCase().includes(q);
    return srcOk && textOk;
  });
}

function renderArchive(pick) {
  const list = pick || filteredArchive();
  document.getElementById("archive-count").textContent =
    pick ? "ランダム表示（1件）" : list.length + "件見つかりました";
  drawVideos("archive-list", list, Boolean(pick));
}

document.getElementById("search-input").addEventListener("input", function () {
  renderArchive();
});

document.querySelectorAll(".chip[data-src]").forEach(function (chip) {
  chip.addEventListener("click", function () {
    activeSrc = chip.dataset.src;
    document.querySelectorAll(".chip[data-src]").forEach(function (c) {
      c.classList.toggle("active", c === chip);
    });
    renderArchive();
  });
});

document.getElementById("random-btn").addEventListener("click", function () {
  const pool = filteredArchive();
  if (!pool.length) return;
  const one = pool[Math.floor(Math.random() * pool.length)];
  renderArchive([one]);
});

function renderWip() {
  const box = document.getElementById("wip-list");
  box.innerHTML = "";
  if (!WIP_ITEMS.length) {
    const empty = document.createElement("div");
    empty.className = "meta";
    empty.textContent = "まだ投稿はありません（app.js の WIP_ITEMS に追加できます）";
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

Promise.all([
  fetch("./feed.json?t=" + Date.now()).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
  fetch("./archive.json?t=" + Date.now()).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
]).then(function (res) {
  const feed = res[0] || {};
  const videos = Array.isArray(feed.videos) ? feed.videos : [];
  const posts = Array.isArray(feed.posts) ? feed.posts : [];
  drawVideos("videos", videos, true);
  drawPosts(posts);
  allArchive = Array.isArray(res[1]) && res[1].length ? res[1] : videos;
  renderArchive();
});

renderWip();
