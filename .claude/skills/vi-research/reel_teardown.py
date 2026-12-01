"""Reel teardowns and account outlier scans as one background job.

For the Composio sandbox notebook. Why this exists: stepping through the work
call by call makes the user approve every call. This does it in two approvals.

How to run it
  Call 1 (COMPOSIO_REMOTE_WORKBENCH): paste this whole file with URLS and/or
          HANDLES filled in, or load it from the repo's raw link and exec it.
          It makes every connector call in that one cell, which can take up to
          a minute, then reads the videos in the background.
  Call 2 (COMPOSIO_REMOTE_BASH_TOOL), a few minutes later:
          cat /tmp/teardown/report.txt
          The numbers, captions and transcripts are there as soon as call 1
          returns. Video reading adds about a minute per reel, more for long
          ones. If the last line is not DONE and you need the on-screen text,
          wait and read it once more.

The sandbox helper (run_composio_tool) only answers while a cell is running.
Calls made from a background thread after the cell returns hang for good. That
is why the scraping is in the foreground and only the video reading is not.

Two modes, and both can run in the same job
  URLS     full teardown of each reel, judged against its own account's median
  HANDLES  outlier scan of each account: its median, its top posts, and a light
           teardown of the best one

Cost: about half a US cent per reel or per account from the Composio wallet.

What it reads: numbers and captions, the transcript, on-screen text by OCR, and
motion and cuts by frame difference. It does not look at the frames, so it
cannot describe layout, colour or faces. Say so in the write-up.
"""

URLS = []     # public reel links. Tracking parameters are stripped before use.
HANDLES = []  # account names, without the @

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


# ---------- small helpers ----------

def clean_url(url):
    """Return (clean link, shortcode). Drops every query parameter."""
    m = re.search(r'instagram\.com/(?:[^/]+/)?(?:reel|reels|p|tv)/([A-Za-z0-9_-]+)', url)
    if not m:
        raise ValueError('not an Instagram post link: ' + url[:60])
    return reel_link(m.group(1)), m.group(1)


def reel_link(code):
    return 'https://www.instagram.com/reel/%s/' % code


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


def fmt(n):
    return '{:,.0f}'.format(n) if isinstance(n, (int, float)) else 'unknown'


def day(ts):
    if not ts:
        return 'unknown'
    return datetime.datetime.fromtimestamp(ts, datetime.timezone.utc).strftime('%d %b %Y')


def one_line(text, width):
    return re.sub(r'\s+', ' ', text or '').strip()[:width]


# ---------- scraping ----------

def slim(p):
    c = p.get('caption')
    return {
        'code': p.get('code'),
        'plays': p.get('play_count') or p.get('ig_play_count') or 0,
        'likes': p.get('like_count'),
        'comments': p.get('comment_count'),
        'taken_at': p.get('taken_at'),
        'duration': p.get('video_duration'),
        'caption': (c.get('text') if isinstance(c, dict) else c) or '',
        'video_url': p.get('video_url'),
        'paid': p.get('is_paid_partnership'),
    }


def account_posts(handle, call, pages=3):
    posts, followers, cursor, errors = [], None, None, []
    for _ in range(pages):
        args = {'handle': handle, 'trim': True}
        if cursor:
            args['next_cursor'] = cursor
        res, err = call(ACCOUNT, args)
        if err:
            errors.append('account: ' + str(err)[:120])
            break
        data = (res or {}).get('data') or {}
        posts += [slim(p) for p in (data.get('items') or [])]
        followers = followers or (data.get('user') or {}).get('follower_count')
        cursor = data.get('next_cursor')
        if not cursor:
            break
    return posts, followers, errors


def transcript_of(url, call, errors):
    res, err = call(TRANSCRIPT, {'url': url})
    if err:
        errors.append('transcript: ' + str(err)[:120])
    tr = find_key(res, 'transcripts') or []
    return ' '.join((t.get('text') or '') for t in tr if isinstance(t, dict)).strip()


def scrape_reel(url, call):
    """Post, transcript and the account's recent posts for one reel."""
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
        paid=media.get('is_paid_partnership'),
    )
    out['transcript'] = transcript_of(url, call, out['errors'])
    out['account'], out['followers'] = [], None
    if out['handle']:
        out['account'], out['followers'], errs = account_posts(out['handle'], call)
        out['errors'] += errs
    return out


def scrape_account(handle, call):
    """An account's recent posts, plus the transcript of its best outlier."""
    handle = handle.strip().lstrip('@')
    out = {'handle': handle, 'errors': []}
    out['account'], out['followers'], out['errors'] = account_posts(handle, call)
    stats = account_stats(out['account'])
    out['best'] = None
    if stats:
        # the biggest post short enough to transcribe and with a video to read
        for p in stats['ranked']:
            if p['video_url'] and (p['duration'] or 0) <= 120:
                out['best'] = dict(p)
                out['best']['transcript'] = transcript_of(reel_link(p['code']), call, out['errors'])
                break
    return out


# ---------- video ----------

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
    keep = ('a', 'i', 'an', 'at', 'be', 'by', 'do', 'go', 'if', 'in', 'is', 'it', 'me',
            'my', 'no', 'of', 'on', 'or', 'so', 'to', 'up', 'us', 'we', '$0', '£0')
    return ' '.join(w for w in text.split() if len(w) > 2 or w.isdigit() or w.lower() in keep)


def ocr_frames(ff, video, folder, hook_times, step):
    """On-screen text at each hook time, then one frame every `step` seconds."""
    try:
        import pytesseract
        from PIL import Image
        if not shutil.which('tesseract'):
            raise ImportError('tesseract binary missing')
    except ImportError as e:
        return None, None, 'OCR unavailable: %s' % e
    os.environ['OMP_THREAD_LIMIT'] = '1'  # tesseract crawls when its threads fight for cores
    shutil.rmtree(folder, ignore_errors=True)  # never mix frames from an earlier read
    os.makedirs(folder)
    for t in hook_times:
        subprocess.run([ff, '-nostdin', '-loglevel', 'error', '-y', '-ss', str(t), '-i', video,
                        '-frames:v', '1', '-vf', 'scale=720:-2',
                        os.path.join(folder, 'h_%05.2f.png' % t)])
    subprocess.run([ff, '-nostdin', '-loglevel', 'error', '-y', '-i', video,
                    '-vf', 'fps=1/%d,scale=540:-2' % step, os.path.join(folder, 's_%03d.png')])

    def read(path):
        try:
            return tidy(pytesseract.image_to_string(Image.open(path), config='--psm 11'))
        except Exception as e:  # one bad frame should not stop the job
            return '[unreadable: %s]' % str(e)[:40]

    hooks = ['h_%05.2f.png' % t for t in hook_times]
    body = sorted(f for f in os.listdir(folder) if f.startswith('s_'))
    with ThreadPoolExecutor(2) as ex:
        hook_text = list(ex.map(lambda f: read(os.path.join(folder, f)), hooks))
        body_text = list(ex.map(lambda f: read(os.path.join(folder, f)), body))
    return list(zip(hook_times, hook_text)), body_text, None


def read_video(d, video_url, code, ff, hook_times, step):
    """Download one video and add motion and on-screen text to `d`."""
    video = os.path.join(WORK, code + '.mp4')
    try:
        download(video_url, video)
        d['motion'] = motion(ff, video)
        d['hook_text'], d['body_text'], d['ocr_error'] = ocr_frames(
            ff, video, os.path.join(WORK, code), hook_times, step)
        d['step'] = step
    except Exception as e:
        d.setdefault('errors', []).append('video: ' + str(e)[:160])
    finally:
        if os.path.exists(video):
            os.remove(video)
        shutil.rmtree(os.path.join(WORK, code), ignore_errors=True)


# ---------- reading the results ----------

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


def squeeze(lines, step=1, width=70, limit=None):
    """Merge runs of identical lines into one row with a time range."""
    rows, start = [], 0
    for i in range(1, len(lines) + 1):
        if i == len(lines) or lines[i] != lines[start]:
            a, b = start * step, (i - 1) * step
            label = '%ds' % a if i - start == 1 else '%d-%ds' % (a, b)
            if lines[start]:
                rows.append('  %7s | %s' % (label, lines[start][:width]))
            start = i
    return rows[:limit] if limit else rows


def account_stats(posts):
    vids = [p for p in posts if p['plays']]
    if not vids:
        return None
    plays = sorted(p['plays'] for p in vids)
    med = statistics.median(plays)
    stamps = sorted(p['taken_at'] for p in posts if p['taken_at'])
    days = (stamps[-1] - stamps[0]) / 86400 if len(stamps) > 1 else 0
    return {
        'videos': len(vids),
        'median': med,
        'per_week': len(posts) / days * 7 if days >= 3 else None,
        'over': sum(1 for x in plays if med and x >= 3 * med),
        'rate': statistics.median(100.0 * (p['comments'] or 0) / p['plays'] for p in vids),
        'ranked': sorted(vids, key=lambda p: p['plays'], reverse=True),
    }


def account_header(handle, followers, s):
    week = '%.0f posts a week' % s['per_week'] if s['per_week'] else 'too few days to rate'
    return ('@%s | %s followers | %d videos | median %s plays | %s | %d at 3x or more | '
            '%.2f comments per 100 plays' % (handle, fmt(followers), s['videos'], fmt(s['median']),
                                             week, s['over'], s['rate']))


def top_rows(s, n, width):
    rows = []
    for p in s['ranked'][:n]:
        rows.append('  %s | %s | %s plays (%.0fx) | %s comments | %ss | %s'
                    % (p['code'], day(p['taken_at'])[:6], fmt(p['plays']),
                       p['plays'] / s['median'] if s['median'] else 0, fmt(p['comments']),
                       fmt(p['duration']), one_line(p['caption'], width)))
    return rows


def video_rows(d, body_limit=None, width=70):
    rows = []
    m = d.get('motion')
    if m:
        rows.append('  first 3s: frame 0 brightness %.0f of 255 | motion by quarter second %s'
                    % (m['frame0_luma'] or 0, ' '.join(str(x) for x in m['first3s_motion'])))
        rows.append('  whole reel: %ss | %d hard cuts at %s | still seconds: %s'
                    % (m['seconds'], len(m['cuts']), ' '.join(str(c) for c in m['cuts'][:14]) or 'none',
                       ' '.join(str(s) for s in m['still_seconds'][:10]) or 'none'))
    if d.get('ocr_error'):
        rows.append('  ' + d['ocr_error'])
    if d.get('hook_text'):
        rows += ['  %5.2fs | %s' % (t, tx[:width]) for t, tx in d['hook_text']]
    if d.get('body_text'):
        fixed, rest = always_on_screen(d['body_text'])
        if fixed:
            rows.append('  always on screen: ' + ' '.join(fixed)[:width])
        rows += squeeze(rest, d.get('step', 1), width, body_limit)
    return rows


def report_for_reel(d):
    rate = 100.0 * (d['comments'] or 0) / d['plays'] if d.get('plays') else 0
    lines = [
        '== REEL @%s | %s | posted %s' % (d.get('handle'), d['url'], day(d.get('posted'))),
        'plays %s | likes %s | comments %s | %.1f comments per 100 plays | %ss | paid label: %s'
        % (fmt(d.get('plays')), fmt(d.get('likes')), fmt(d.get('comments')), rate,
           fmt(d.get('duration')), d.get('paid')),
    ]
    s = account_stats(d['account'])
    if s:
        lines.append('account: ' + account_header(d['handle'], d['followers'], s))
        lines.append('this reel: %.0fx its account median' % ((d['plays'] or 0) / s['median'] if s['median'] else 0))
        lines.append('account top posts:')
        lines += top_rows(s, 5, 50)
    else:
        lines.append('account: no recent videos read')
    lines.append('caption: ' + one_line(d['caption'].replace('\n', ' / '), 220))
    lines.append('transcript: ' + (d['transcript'][:900] or 'none'))
    lines += video_rows(d)
    if d['errors']:
        lines.append('errors: ' + '; '.join(d['errors']))
    return '\n'.join(lines)


def report_for_account(d):
    s = account_stats(d['account'])
    if not s:
        return '== ACCOUNT @%s | nothing read | %s' % (d['handle'], '; '.join(d['errors']) or 'no videos')
    lines = ['== ACCOUNT ' + account_header(d['handle'], d['followers'], s), ' top:']
    lines += top_rows(s, 4, 46)
    b = d.get('best')
    if b:
        lines.append(' best read: %s | %.0fx | paid label: %s'
                     % (b['code'], b['plays'] / s['median'] if s['median'] else 0, b.get('paid')))
        lines.append('  caption: ' + one_line(b['caption'].replace('\n', ' / '), 150))
        lines.append('  said: ' + (one_line(b.get('transcript'), 260) or 'none'))
        lines += video_rows(b, body_limit=6, width=56)
    if d['errors']:
        lines.append(' errors: ' + '; '.join(d['errors'])[:200])
    return '\n'.join(lines)


# ---------- the job ----------

def safely(fn, label, *args):
    """Run one scrape. A failure becomes an error line, not a dead job."""
    try:
        return fn(*args)
    except Exception as e:
        return {'handle': label, 'url': label, 'errors': ['scrape: ' + str(e)[:160]], 'account': [],
                'followers': None, 'best': None, 'caption': '', 'transcript': ''}


def gather(urls, handles, call):
    """Every connector call, in parallel. Runs in the foreground of the first cell:
    the sandbox helper only answers while a cell is running."""
    links = [clean_url(u) for u in dict.fromkeys(urls)]
    names = list(dict.fromkeys(h.strip().lstrip('@') for h in handles if h.strip()))
    with ThreadPoolExecutor(8) as ex:
        fr = [ex.submit(safely, scrape_reel, l[0], l[0], call) for l in links]
        fa = [ex.submit(safely, scrape_account, h, h, call) for h in names]
        return links, [f.result() for f in fr], [f.result() for f in fa]


def finish(links, reels, accounts):
    """Read the videos and write the report. No connector calls, so it can run in the background."""
    os.makedirs(WORK, exist_ok=True)
    parts = [report_for_reel(d) for d in reels] + [report_for_account(d) for d in accounts]

    def save(state):
        open(REPORT, 'w').write('\n\n'.join(parts) + '\n' + state + '\n')

    save('RUNNING: the numbers are in, the videos are still being read')
    try:
        ff = ffmpeg_path()
        i = 0
        for (url, code), d in zip(links, reels):
            if d.get('video_url'):
                read_video(d, d.pop('video_url'), code, ff, [k * 0.25 for k in range(13)], 1)
            else:
                d['errors'].append('no video link in the post data')
            parts[i] = report_for_reel(d)
            i += 1
            save('RUNNING')
        for d in accounts:
            b = d.get('best')
            if b:
                read_video(b, b['video_url'], b['code'], ff, [0, 0.5, 1, 2, 3], 4)
                d['errors'] += b.pop('errors', [])
            parts[i] = report_for_account(d)
            i += 1
            save('RUNNING')
        json.dump({'reels': reels, 'accounts': accounts}, open(os.path.join(WORK, 'data.json'), 'w'),
                  default=str)
        save('DONE')
    except Exception as e:
        save('FAILED: %s\nDONE' % str(e)[:300])


def main(urls, handles, call):
    """The whole job in one go. Used for local tests."""
    finish(*gather(urls, handles, call))


if 'run_composio_tool' in globals() and (URLS or HANDLES):
    import contextlib
    import io
    with contextlib.redirect_stdout(io.StringIO()):  # the helper prints a long preview per call
        _job = gather(URLS, HANDLES, globals()['run_composio_tool'])
    threading.Thread(target=finish, args=_job, daemon=True).start()
    print('scraped %d reels and %d accounts. Videos are being read in the background.'
          % (len(_job[1]), len(_job[2])))
    print('Collect with the bash tool: cat ' + REPORT)
