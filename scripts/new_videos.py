"""new_videos.py <lesson-videos.json> : puts the NEW lesson videos into public/lessons/v1/index.json and takes every old one off the pages.
DAYS = approved weeks only: lesson n of every level is public at 07:00 Japan time on Jan 2 + n, 2027. The page opens a video at "at" by itself
(no push per day). "date" is one day later: the app opens a video at 00:00 of "date", when the video is surely public.
Run again after every export of the lesson package, and for each new week (raise LAST)."""
import json,sys,datetime,pathlib
LAST=7
I=pathlib.Path(__file__).resolve().parent.parent/'public/lessons/v1/index.json';V=json.load(open(sys.argv[1]));d=json.load(open(I));n=0
for e in d:
    e['video']={};e.pop('videoFrom',None)
    if e['number']<=LAST:
        v=V[e['code']];assert v['en']!=v['en_old'] and len(v['en'])==11,e['code'];day=datetime.date(2027,1,2)+datetime.timedelta(e['number'])
        # Lesson 1 is UNLISTED on YouTube from Dec 31 (plays on the site), public Jan 3 07:00 = "yt" (then YouTube search finds it).
        if e['number']==1: e['videoFrom']=dict(at='2026-12-31T00:00:00+09:00',yt='2027-01-03T07:00:00+09:00',date='2026-12-31',video={'en':v['en']});n+=1;continue
        e['videoFrom']=dict(at=f'{day}T07:00:00+09:00',date=str(day+datetime.timedelta(1)),video={'en':v['en']});n+=1
s=json.dumps(d,ensure_ascii=False,separators=(',',':'));I.write_text(s);print(n,'new videos,',len(d),'lessons')
