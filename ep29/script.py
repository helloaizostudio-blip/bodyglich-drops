"""Episode 29: "20 Rupees" (NEW format: reverse-chronology friendship story with a day counter; narrator Zash).

Day 3,650: Tobi still owes Zash twenty rupees. Rewind: Day 2,100 Tobi took Zash's detention. Day 900 he gave him the
last samosa. Day 40 he walked through rain with notes. Day 1: Zash lent the new kid twenty rupees - "I'll pay you back.
Every day." Twist: he has been paying it back every single day. Back to Day 3,650: "Keep it."
Friendship niche = our best performer (name on my wrist, 10K views, 642 shares). Send-to-friend CTA.
"""
TITLE = "20 Rupees"
SLUG = "ep29_twenty_rupees"

LINES = [
    ("hook",   "zash", "calm",    "Ten years of best friends... and this guy *still* owes me twenty rupees.", ["d3650"]),
    ("tmrw",   "tobi", "excited", "Bro, I'll pay you *tomorrow*. Pakka.", ["tobi_tmrw"]),
    ("three",  "zash", "calm",    "He's said that three *thousand* times.", ["zash_flat"]),
    ("det",    "zash", "calm",    "Day two thousand one hundred. Principal caught *my* phone.", ["rewind1", "cls_caught"]),
    ("mine",   "tobi", "tense",   "Sir, it's *mine*.", ["tobi_mine"]),
    ("det2",   "zash", "calm",    "He took my detention. Still didn't *pay*.", ["tobi_detention"]),
    ("samosa", "zash", "calm",    "Day nine hundred. Last samosa. He gave it to *me*. Still owed me twenty.", ["rewind2", "caf_samosa"]),
    ("rain",   "zash", "sad",     "Day forty. I had a fever. He walked five kilometres in the rain to bring my *notes*.", ["rewind3", "bed_sick", "tobi_rain"]),
    ("day1",   "zash", "calm",    "Day one. The new kid had no lunch money. So I gave him *twenty*.", ["rewind4", "hall_day1"]),
    ("promise","tobi", "sad",     "I'll pay you back. Every day. *Promise*.", ["tobi_promise"]),
    ("wait",   "zash", "sad",     "Wait... he's been paying me back. Every single *day*.", ["zash_realise"]),
    ("again",  "tobi", "excited", "Tomorrow, pakka!", ["tobi_again"]),
    ("keep",   "zash", "calm",    "Keep it, *bro*.", ["both_hug", "end_card"]),
]

CLEAR = "highpass=f=85,equalizer=f=320:t=q:w=1.0:g=-2.5,equalizer=f=3200:t=q:w=1.4:g=2.0,acompressor=threshold=-20dB:ratio=2.5:attack=10:release=150:makeup=2,alimiter=limit=0.9"
VOICES = {
    "zash": dict(voice="am_echo", speed=1.12, pitch=1.20, expressive=True, resample=True, gain_db=2.0, tag_amt=0.3, filter=CLEAR),
    "tobi": dict(voice="am_puck", speed=1.08, pitch=1.12, expressive=True, resample=True, gain_db=1.5, tag_amt=0.35, filter=CLEAR),
}
LONG_GAPS = {"hook": 0.25, "tmrw": 0.2, "three": 0.45, "det": 0.15, "mine": 0.3, "det2": 0.45, "samosa": 0.45, "rain": 0.5,
             "day1": 0.25, "promise": 0.6, "wait": 0.5, "again": 0.25}
TAIL = 2.8
LEAD = 0.0
