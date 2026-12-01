"""Reel teardown as one background job, for the Composio sandbox notebook.

Why this exists: stepping through a teardown call by call makes the user approve
every call. This does the whole thing in two approvals: start, then collect.

How to run it
  Call 1 (COMPOSIO_REMOTE_WORKBENCH): paste this whole file with URLS filled in.
          It starts a background job and returns at once.
  Call 2, about a minute later (same tool):
          print(open('/tmp/teardown/report.txt').read())
          If the last line is not DONE, wait and read it once more.

Cost: about half a US cent per reel from the Composio wallet
(one post, one transcript, up to three pages of the account's posts).

What it reads: the post's numbers and caption, the transcript, the account's
recent posts for its own median, on-screen text by OCR, and motion and cuts by
frame difference. It does not look at the frames, so it cannot describe layout,
colour or faces. Say so in the write-up.
"""

URLS = []  # public reel links. Tracking parameters are stripped before use.

import datetime
import json
import os
import re
import shutil
import statistics
import subprocess
import sys
import threading
import urllib.request
from concurrent.futures import ThreadPoolExecutor

WORK = '/tmp/teardown'
REPORT = os.path.join(WORK, 'report.txt')
POST = 'SCRAPECREATORS_GET_INSTAGRAM_POST'
TRANSCRIPT = 'SCRAPECREATORS_GET_INSTAGRAM_MEDIA_TRANSCRIPT'
ACCOUNT = 'SCRAPECREATORS_LIST_INSTAGRAM_USER_POSTS'


def clean_url(url):
    """Return (clean link, shortcode). Drops every query parameter."""
    m = re.search(r'instagram\.com/(?:[^/]+/)?(?:reel|reels|p|tv)/([A-Za-z0-9_-]+)', url)
    if not m:
        raise ValueError('not an Instagram post link: ' + url[:60])
    return 'https://www.instagram.com/reel/%s/' % m.group(1), m.group(1)


def find_key(obj, key):
    """First value stored under `key`, anywhere in a nested response."""
    if isinstance(obj, dict):
        if key in obj and obj[key] is not None:
            return obj[key]
        for v in obj.values():
            r = find_key(v, key)
            if r is not None:
                return r
    elif isinstance(obj, list):
        for v in obj:
            r = find_key(v, key)
            if r is not None:
                return r
    return None


def plays_of(post):
    return post.get('play_count') or post.get('ig_play_count') or 0


def caption_of(post):
    c = post.get('caption')
    if isinstance(c, dict):
        return c.get('text') or ''
    return c or ''


def scrape(url, call):
    """Post, transcript and the account's recent posts. `call` is run_composio_tool."""
    out = {'url': url, 'errors': []}
    res, err = call(POST, {'url': url, 'trim': True, 'include_play_count': True})
    if err:
        out['errors'].append('post: ' + str(err)[:120])
    media = find_key(res, 'xdt_shortcode_media') or {}
    owner = media.get('owner') or {}
    out.update(
        handle=owner.get('username'),
        posted=media.get('taken_at_timestamp'),
        duration=media.get('video_duration'),
        plays=media.get('video_play_count') or media.get('video_view_count'),
        likes=find_key(media.get('edge_media_preview_like'), 'count'),
        comments=find_key(media.get('edge_media_to_parent_comment'), 'count'),
        caption=find_key(media.get('edge_media_to_caption'), 'text') or '',
        video_url=media.get('video_url'),
        paid_partnership=media.get('is_paid_partnership'),
    )
    res, err = call(TRANSCRIPT, {'url': url})
    if err:
        out['errors'].append('transcript: ' + str(err)[:120])
    tr = find_key(res, 'transcripts') or []
    out['transcript'] = ' '.join((t.get('text') or '') for t in tr if isinstance(t, dict)).strip()

    posts, followers, cursor = [], None, None
    if out['handle']:
        for _ in range(3):
            args = {'handle': out['handle'], 'trim': True}
            if cursor:
                args['next_cursor'] = cursor
            res, err = call(ACCOUNT, args)
            if err:
                out['errors'].append('account: ' + str(err)[:120])
                break
            data = (res or {}).get('data') or {}
            posts += data.get('items') or []
            followers = followers or (data.get('user') or {}).get('follower_count')
            cursor = data.get('next_cursor')
            if not cursor:
                break
    out['followers'] = followers
    out['account'] = [
        {'code': p.get('code'), 'plays': plays_of(p), 'likes': p.get('like_count'),
         'comments': p.get('comment_count'), 'taken_at': p.get('taken_at'),
         'duration': p.get('video_duration'), 'caption': caption_of(p)[:80]}
        for p in posts
    ]
    return out


def ffmpeg_path():
    exe = shutil.which('ffmpeg')
    if exe:
        return exe
    try:
        import imageio_ffmpeg
    except ImportError:
        subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'imageio-ffmpeg'],
                       capture_output=True)
        import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def download(video_url, path):
    req = urllib.request.Request(video_url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=60) as r, open(path, 'wb') as f:
        shutil.copyfileobj(r, f)


def motion(ff, video):
    """Frame to frame difference on a small grey copy, streamed so memory stays low."""
    import numpy as np
    w, h, fps = 90, 160, 30
    p = subprocess.Popen(
        [ff, '-nostdin', '-loglevel', 'error', '-i', video, '-vf',
         'fps=%d,scale=%d:%d,format=gray' % (fps, w, h), '-f', 'rawvideo', '-'],
        stdout=subprocess.PIPE)
    prev, diffs, first_luma = None, [], None
    while True:
        buf = p.stdout.read(w * h)
        if len(buf) < w * h:
            break
        a = np.frombuffer(buf, dtype=np.uint8).astype(np.int16)
        if prev is None:
            first_luma = float(a.mean())
        else:
            diffs.append(float(np.abs(a - prev).mean()))
        prev = a
    p.wait()
    cuts = []
    for k, x in enumerate(diffs):
        t = (k + 1) / fps
        if x > 22 and (not cuts or t - cuts[-1] > 0.3):
            cuts.append(round(t, 1))
    still = [k // fps for k in range(0, max(len(diffs) - fps, 0), fps)
             if sum(diffs[k:k + fps]) / fps < 0.15]
    step = fps // 4
    quarter = [round(sum(diffs[i:i + step]) / max(len(diffs[i:i + step]), 1), 1)
               for i in range(0, min(len(diffs), 3 * fps), step)]
    return {'seconds': round((len(diffs) + 1) / fps, 1), 'frame0_luma': first_luma,
            'first3s_motion': quarter, 'cuts': cuts, 'still_seconds': still,
            'mean_motion': round(sum(diffs) / max(len(diffs), 1), 2)}


def tidy(text):
    text = re.sub(r"[^A-Za-z0-9$£%@#&'.,:!?/+\- ]", ' ', text)
    words = [w for w in text.split() if len(w) > 2 or w.isdigit() or w.lower() in
             ('a', 'i', 'an', 'at', 'be', 'by', 'do', 'go', 'if', 'in', 'is', 'it', 'me',
              'my', 'no', 'of', 'on', 'or', 'so', 'to', 'up', 'us', 'we', '$0', '£0')]
    return ' '.join(words)


def ocr_frames(ff, video, folder):
    """On-screen text: every quarter second to 3s, then once a second."""
    try:
        import pytesseract
        from PIL import Image
        if not shutil.which('tesseract'):
            raise ImportError('tesseract binary missing')
    except ImportError as e:
        return None, None, 'OCR unavailable: %s' % e
    os.environ['OMP_THREAD_LIMIT'] = '1'  # tesseract crawls when its threads fight for cores
    os.makedirs(folder, exist_ok=True)
    hook_times = [i * 0.25 for i in range(13)]
    for t in hook_times:
        subprocess.run([ff, '-nostdin', '-loglevel', 'error', '-y', '-ss', str(t), '-i', video,
                        '-frames:v', '1', '-vf', 'scale=720:-2',
                        os.path.join(folder, 'h_%05.2f.png' % t)])
    subprocess.run([ff, '-nostdin', '-loglevel', 'error', '-y', '-i', video, '-vf', 'fps=1,scale=540:-2',
                    os.path.join(folder, 's_%03d.png')])

    def read(path):
        try:
            return tidy(pytesseract.image_to_string(Image.open(path), config='--psm 11'))
        except Exception as e:  # one bad frame should not stop the job
            return '[unreadable: %s]' % str(e)[:40]

    hooks = sorted(f for f in os.listdir(folder) if f.startswith('h_'))
    secs = sorted(f for f in os.listdir(folder) if f.startswith('s_'))
    with ThreadPoolExecutor(2) as ex:
        hook_text = list(ex.map(lambda f: read(os.path.join(folder, f)), hooks))
        sec_text = list(ex.map(lambda f: read(os.path.join(folder, f)), secs))
    return list(zip(hook_times, hook_text)), sec_text, None


def always_on_screen(lines):
    """Words present in most frames (a chapter bar, a watermark). Listed once, then removed."""
    if len(lines) < 6:
        return [], lines
    counts = {}
    for line in lines:
        for w in set(re.findall(r'[A-Za-z]{4,}', line.upper())):
            counts[w] = counts.get(w, 0) + 1
    fixed = sorted(w for w, c in counts.items() if c >= 0.6 * len(lines))
    if not fixed:
        return [], lines
    pat = re.compile(r'\b(' + '|'.join(fixed) + r')\b', re.I)
    return fixed, [re.sub(r'\s+', ' ', pat.sub('', line)).strip() for line in lines]


def squeeze(lines, width=70):
    """Merge runs of identical lines into one row with a time range."""
    rows, start = [], 0
    for i in range(1, len(lines) + 1):
        if i == len(lines) or lines[i] != lines[start]:
            label = '%ds' % start if i - start == 1 else '%d-%ds' % (start, i - 1)
            rows.append('  %7s | %s' % (label, lines[start][:width]))
            start = i
    return rows


def account_lines(d):
    vids = [p for p in d['account'] if p['plays']]
    if not vids:
        return ['account: no recent videos read'], None
    plays = sorted(p['plays'] for p in vids)
    med = statistics.median(plays)
    stamps = sorted(p['taken_at'] for p in d['account'] if p['taken_at'])
    days = (stamps[-1] - stamps[0]) / 86400 if len(stamps) > 1 else 0
    week = '%.0f posts a week' % (len(d['account']) / days * 7) if days >= 3 else 'too few days to rate'
    multiple = (d['plays'] or 0) / med if med else 0
    over = sum(1 for x in plays if x >= 3 * med)
    rates = [100.0 * (p['comments'] or 0) / p['plays'] for p in vids]
    lines = [
        'account: %s followers | %d videos read | median plays %s | this reel %.0fx | %d at 3x or more | %s'
        % (fmt(d['followers']), len(vids), fmt(med), multiple, over, week),
        'account median comments per 100 plays: %.2f' % statistics.median(rates),
        'account top posts:',
    ]
    for p in sorted(vids, key=lambda p: p['plays'], reverse=True)[:5]:
        lines.append('  %s | %s plays (%.0fx) | %s comments | %s'
                     % (p['code'], fmt(p['plays']), p['plays'] / med if med else 0,
                        fmt(p['comments']), p['caption'][:50].replace('\n', ' ')))
    return lines, multiple


def fmt(n):
    return '{:,.0f}'.format(n) if isinstance(n, (int, float)) else 'unknown'


def report_for(d):
    posted = (datetime.datetime.fromtimestamp(d['posted'], datetime.timezone.utc).strftime('%d %b %Y')
              if d.get('posted') else 'unknown')
    rate = 100.0 * (d['comments'] or 0) / d['plays'] if d.get('plays') else 0
    lines = [
        '== @%s | %s | posted %s' % (d.get('handle'), d['url'], posted),
        'plays %s | likes %s | comments %s | %.1f comments per 100 plays | %ss | paid label: %s'
        % (fmt(d.get('plays')), fmt(d.get('likes')), fmt(d.get('comments')), rate,
           fmt(d.get('duration')), d.get('paid_partnership')),
    ]
    acc, _ = account_lines(d)
    lines += acc
    lines.append('caption: ' + d['caption'][:220].replace('\n', ' / '))
    lines.append('transcript: ' + (d['transcript'][:900] or 'none'))
    m = d.get('motion')
    if m:
        lines.append('first 3s: frame 0 brightness %.0f of 255 | motion by quarter second %s'
                     % (m['frame0_luma'] or 0, ' '.join(str(x) for x in m['first3s_motion'])))
        lines.append('whole reel: %ss | %d hard cuts at %s | still seconds: %s | mean motion %s'
                     % (m['seconds'], len(m['cuts']), ' '.join(str(c) for c in m['cuts']) or 'none',
                        ' '.join(str(s) for s in m['still_seconds']) or 'none', m['mean_motion']))
    if d.get('ocr_error'):
        lines.append(d['ocr_error'])
    if d.get('hook_text'):
        lines.append('on screen, first 3s:')
        lines += ['  %5.2fs | %s' % (t, tx[:70]) for t, tx in d['hook_text']]
    if d.get('second_text'):
        fixed, rest = always_on_screen(d['second_text'])
        if fixed:
            lines.append('always on screen: ' + ' '.join(fixed))
        lines.append('on screen, by second:')
        lines += squeeze(rest)
    if d['errors']:
        lines.append('errors: ' + '; '.join(d['errors']))
    return '\n'.join(lines)


def main(urls, call):
    os.makedirs(WORK, exist_ok=True)
    open(REPORT, 'w').write('RUNNING\n')
    parts = []
    try:
        links = [clean_url(u) for u in dict.fromkeys(urls)]
        with ThreadPoolExecutor(4) as ex:
            scraped = list(ex.map(lambda lc: scrape(lc[0], call), links))
        ff = ffmpeg_path()
        for (url, code), d in zip(links, scraped):
            video = os.path.join(WORK, code + '.mp4')
            try:
                if d.get('video_url'):
                    download(d['video_url'], video)
                    d['motion'] = motion(ff, video)
                    d['hook_text'], d['second_text'], d['ocr_error'] = ocr_frames(
                        ff, video, os.path.join(WORK, code))
                else:
                    d['errors'].append('no video link in the post data')
            except Exception as e:
                d['errors'].append('video: ' + str(e)[:160])
            d.pop('video_url', None)
            json.dump(d, open(os.path.join(WORK, code + '.json'), 'w'))
            parts.append(report_for(d))
            open(REPORT, 'w').write('\n\n'.join(parts) + '\nRUNNING\n')
        open(REPORT, 'w').write('\n\n'.join(parts) + '\nDONE\n')
    except Exception as e:
        open(REPORT, 'w').write('\n\n'.join(parts) + '\nFAILED: %s\nDONE\n' % str(e)[:300])


if 'run_composio_tool' in globals() and URLS:
    threading.Thread(target=main, args=(URLS, globals()['run_composio_tool']), daemon=True).start()
    print("started. Collect with: print(open('%s').read())" % REPORT)
