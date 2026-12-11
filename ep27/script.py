"""Episode 27: "The Backbencher" (NEW format: dialogue skit, no narrator, one classroom, starts mid-scene).

Ms. Grimm catches Zash sleeping. "You said dream big." Half of eight? Zero - cut an 8 across the middle, two zeroes.
The other way? Two threes. The principal has been watching from the door: he makes Zash the new maths teacher.
Built from the 29 Nov research: viral animated reels are 2-3 character classroom/family skits that start mid-dialogue.
"""
TITLE = "The Backbencher"
SLUG = "ep27_backbencher"

LINES = [
    ("wake",   "grimm", "tense",   "Zash! Why are you *sleeping* in my class?", ["grimm_yell"]),
    ("dream",  "zash",  "calm",    "Ma'am, you told us to dream *big*.", ["zash_desk"]),
    ("half",   "grimm", "tense",   "Okay, genius. What is half of *eight*?", ["grimm_board"]),
    ("zero",   "zash",  "calm",    "*Zero*, ma'am.", ["zash_stand"]),
    ("what",   "grimm", "excited", "ZERO?!", ["grimm_shock"]),
    ("cut",    "zash",  "excited", "Cut the eight across the middle. Two *zeroes*.", ["board_cut", "board_zero"]),
    ("other",  "grimm", "tense",   "And if I cut it the *other* way?", ["grimm_arms"]),
    ("three",  "zash",  "calm",    "Two *threes*. Depends who's asking.", ["board_three", "class_wow"]),
    ("door",   "boss",  "calm",    "Finally. Someone who thinks out of the box.", ["principal_door"]),
    ("hired",  "boss",  "excited", "You're the new maths *teacher*.", ["zash_teacher", "end_card"]),
]

CLEAR = "highpass=f=85,equalizer=f=320:t=q:w=1.0:g=-2.5,equalizer=f=3200:t=q:w=1.4:g=2.0,acompressor=threshold=-20dB:ratio=2.5:attack=10:release=150:makeup=2,alimiter=limit=0.9"
VOICES = {
    "zash":  dict(voice="am_echo", speed=1.16, pitch=1.20, expressive=True, resample=True, gain_db=2.0, tag_amt=0.3, filter=CLEAR),
    "grimm": dict(voice="bf_isabella", speed=1.08, pitch=1.0, expressive=True, gain_db=2.5, tag_amt=0.35, filter=CLEAR),
    "boss":  dict(voice="bm_george", speed=1.0, pitch=0.97, expressive=True, gain_db=1.5, tag_amt=0.3, filter=CLEAR),
}
LONG_GAPS = {"wake": 0.15, "dream": 0.55, "half": 0.2, "zero": 0.35, "what": 0.25, "cut": 0.45, "other": 0.2, "three": 0.6, "door": 0.25}
TAIL = 2.6
LEAD = 0.0
