import json, re, urllib.request, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
errors = []


def u(scheme, host, path=""):
    return scheme + "://" + host + path


def get_text(url, headers=None):
    h = dict(UA)
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, headers=h)
    with urllib.request.urlopen(req, timeout=20) as res:
        return res.read().decode("utf-8", errors="replace")


def post_json(url, payload):
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={
            "User-Agent": UA["User-Agent"],
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as res:
        return json.loads(res.read().decode("utf-8"))


def ymd(raw):
    s = (raw or "").strip()
    if len(s) >= 10 and s[4] == "-" and s[7] == "-":
        return s[:10]
    try:
        return parsedate_to_datetime(s).strftime("%Y-%m-%d")
    except Exception:
        return ""


videos = []
try:
    html = get_text(u("https", "www.youtube.com", "/@poyoyo-mad"))
    m = re.search(r'"externalId":"(UC[0-9A-Za-z_-]{20,})"', html)
    if not m:
        m = re.search(r"channel_id=(UC[0-9A-Za-z_-]{20,})", html)
    if m:
        yt_id = m.group(1)
        rss = get_text(
            u("https", "www.youtube.com", "/feeds/videos.xml?channel_id=" + yt_id)
        )
        root = ET.fromstring(rss)
        ns = {
            "a": u("http", "www.w3.org", "/2005/Atom"),
            "yt": u("http", "www.youtube.com", "/xml/schemas/2015"),
        }
        for e in root.findall("a:entry", ns)[:6]:
            vid = e.findtext("yt:videoId", "", ns)
            if vid:
                videos.append({
                    "source": "YouTube",
                    "date": ymd(e.findtext("a:published", "", ns)),
                    "title": e.findtext("a:title", "", ns),
                    "url": u("https", "www.youtube.com", "/watch?v=" + vid),
                })
    else:
        errors.append("youtube: channel_id not found")
except Exception as ex:
    errors.append("youtube: " + repr(ex))

try:
    nico_url = u(
        "https",
        "nvapi.nicovideo.jp",
        "/v3/users/134011765/videos?sortKey=registeredAt&sortOrder=desc&pageSize=6&page=1",
    )
    data = json.loads(
        get_text(nico_url, {"X-Frontend-Id": "6", "X-Frontend-Version": "0"})
    )
    for row in data.get("data", {}).get("items", []):
        ess = row.get("essential", row)
        vid = ess.get("id", "")
        if vid:
            videos.append({
                "source": "ニコニコ",
                "date": ymd(ess.get("registeredAt", "")),
                "title": ess.get("title", ""),
                "url": u("https", "www.nicovideo.jp", "/watch/" + vid),
            })
except Exception as ex:
    errors.append("nico: " + repr(ex))

posts = []
try:
    user_info = post_json(
        u("https", "otomad.site", "/api/users/show"),
        {"username": "PYY"},
    )
    notes = post_json(
        u("https", "otomad.site", "/api/users/notes"),
        {"userId": user_info["id"], "limit": 6, "includeReplies": False},
    )
    for n in notes:
        raw_txt = (n.get("text") or "").strip()
        txt = raw_txt.splitlines()[0][:60] if raw_txt else "（画像・メディア投稿）"
        posts.append({
            "source": "オトマッド・サイト",
            "date": ymd(n.get("createdAt", "")),
            "title": txt,
            "url": u("https", "otomad.site", "/notes/" + n["id"]),
        })
except Exception as ex:
    errors.append("otomad: " + repr(ex))

try:
    root = ET.fromstring(get_text(u("https", "note.com", "/pyy_poyoyo/rss")))
    for it in root.findall("./channel/item")[:6]:
        posts.append({
            "source": "note",
            "date": ymd(it.findtext("pubDate", "")),
            "title": it.findtext("title", ""),
            "url": it.findtext("link", ""),
        })
except Exception as ex:
    errors.append("note: " + repr(ex))

videos.sort(key=lambda x: x.get("date", ""), reverse=True)
posts.sort(key=lambda x: x.get("date", ""), reverse=True)
with open("feed.json", "w", encoding="utf-8") as f:
    json.dump(
        {"videos": videos[:6], "posts": posts[:8], "errors": errors},
        f,
        ensure_ascii=False,
        indent=2,
    )
