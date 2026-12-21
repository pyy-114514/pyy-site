import json, re, subprocess, urllib.request, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
errors = []

def u(scheme, parts, path=""):
    return scheme + "://" + ".".join(parts) + path

def get_text(url, headers=None):
    h = dict(UA)
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, headers=h)
    with urllib.request.urlopen(req, timeout=20) as res:
        return res.read().decode("utf-8", errors="replace")

def ymd(raw):
    s = (raw or "").strip()
    if len(s) >= 10 and s[4] == "-" and s[7] == "-":
        return s[:10]
    if len(s) == 8 and s.isdigit():
        return f"{s[:4]}-{s[4:6]}-{s[6:8]}"
    try:
        return parsedate_to_datetime(s).strftime("%Y-%m-%d")
    except Exception:
        return ""

nico_all = []
try:
    for page in range(1, 20):
        nico_url = u(
            "https",
            ["nvapi", "nicovideo", "jp"],
            f"/v3/users/134011765/videos?sortKey=registeredAt&sortOrder=desc&pageSize=100&page={page}",
        )
        data = json.loads(
            get_text(nico_url, {"X-Frontend-Id": "6", "X-Frontend-Version": "0"})
        )
        rows = data.get("data", {}).get("items", [])
        if not rows:
            break
        for row in rows:
            ess = row.get("essential", row)
            vid = ess.get("id", "")
            if vid:
                nico_all.append({
                    "source": "ニコニコ",
                    "date": ymd(ess.get("registeredAt", "")),
                    "title": ess.get("title", ""),
                    "url": u("https", ["www", "nicovideo", "jp"], "/watch/" + vid),
                })
except Exception as ex:
    errors.append("nico: " + repr(ex))

yt_id = ""
yt_rss = []
try:
    html = get_text(u("https", ["www", "youtube", "com"], "/@poyoyo-mad"))
    m = re.search(r'"externalId":"(UC[0-9A-Za-z_-]{20,})"', html)
    if not m:
        m = re.search(r"channel_id=(UC[0-9A-Za-z_-]{20,})", html)
    if m:
        yt_id = m.group(1)
        rss = get_text(
            u("https", ["www", "youtube", "com"], "/feeds/videos.xml?channel_id=" + yt_id)
        )
        root = ET.fromstring(rss)
        ns = {
            "a": u("http", ["www", "w3", "org"], "/2005/Atom"),
            "yt": u("http", ["www", "youtube", "com"], "/xml/schemas/2015"),
        }
        for e in root.findall("a:entry", ns):
            vid = e.findtext("yt:videoId", "", ns)
            if vid:
                yt_rss.append({
                    "source": "YouTube",
                    "date": ymd(e.findtext("a:published", "", ns)),
                    "title": e.findtext("a:title", "", ns),
                    "url": u("https", ["www", "youtube", "com"], "/watch?v=" + vid),
                })
except Exception as ex:
    errors.append("yt_rss: " + repr(ex))

yt_all = []
try:
    yt_target = (
        u("https", ["www", "youtube", "com"], "/playlist?list=UU" + yt_id[2:])
        if yt_id.startswith("UC")
        else u("https", ["www", "youtube", "com"], "/@poyoyo-mad/videos")
    )
    proc = subprocess.run(
        ["yt-dlp", "--flat-playlist", "--dump-single-json", yt_target],
        capture_output=True,
        text=True,
        timeout=90,
    )
    if proc.returncode == 0 and proc.stdout:
        yt_data = json.loads(proc.stdout)
        for e in yt_data.get("entries") or []:
            vid = e.get("id") or ""
            if vid:
                yt_all.append({
                    "source": "YouTube",
                    "date": ymd(e.get("upload_date") or ""),
                    "title": e.get("title") or "",
                    "url": u("https", ["www", "youtube", "com"], "/watch?v=" + vid),
                })
    else:
        errors.append("yt_dlp_rc: " + str(proc.returncode) + " " + (proc.stderr or "")[:200])
except Exception as ex:
    errors.append("yt_dlp: " + repr(ex))

rss_dates = {x["url"]: x["date"] for x in yt_rss if x.get("date")}
for item in yt_all:
    if not item["date"] and item["url"] in rss_dates:
        item["date"] = rss_dates[item["url"]]

yt_merged = yt_all if yt_all else yt_rss

note_all = []
try:
    for page in range(1, 10):
        api_url = u(
            "https",
            ["note", "com"],
            f"/api/v2/creators/pyy_poyoyo/contents?kind=note&page={page}",
        )
        d = json.loads(get_text(api_url))
        contents = d.get("data", {}).get("contents", [])
        if not contents:
            break
        for c in contents:
            key = c.get("key") or ""
            if key:
                note_all.append({
                    "source": "note",
                    "date": ymd(c.get("publishAt") or ""),
                    "title": c.get("name") or "",
                    "url": u("https", ["note", "com"], "/pyy_poyoyo/n/" + key),
                })
        if d.get("data", {}).get("isLastPage"):
            break
except Exception as ex:
    errors.append("note_api: " + repr(ex))

if not note_all:
    try:
        root = ET.fromstring(get_text(u("https", ["note", "com"], "/pyy_poyoyo/rss")))
        for it in root.findall("./channel/item"):
            note_all.append({
                "source": "note",
                "date": ymd(it.findtext("pubDate", "")),
                "title": it.findtext("title", ""),
                "url": it.findtext("link", ""),
            })
    except Exception as ex:
        errors.append("note_rss: " + repr(ex))

allowed = {"ニコニコ", "YouTube", "note"}
archive = [x for x in (nico_all + yt_merged + note_all) if x.get("source") in allowed]
archive.sort(key=lambda x: x.get("date", ""), reverse=True)

latest = sorted(
    nico_all[:5] + yt_merged[:5] + note_all[:5],
    key=lambda x: x.get("date", ""),
    reverse=True,
)[:10]

with open("feed.json", "w", encoding="utf-8") as f:
    json.dump(
        {"latest": latest, "errors": errors},
        f,
        ensure_ascii=False,
        indent=2,
    )

with open("archive.json", "w", encoding="utf-8") as f:
    json.dump(archive, f, ensure_ascii=False, indent=2)
