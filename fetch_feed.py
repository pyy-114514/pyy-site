<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ぽよよのサイト</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="site-header">
    <img class="site-icon" src="icon.jpg" alt="ぽよよ" onerror="this.style.display='none'">
    <div class="logo-wrap">
      <img
        class="site-logo"
        src="logo.png"
        alt="ぽよよのサイト"
        onerror="this.style.display='none'; document.getElementById('logo-text').style.display='block';"
      >
      <span id="logo-text" class="logo-text" style="display:none;">ぽよよのサイト</span>
    </div>
    <button type="button" id="menu-btn" class="menu-btn" aria-label="メニュー">≡</button>
  </header>

  <div id="drawer-bg" class="drawer-bg" hidden></div>
  <nav id="drawer" class="drawer" hidden aria-label="サイトメニュー">
    <div class="drawer-head">
      <span>メニュー</span>
      <button type="button" id="menu-close" class="close-btn" aria-label="閉じる">×</button>
    </div>
    <button type="button" class="nav-item" data-view="home">トップ</button>
    <button type="button" class="nav-item" data-view="archive">過去作検索</button>
    <button type="button" class="nav-item" data-view="wip">没動画・没音声・進捗</button>
  </nav>

  <main class="container">
    <section id="view-home">
      <h2 class="heading">主な活動リンク</h2>
      <nav id="links" class="links"></nav>

      <h2 class="col-title">最新投稿</h2>
      <div id="latest-list" class="box"></div>
    </section>

    <section id="view-archive" hidden>
      <h2 class="heading">過去作検索</h2>
      <div class="box">
        <input id="search-input" class="search-input" type="search" placeholder="タイトルで検索...">
        <div class="filter-row">
          <button type="button" class="chip active" data-src="all">すべて</button>
          <button type="button" class="chip" data-src="ニコニコ">ニコニコ</button>
          <button type="button" class="chip" data-src="YouTube">YouTube</button>
          <button type="button" class="chip" data-src="note">note</button>
          <button type="button" id="random-btn" class="chip random">ランダム1件</button>
        </div>
        <div id="archive-count" class="meta"></div>
        <div id="archive-list" class="stack"></div>
      </div>
    </section>

    <section id="view-wip" hidden>
      <h2 class="heading">没動画・没音声・進捗</h2>
      <div id="wip-list" class="box"></div>
    </section>
  </main>

  <script>
    window.addEventListener("error", function (e) {
      document.body.insertAdjacentHTML(
        "afterbegin",
        "<pre style='background:#fee;color:#900;padding:8px;white-space:pre-wrap;font-size:12px'>JS ERR: " +
          e.message + " (" + e.lineno + "行目)</pre>"
      );
    });
  </script>
  <script src="app.js?v=3"></script>
</body>
</html>
