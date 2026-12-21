import json, os, urllib.request, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

UA = {"User-Agent": "Mozilla/5.0"}

def get_text(url, headers=None):
    req = urllib.request.Request(url, headers=headers or UA)
    with urllib.request.urlopen(req, timeout=20) as res:
        return res.read().decode("utf-8", errors="replace")

def post_json(url, payload):
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"User-Agent": "Mozilla/5.0", "Content-Type": "application/json"},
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
yt_id = os.environ.get("YOUTUBE_CHANNEL_ID", "").strip()
if yt_id:
    try:
        rss_url = "https://youtube.com" + yt_id
        root = ET.fromstring(get_text(rss_url))
        ns = {
            "a": "http://w3.org",
            "yt": "http://youtube.com",
        }
        for e in root.findall("a:entry", ns)[:6]:
            vid = e.findtext("yt:videoId", "", ns)
            if vid:
                videos.append({
                    "source": "YouTube",
                    "date": ymd(e.findtext("a:published", "", ns)),
                    "title": e.findtext("a:title", "", ns),
                    "url": "https://youtube.com" + vid,
                })
    except Exception as ex:
        print("YouTube skip:", ex)

nico_id = os.environ.get("NICO_USER_ID", "").strip()
if nico_id:
    try:
        url = (
            "https://nicovideo.jp"
            + nico_id
            + "/videos?sortKey=registeredAt&sortOrder=desc&pageSize=6&page=1"
        )
        headers = {
            "User-Agent": "Mozilla/5.0",
            "X-Frontend-Id": "6",
            "X-Frontend-Version": "0",
        }
        data = json.loads(get_text(url, headers))
        for row in data.get("data", {}).get("items", []):
            ess = row.get("essential", row)
            vid = ess.get("id", "")
            if vid:
                videos.append({
                    "source": "ニコニコ",
                    "date": ymd(ess.get("registeredAt", "")),
                    "title": ess.get("title", ""),
                    "url": "https://nicovideo.jp" + vid,
                })
    except Exception as ex:
        print("Nico skip:", ex)

posts = []
oto_user = os.environ.get("OTOMAD_USER", "").strip()
if oto_user:
    try:
        u = post_json("https://otomad.site", {"username": oto_user})
        notes = post_json(
            "https://otomad.site",
            {"userId": u["id"], "limit": 6, "includeReplies": False},
        )
        for n in notes:
            raw_txt = (n.get("text") or "").strip()
            txt = raw_txt.splitlines()[0][:60] if raw_txt else "（画像・メディア投稿）"
            posts.append({
                "source": "オトマッド・サイト",
                "date": ymd(n.get("createdAt", "")),
                "title": txt,
                "url": "https://otomad.site" + n["id"],
            })
    except Exception as ex:
        print("otomad skip:", ex)

note_user = os.environ.get("NOTE_USER", "").strip()
if note_user:
    try:
        root = ET.fromstring(get_text("https://note.com" + note_user + "/rss"))
        for it in root.findall("./channel/item")[:6]:
            posts.append({
                "source": "note",
                "date": ymd(it.findtext("pubDate", "")),
                "title": it.findtext("title", ""),
                "url": it.findtext("link", ""),
            })
    except Exception as ex:
        print("note skip:", ex)

videos.sort(key=lambda x: x.get("date", ""), reverse=True)
posts.sort(key=lambda x: x.get("date", ""), reverse=True)
with open("feed.json", "w", encoding="utf-8") as f:
    json.dump({"videos": videos[:6], "posts": posts[:8]}, f, ensure_ascii=False, indent=2)
