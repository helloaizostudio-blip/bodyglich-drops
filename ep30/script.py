"""Episode 30: "Role Swap" (NEW format: parents-vs-kid role swap skit, no narrator, one room, starts mid-scolding).

Zash scolds Dad for being on his phone at dinner, using every line parents use on kids. Mom storms in: who changed
the WiFi password? Zash did. Now both parents beg him for it. "Finish your vegetables."
Chosen because the last two were a long emotional mystery (ep28) and a reverse-timeline friendship story (ep29);
a short dialogue skit with a "send this to ur parents" hook is a niche we have not tried.
"""
TITLE = "Role Swap"
SLUG = "ep30_role_swap"

LINES = [
    ("hook",   "zash", "tense",   "Dad. Phone *down*. Right now.", ["zash_scold"]),
    ("beg",    "dad",  "sad",     "Five more minutes, beta. *Please*.", ["dad_beg"]),
    ("seven",  "zash", "excited", "Five minutes? You said that at *seven o'clock*!", ["zash_point"]),
    ("sharma", "zash", "tense",   "Sharma uncle never touches his phone. That's why he still has *hair*.", ["zash_hair"]),
    ("mom",    "mom",  "excited", "Zash! Who changed the WiFi *password*?!", ["mom_storm"]),
    ("rules",  "zash", "calm",    "My house. My WiFi. My *rules*.", ["zash_cool"]),
    ("pass",   "dad",  "sad",     "Okay, okay. What's the *password*?", ["parents_beg"]),
    ("veg",    "zash", "calm",    "Finish your *vegetables*.", ["zash_final", "end_card"]),
]

CLEAR = "highpass=f=85,equalizer=f=320:t=q:w=1.0:g=-2.5,equalizer=f=3200:t=q:w=1.4:g=2.0,acompressor=threshold=-20dB:ratio=2.5:attack=10:release=150:makeup=2,alimiter=limit=0.9"
VOICES = {
    "zash": dict(voice="am_echo", speed=1.14, pitch=1.20, expressive=True, resample=True, gain_db=2.0, tag_amt=0.3, filter=CLEAR),
    "mom":  dict(voice="af_heart", speed=1.05, pitch=1.0, expressive=True, gain_db=2.5, tag_amt=0.35, filter=CLEAR),
    "dad":  dict(voice="bm_george", speed=1.0, pitch=1.0, expressive=True, gain_db=1.5, tag_amt=0.3, filter=CLEAR),
}
LONG_GAPS = {"hook": 0.2, "beg": 0.25, "seven": 0.3, "sharma": 0.6, "mom": 0.3, "rules": 0.5, "pass": 0.45}
TAIL = 2.8
LEAD = 0.0
