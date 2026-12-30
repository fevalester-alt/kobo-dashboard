#!/usr/bin/env python3
"""
Fetch real-time trending social media topics across 3 categories:
  1. Hong Kong Local Trends (Google Trends HK RSS + RTHK Express Local News)
  2. Global & Tech Social Trends (Bluesky Live Trends + Hacker News Top Stories)
  3. US Stocks Social Buzz (ApeWisdom Reddit r/wallstreetbets & r/stocks mentions)

Detects newly entered Top-3 or sharply surging topics vs previous data/trends.json,
updates data/trends.json, and optionally dispatches real lock-screen push alerts
via ntfy.sh (NTFY_TOPIC) and/or Telegram Bot (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID).
"""

import html
import json
import os
import re
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT_DIR, 'data')
OUT_PATH = os.path.join(DATA_DIR, 'trends.json')
CASHMATE_PATH = os.path.join(DATA_DIR, 'cashmate.json')
DASHBOARD_URL = 'https://fevalester-alt.github.io/kobo-dashboard/#trends'

HKT = timezone(timedelta(hours=8))
SSL_CTX = ssl.create_default_context()
HEADERS = {
    'User-Agent': 'Mozilla/5.0 (compatible; KoboDashboardBot/1.0; +https://fevalester-alt.github.io/kobo-dashboard/)'
}


def http_get(url, timeout=10):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout, context=SSL_CTX) as resp:
        return resp.read()


def clean_text(s):
    if not s:
        return ''
    s = html.unescape(str(s))
    s = re.sub(r'\s+', ' ', s).strip()
    return s


def parse_traffic_num(traffic_str):
    if not traffic_str:
        return 0
    s = traffic_str.upper().replace(',', '').replace('+', '').strip()
    m = re.match(r'^(\d+(?:\.\d+)?)\s*([KM]?)$', s)
    if not m:
        digits = re.sub(r'[^0-9]', '', s)
        return int(digits) if digits else 0
    val = float(m.group(1))
    unit = m.group(2)
    if unit == 'K':
        val *= 1000
    elif unit == 'M':
        val *= 1000000
    return int(val)


def fetch_google_trends_hk(limit=8):
    items = []
    try:
        raw = http_get('https://trends.google.com/trending/rss?geo=HK', timeout=10)
        root = ET.fromstring(raw)
        ns = {'ht': 'https://trends.google.com/trending/rss'}
        for idx, it in enumerate(root.findall('./channel/item')[:limit], start=1):
            title = clean_text(it.findtext('title'))
            if not title:
                continue
            traffic = clean_text(it.findtext('ht:approx_traffic', '', ns)) or '熱搜'
            traffic_num = parse_traffic_num(traffic)
            ni = it.find('ht:news_item', ns)
            summary = ''
            source_name = 'Google Trends HK'
            url = 'https://trends.google.com/trending?geo=HK'
            if ni is not None:
                n_title = clean_text(ni.findtext('ht:news_item_title', '', ns))
                n_src = clean_text(ni.findtext('ht:news_item_source', '', ns))
                n_url = clean_text(ni.findtext('ht:news_item_url', '', ns))
                if n_title:
                    summary = n_title
                if n_src:
                    source_name = 'Google 熱搜 · ' + n_src
                if n_url:
                    url = n_url
            slug = re.sub(r'\s+', '_', title.lower())[:48]
            items.append({
                'id': 'gt-hk:' + slug,
                'cat': 'hk',
                'source': source_name,
                'badge': 'Google 熱搜',
                'rank': idx,
                'title': title,
                'summary': summary,
                'metric': traffic + ' 搜尋',
                'score': traffic_num,
                'surging': idx <= 3 or traffic_num >= 1000,
                'url': url,
            })
    except Exception as exc:
        print(f'[WARN] Google Trends HK failed: {exc}', file=sys.stderr)
    return items


def fetch_rthk_hk(limit=5):
    items = []
    try:
        raw = http_get('https://rthk9.rthk.hk/rthk/news/rss/c_expressnews_clocal.xml', timeout=10)
        root = ET.fromstring(raw)
        for idx, it in enumerate(root.findall('./channel/item')[:limit], start=1):
            title = clean_text(it.findtext('title'))
            link = clean_text(it.findtext('link'))
            pub = clean_text(it.findtext('pubDate'))
            if not title:
                continue
            time_match = re.search(r'(\d{2}:\d{2})', pub)
            t_label = (time_match.group(1) + ' HKT') if time_match else '即時'
            slug = re.sub(r'[^0-9A-Za-z\u4e00-\u9fff]+', '', title)[:32]
            items.append({
                'id': 'rthk:' + slug,
                'cat': 'hk',
                'source': 'RTHK 香港電台',
                'badge': '港聞焦點',
                'rank': idx,
                'title': title,
                'summary': '',
                'metric': t_label,
                'score': 0,
                'surging': False,
                'url': link or 'https://news.rthk.hk/rthk/ch/latest-news.htm',
            })
    except Exception as exc:
        print(f'[WARN] RTHK RSS failed: {exc}', file=sys.stderr)
    return items


def fetch_bluesky_trends(limit=6):
    items = []
    try:
        raw = http_get(
            f'https://public.api.bsky.app/xrpc/app.bsky.unspecced.getTrends?limit={limit}',
            timeout=10,
        )
        data = json.loads(raw.decode('utf-8'))
        for idx, t in enumerate(data.get('trends', [])[:limit], start=1):
            title = clean_text(t.get('displayName') or t.get('topic'))
            if not title:
                continue
            post_count = int(t.get('postCount') or 0)
            status = str(t.get('status') or '')
            cat_tag = str(t.get('category') or 'social')
            link = str(t.get('link') or '')
            full_url = ('https://bsky.app' + link) if link.startswith('/') else (link or 'https://bsky.app')
            tid = str(t.get('topic') or re.sub(r'\s+', '_', title.lower())[:36])
            metric = f'{post_count:,} 帖文' if post_count > 0 else '熱議中'
            items.append({
                'id': 'bsky:' + tid,
                'cat': 'global',
                'source': 'Bluesky · ' + cat_tag,
                'badge': 'Bluesky',
                'rank': idx,
                'title': title,
                'summary': '',
                'metric': metric,
                'score': post_count,
                'surging': status in ('hot', 'saturating') or idx <= 2,
                'url': full_url,
            })
    except Exception as exc:
        print(f'[WARN] Bluesky trends failed: {exc}', file=sys.stderr)
    return items


def fetch_hacker_news(limit=6):
    items = []
    try:
        ids = json.loads(
            http_get('https://hacker-news.firebaseio.com/v0/topstories.json', timeout=10).decode('utf-8')
        )[:limit]
        for idx, story_id in enumerate(ids, start=1):
            try:
                raw = http_get(f'https://hacker-news.firebaseio.com/v0/item/{story_id}.json', timeout=6)
                st = json.loads(raw.decode('utf-8'))
                if not st or not st.get('title'):
                    continue
                score = int(st.get('score') or 0)
                comments = int(st.get('descendants') or 0)
                hn_url = f'https://news.ycombinator.com/item?id={story_id}'
                items.append({
                    'id': f'hn:{story_id}',
                    'cat': 'global',
                    'source': 'Hacker News',
                    'badge': 'HN 科技',
                    'rank': idx,
                    'title': clean_text(st['title']),
                    'summary': '',
                    'metric': f'{score} 分 · {comments} 討論',
                    'score': score,
                    'surging': idx == 1 and score >= 150,
                    'url': st.get('url') or hn_url,
                    'discussUrl': hn_url,
                })
            except Exception:
                continue
    except Exception as exc:
        print(f'[WARN] Hacker News failed: {exc}', file=sys.stderr)
    return items


def fetch_reddit_stocks(limit=8):
    items = []
    try:
        raw = http_get('https://apewisdom.io/api/v1.0/filter/all-stocks/page/1', timeout=10)
        data = json.loads(raw.decode('utf-8'))
        for r in data.get('results', [])[:limit]:
            ticker = clean_text(r.get('ticker'))
            name = clean_text(r.get('name'))
            if not ticker:
                continue
            rank = int(r.get('rank') or 0)
            mentions = int(r.get('mentions') or 0)
            upvotes = int(r.get('upvotes') or 0)
            rank_24h = int(r.get('rank_24h_ago') or rank)
            mentions_24h = int(r.get('mentions_24h_ago') or 0)
            rank_delta = rank_24h - rank
            if mentions_24h > 0:
                surge_pct = round(((mentions - mentions_24h) / mentions_24h) * 100)
            else:
                surge_pct = 100 if mentions >= 20 else 0

            is_surging = (
                rank <= 3
                or (rank_delta >= 10 and mentions >= 15)
                or (surge_pct >= 150 and mentions >= 20)
            )
            delta_txt = f'▲ 升 {rank_delta} 位' if rank_delta > 0 else (f'▼ 跌 {abs(rank_delta)} 位' if rank_delta < 0 else '持平')
            pct_txt = f'+{surge_pct}%' if surge_pct >= 0 else f'{surge_pct}%'
            items.append({
                'id': f'wsb:{ticker}',
                'cat': 'finance',
                'source': 'Reddit 美股熱議',
                'badge': 'WSB / Stocks',
                'rank': rank,
                'ticker': ticker,
                'title': f'{ticker} · {name}',
                'name': name,
                'summary': f'24H 排名 {delta_txt}（討論度 {pct_txt}）',
                'metric': f'{mentions} 提及 · {upvotes} 讚',
                'mentions': mentions,
                'upvotes': upvotes,
                'rankDelta': rank_delta,
                'surgePct': surge_pct,
                'score': mentions,
                'surging': is_surging,
                'url': f'https://finance.yahoo.com/quote/{urllib.parse.quote(ticker)}',
            })
    except Exception as exc:
        print(f'[WARN] ApeWisdom Reddit stocks failed: {exc}', file=sys.stderr)
    return items


def load_previous():
    if not os.path.exists(OUT_PATH):
        return {'sentIds': [], 'alerts': [], 'categories': {}}
    try:
        with open(OUT_PATH, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return {'sentIds': [], 'alerts': [], 'categories': {}}


def pick_breaking_alerts(hk_items, global_items, finance_items, sent_ids_set, now_hkt):
    candidates = []

    # 1. HK Google Trends Top 3
    for it in hk_items:
        if it['id'].startswith('gt-hk:') and it['rank'] <= 3 and it['id'] not in sent_ids_set:
            candidates.append((100 - it['rank'], '香港熱搜 Top ' + str(it['rank']), it))

    # 2. Reddit US Stocks surging or Top 2
    for it in finance_items:
        if it['id'] in sent_ids_set:
            continue
        if it.get('rankDelta', 0) >= 15 and it.get('mentions', 0) >= 20:
            tag = f"美股討論急升 ▲{it['rankDelta']}位"
            candidates.append((95, tag, it))
        elif it['rank'] <= 2 and it.get('surgePct', 0) >= 40:
            tag = f"美股熱議 #{it['rank']} (+{it['surgePct']}%)"
            candidates.append((90, tag, it))

    # 3. Bluesky Top 2 hot/saturating
    for it in global_items:
        if it['id'] in sent_ids_set:
            continue
        if it['id'].startswith('bsky:') and it.get('surging') and it['rank'] <= 2:
            candidates.append((85 - it['rank'], 'Bluesky 全球熱話', it))
        elif it['id'].startswith('hn:') and it.get('surging'):
            candidates.append((80, 'HN 科技頭條', it))

    candidates.sort(key=lambda x: x[0], reverse=True)
    selected = []
    seen_cats = set()
    # First pass: pick highest priority alert from each distinct category for balance
    for cand in candidates:
        if len(selected) >= 3:
            break
        cat = cand[2]['cat']
        if cat not in seen_cats:
            selected.append(cand)
            seen_cats.add(cat)
    # Second pass: fill up to 3 with remaining highest-priority candidates
    if len(selected) < 3:
        picked_ids = {c[2]['id'] for c in selected}
        for cand in candidates:
            if len(selected) >= 3:
                break
            if cand[2]['id'] not in picked_ids:
                selected.append(cand)
                picked_ids.add(cand[2]['id'])

    picked = []
    time_str = now_hkt.strftime('%H:%M HKT')
    date_str = now_hkt.strftime('%m/%d %H:%M')

    for _, reason, it in selected:
        picked.append({
            'id': it['id'],
            'cat': it['cat'],
            'reason': reason,
            'source': it['badge'],
            'title': it['title'],
            'summary': it.get('summary', ''),
            'metric': it.get('metric', ''),
            'ticker': it.get('ticker', ''),
            'url': it.get('url', DASHBOARD_URL),
            'time': time_str,
            'timestamp': date_str,
        })
    return picked


def send_ntfy_push(alerts, topic):
    if not topic or not alerts:
        return False
    lines = []
    for a in alerts:
        line = f"[{a['reason']}] {a['title']}"
        if a.get('metric'):
            line += f" ({a['metric']})"
        lines.append(line)
    payload = json.dumps({
        'topic': topic.strip(),
        'title': '實時社交熱話推送 · Kobo Dashboard',
        'message': '\n'.join(lines),
        'tags': ['fire', 'loudspeaker'],
        'priority': 3,
        'click': DASHBOARD_URL,
    }).encode('utf-8')
    req = urllib.request.Request(
        'https://ntfy.sh',
        data=payload,
        method='POST',
        headers={'Content-Type': 'application/json; charset=utf-8'},
    )
    try:
        with urllib.request.urlopen(req, timeout=10, context=SSL_CTX) as resp:
            print(f'[PUSH] ntfy.sh sent -> HTTP {resp.status}')
            return True
    except Exception as exc:
        print(f'[WARN] ntfy.sh push failed: {exc}', file=sys.stderr)
        return False


def send_telegram_push(alerts, bot_token, chat_id):
    if not bot_token or not chat_id or not alerts:
        return False
    lines = ['🔥 *實時社交熱話推送*']
    for a in alerts:
        metric = f" ({a['metric']})" if a.get('metric') else ''
        lines.append(f"• *[{a['reason']}]* {a['title']}{metric}")
    lines.append(f'\n👉 開啟 Dashboard：{DASHBOARD_URL}')
    payload = json.dumps({
        'chat_id': chat_id.strip(),
        'text': '\n'.join(lines),
        'parse_mode': 'Markdown',
        'disable_web_page_preview': True,
    }).encode('utf-8')
    url = f'https://api.telegram.org/bot{bot_token.strip()}/sendMessage'
    req = urllib.request.Request(
        url,
        data=payload,
        method='POST',
        headers={'Content-Type': 'application/json; charset=utf-8'},
    )
    try:
        with urllib.request.urlopen(req, timeout=10, context=SSL_CTX) as resp:
            print(f'[PUSH] Telegram sent -> HTTP {resp.status}')
            return True
    except Exception as exc:
        print(f'[WARN] Telegram push failed: {exc}', file=sys.stderr)
        return False


def fetch_cashmate_articles(limit=30):
    items = []
    non_tickers = {'AI', 'IPO', 'ETF', 'GDP', 'CPI', 'FED', 'USD', 'HKD', 'GBP', 'JPY', 'EUR', 'PCE', 'FOMC', 'USA', 'HK', 'UK'}
    try:
        raw = http_get('https://www.cashmate.hk/rss.xml', timeout=12)
        root = ET.fromstring(raw)
        for it in root.findall('./channel/item'):
            title = clean_text(it.findtext('title'))
            link = clean_text(it.findtext('link'))
            desc = clean_text(it.findtext('description'))
            pub_raw = clean_text(it.findtext('pubDate'))
            if not title or not link:
                continue

            cats = [clean_text(c.text) for c in it.findall('category') if c.text and clean_text(c.text)]
            primary = cats[0] if cats else '深度研究'
            # Keep finance research & weekly reports (cashmate.hk/finance + weekly)
            if primary not in ('深度研究', '美股週報', '知識庫', '宏觀分析'):
                continue

            topics = []
            tickers = []
            for c in cats[1:]:
                if re.match(r'^[A-Z]{1,5}(?:\.[A-Z])?$', c) and c not in non_tickers:
                    if c not in tickers:
                        tickers.append(c)
                else:
                    if c not in topics:
                        topics.append(c)

            date_label = ''
            short_date = ''
            if pub_raw:
                try:
                    dt = parsedate_to_datetime(pub_raw).astimezone(HKT)
                    date_label = dt.strftime('%Y年%m月%d日')
                    short_date = dt.strftime('%m/%d')
                except Exception:
                    date_label = pub_raw[:16]
                    short_date = date_label

            # Split main title & subtitle if pipe separator exists
            main_title = title
            subtitle = ''
            if '｜' in title:
                parts = title.split('｜', 1)
                main_title = parts[0].strip()
                subtitle = parts[1].strip()

            items.append({
                'id': link.rstrip('/').split('/')[-1],
                'title': main_title,
                'subtitle': subtitle,
                'fullTitle': title,
                'summary': desc,
                'section': primary,
                'topics': topics[:4],
                'tickers': tickers[:5],
                'dateLabel': date_label,
                'shortDate': short_date,
                'url': link,
            })
            if len(items) >= limit:
                break
    except Exception as exc:
        print(f'[WARN] CashMate RSS failed: {exc}', file=sys.stderr)
    return items


def save_cashmate_snapshot(now_hkt):
    articles = fetch_cashmate_articles(limit=30)
    if not articles and os.path.exists(CASHMATE_PATH):
        print('[WARN] Keeping existing cashmate.json snapshot', file=sys.stderr)
        return
    payload = {
        'updatedAt': now_hkt.isoformat(timespec='seconds'),
        'updatedLabel': now_hkt.strftime('%m月%d日 %H:%M HKT'),
        'source': 'cashmate.hk',
        'sourceUrl': 'https://www.cashmate.hk/finance',
        'count': len(articles),
        'articles': articles,
    }
    with open(CASHMATE_PATH, 'w', encoding='utf-8') as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f'[OK] Saved {CASHMATE_PATH}: Articles={len(articles)}')


def main():
    os.makedirs(DATA_DIR, exist_ok=True)
    now_hkt = datetime.now(HKT)
    prev = load_previous()

    gt_hk = fetch_google_trends_hk(limit=8)
    rthk_hk = fetch_rthk_hk(limit=5)
    hk_items = gt_hk + rthk_hk

    bsky_items = fetch_bluesky_trends(limit=6)
    hn_items = fetch_hacker_news(limit=6)
    global_items = bsky_items + hn_items

    finance_items = fetch_reddit_stocks(limit=8)

    # Preserve previous data for any category that temporarily failed completely
    prev_cats = prev.get('categories', {})
    if not hk_items and prev_cats.get('hk'):
        hk_items = prev_cats['hk']
    if not global_items and prev_cats.get('global'):
        global_items = prev_cats['global']
    if not finance_items and prev_cats.get('finance'):
        finance_items = prev_cats['finance']

    prev_sent = list(prev.get('sentIds') or [])
    sent_set = set(prev_sent)
    new_alerts = pick_breaking_alerts(hk_items, global_items, finance_items, sent_set, now_hkt)

    force_push = os.environ.get('FORCE_PUSH', '').strip().lower() in ('1', 'true', 'yes')
    alerts_to_push = list(new_alerts)
    if force_push and not alerts_to_push:
        # Pick current top 2 across categories for manual test push
        fallback_items = (hk_items[:1] + finance_items[:1] + global_items[:1])[:2]
        for it in fallback_items:
            alerts_to_push.append({
                'id': it['id'],
                'cat': it['cat'],
                'reason': '手動測試推送',
                'source': it['badge'],
                'title': it['title'],
                'summary': it.get('summary', ''),
                'metric': it.get('metric', ''),
                'ticker': it.get('ticker', ''),
                'url': it.get('url', DASHBOARD_URL),
                'time': now_hkt.strftime('%H:%M HKT'),
                'timestamp': now_hkt.strftime('%m/%d %H:%M'),
            })

    # Merge alert history (newest first, keep last 12)
    merged_alerts = new_alerts + [
        a for a in (prev.get('alerts') or [])
        if a.get('id') not in {na['id'] for na in new_alerts}
    ]
    merged_alerts = merged_alerts[:12]

    for na in new_alerts:
        if na['id'] not in sent_set:
            prev_sent.append(na['id'])
            sent_set.add(na['id'])
    prev_sent = prev_sent[-150:]

    ntfy_topic = os.environ.get('NTFY_TOPIC', '').strip()
    tg_token = os.environ.get('TELEGRAM_BOT_TOKEN', '').strip()
    tg_chat = os.environ.get('TELEGRAM_CHAT_ID', '').strip()

    push_sent = False
    if alerts_to_push:
        if ntfy_topic:
            push_sent = send_ntfy_push(alerts_to_push, ntfy_topic) or push_sent
        if tg_token and tg_chat:
            push_sent = send_telegram_push(alerts_to_push, tg_token, tg_chat) or push_sent

    payload = {
        'updatedAt': now_hkt.isoformat(timespec='seconds'),
        'updatedLabel': now_hkt.strftime('%m月%d日 %H:%M HKT'),
        'counts': {
            'hk': len(hk_items),
            'global': len(global_items),
            'finance': len(finance_items),
            'alerts': len(merged_alerts),
        },
        'alerts': merged_alerts,
        'sentIds': prev_sent,
        'categories': {
            'hk': hk_items,
            'global': global_items,
            'finance': finance_items,
        },
    }

    with open(OUT_PATH, 'w', encoding='utf-8') as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    print(
        f"[OK] Saved {OUT_PATH}: HK={len(hk_items)}, Global={len(global_items)}, "
        f"Finance={len(finance_items)}, NewAlerts={len(new_alerts)}, PushSent={push_sent}"
    )

    save_cashmate_snapshot(now_hkt)


if __name__ == '__main__':
    main()
