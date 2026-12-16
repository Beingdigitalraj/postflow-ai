import json, os, re, sys, urllib.parse, subprocess, requests

CFG_P = os.path.expanduser("~/postflow-live/config.json")
HIS_P = os.path.expanduser("~/postflow-live/history.json")

def load_j(p, d):
    if os.path.exists(p):
        try:
            return json.load(open(p, encoding="utf-8"))
        except Exception:
            pass
    return d

def save_j(p, o):
    json.dump(o, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

def shield(cap, tags, his, cfg):
    sc = cfg.get("safety_first", {})
    warn = []
    low = f"{cap} {tags}".lower()
    bad = ["100% guarantee", "guaranteed profit", "get rich quick", "free money", "scam", "hack", "लखपति", "गारंटी"]
    hits = [w for w in bad if w in low]
    if hits:
        warn.append("Risky words: " + ", ".join(hits))
    if sc.get("strip_tracking_urls", True):
        cap = re.sub(r"(\?|&)(utm_[^=&\s]+|fbclid|gclid)=[^&\s]+", "", cap)
    tlist = re.findall(r"#\w+", tags)
    mx = sc.get("max_hashtags", 10)
    if len(tlist) > mx:
        tags = " ".join(tlist[:mx])
        warn.append(f"Trimmed tags to {mx}")
    sig = re.sub(r"\s+", " ", cap.strip().lower())[:120]
    if sc.get("duplicate_guard", True) and sig in his:
        warn.append("Duplicate warning: vary wording")
    else:
        his.insert(0, sig)
        save_j(HIS_P, his[:50])
    return cap, tags, ("Safety First Passed" if not warn else " | ".join(warn))

def gen_post(topic, lang, cfg):
    plat = cfg.get("platform", "Instagram Reel & Caption")
    wh = cfg.get("webhook_url", "").strip()
    if wh.startswith("http"):
        try:
            r = requests.post(wh, json={"action": "generate", "topic": topic, "lang": lang, "writeLang": lang, "format": plat, "brand": cfg.get("brand", "Hutu Global")}, timeout=25)
            if r.status_code == 200:
                d = r.json()
                c = d.get("caption") or d.get("post") or ""
                if c or d.get("ok") or d.get("status") == "ok":
                    return {
                        "mode": "Webhook / Apps Script Live AI",
                        "caption": c or f"{topic} — सही दिशा, साफ नियत और लगातार मेहनत से ही असली पहचान बनती है। आज आपका लक्ष्य क्या है? कमेंट में बताएं।",
                        "hashtags": d.get("hashtags") or "#PostFlowAI #HutuGlobal #Reels #Shorts #Creators",
                        "video_prompt": d.get("videoPrompt") or f"9:16 वर्टिकल वीडियो ({plat}): {topic} पर क्लीन विज़ुअल हुक और दमदार संदेश।"
                    }
        except Exception:
            pass
    return {
        "mode": f"Local Smart Engine ({lang})",
        "caption": f"{topic} — सही दिशा, साफ नियत और लगातार मेहनत से ही असली पहचान बनती है। आज आपका लक्ष्य क्या है? कमेंट में बताएं।",
        "hashtags": "#PostFlowAI #HutuGlobal #Reels #Shorts #Creators",
        "video_prompt": f"9:16 वर्टिकल वीडियो ({plat}): {topic} पर क्लीन विज़ुअल हुक और दमदार संदेश।"
    }

def links(topic):
    qt = urllib.parse.quote(topic)
    return {
        "Facebook": f"https://www.facebook.com/sharer/sharer.php?u=https://wolf.dashnexcloud.com&quote={qt}",
        "Telegram": f"https://t.me/share/url?url=https://wolf.dashnexcloud.com&text={qt}",
        "X": f"https://twitter.com/intent/tweet?text={qt}&url=https://wolf.dashnexcloud.com",
        "LinkedIn": "https://www.linkedin.com/sharing/share-offsite/?url=https://wolf.dashnexcloud.com",
        "Instagram / YouTube": "Ready to paste"
    }

def copy_clip(txt):
    try:
        subprocess.run(["termux-clipboard-set"], input=txt.encode("utf-8"), check=True)
        return True
    except Exception:
        return False

def show_buy(cfg):
    b = cfg.get("fastest_buy", {})
    print("\n--- Fastest Buy / Instant Upgrade (Hutu Global) ---")
    print("1) Rs 499 Offer:", b.get("plan_499_upi", "upi://pay?pa=7489705794@ptyes&pn=Hutu%20Global&am=499&cu=INR&tn=Post%20Flow"))
    print("2) Rs 999 Offer:", b.get("plan_999_upi", "upi://pay?pa=7489705794@ptyes&pn=Hutu%20Global&am=999&cu=INR&tn=Post%20Flow"))
    print("3) Support:", b.get("support_email", "hutuglobal@gmail.com"))

if __name__ == "__main__":
    cfg = load_j(CFG_P, {})
    his = load_j(HIS_P, [])
    args = sys.argv[1:]
    if "--buy" in args:
        show_buy(cfg)
        sys.exit(0)
    lang = cfg.get("default_lang", "Hindi")
    if "--lang" in args:
        i = args.index("--lang")
        if i + 1 < len(args):
            lang = args[i + 1]
            del args[i:i+2]
    topic = " ".join(args).strip() or "Consistency in business"
    out = gen_post(topic, lang, cfg)
    cap, tags, st = shield(out["caption"], out["hashtags"], his, cfg)
    copied = copy_clip(f"{cap}\n\n{tags}")
    print(f"\nStatus: Ready in {lang} ({out['mode']}) | {st} | Clip: {'Copied' if copied else 'Manual'}")
    print("\n--- Caption ---\n" + cap)
    print("\n--- Hashtags ---\n" + tags)
    print("\n--- Video Prompt ---\n" + out["video_prompt"])
    print("\n--- Share Links ---")
    for k, v in links(topic).items():
        print(f"- {k}: {v}")
    show_buy(cfg)

