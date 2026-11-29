"""Episode 26: "10 Seconds" (narrator Zash; desi family comedy with a live countdown - a NEW format, no "In my world", no wish).

Hook = stakes + an on-screen timer: Dad is home in 10 seconds and Zash got 34 in maths. Two panicked plans,
Mom already knows both. Dad walks in. "84, Dad!" - "The test was out of FIFTY." Twist: Zash pulls out Dad's own old
report card (maths: 12). Grandma walks in with her slipper: both of them are grounded.
"""
TITLE = "10 Seconds"
SLUG = "ep26_ten_seconds"

LINES = [
    ("hook",   "zash", "tense",   "My dad gets home in ten seconds. I got *thirty-four* in maths.", ["zash_panic", "paper_34"]),
    ("hide",   "zash", "excited", "Plan A. Hide it under the *pillow*.", ["pillow_hide"]),
    ("mom1",   "mom",  "calm",    "He checks the pillow *first*, baby.", ["mom_door"]),
    ("fix",    "zash", "excited", "Plan B. Make it *eighty-four*!", ["marker_fix"]),
    ("door",   "dad",  "tense",   "Report card. *Now*.", ["dad_enters"]),
    ("score",  "zash", "excited", "Eighty-four, Dad! *Eighty-four*!", ["zash_shows"]),
    ("fifty",  "dad",  "calm",    "The test was out of *fifty*.", ["dad_stare"]),
    ("twist",  "zash", "tense",   "Okay. But Grandma gave me *this*.", ["old_card"]),
    ("twelve", "zash", "excited", "Dad. You got *twelve*.", ["dad_shock"]),
    ("nana",   "nana", "calm",    "He hid it under the pillow *too*.", ["nana_enters"]),
    ("both",   "nana", "tense",   "Both of you. *Grounded*.", ["slipper_end", "end_card"]),
]

CLEAR = "highpass=f=85,equalizer=f=320:t=q:w=1.0:g=-2.5,equalizer=f=3200:t=q:w=1.4:g=2.0,acompressor=threshold=-20dB:ratio=2.5:attack=10:release=150:makeup=2,alimiter=limit=0.9"
VOICES = {
    "zash": dict(voice="am_echo", speed=1.16, pitch=1.20, expressive=True, resample=True, gain_db=2.0, tag_amt=0.3, filter=CLEAR),
    "mom":  dict(voice="af_heart", speed=1.0, pitch=1.0, expressive=True, gain_db=2.5, tag_amt=0.3, filter=CLEAR),
    "dad":  dict(voice="bm_george", speed=1.0, pitch=1.0, expressive=True, gain_db=1.5, tag_amt=0.3, filter=CLEAR),
    "nana": dict(voice="bf_emma", speed=0.95, pitch=0.93, expressive=True, resample=True, gain_db=2.5, tag_amt=0.3, filter=CLEAR),
}
LONG_GAPS = {"hook": 0.15, "hide": 0.2, "mom1": 0.3, "fix": 0.35, "door": 0.3, "score": 0.25, "fifty": 0.8, "twist": 0.2, "twelve": 0.6, "nana": 0.35}
TAIL = 2.4
LEAD = 0.0
