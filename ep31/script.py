"""Episode 31: "In This World, Your Shadow Leaves When You Lie" (script by the owner, 3 Dec).

Rule in the first 2 s, first-person narrator (Leo, calm and a little shaky), mom twist, Leo pays the price, loops
back to the opening. Key words in RED. Sad, not gory.
"""
TITLE = "Your Shadow Leaves When You Lie"
SLUG = "ep31_shadow"

LINES = [
    ("hook",   "leo",  "tense", "In this world, if you *lie*... your shadow leaves you.", ["wall_peel"]),
    ("taken",  "leo",  "tense", "And anyone without a shadow at midnight... gets *taken*.", ["street_pale", "hands_drag"]),
    ("who",    "teach","tense", "Who did this?", ["cls_window"]),
    ("never",  "leo",  "calm",  "So I never lie. Not once. Even when the truth gets me in *trouble*.", ["leo_hand", "leo_big_shadow"]),
    ("fine1",  "mom",  "calm",  "I'm fine, sweetie.", ["mom_smile"]),
    ("every",  "leo",  "sad",   "But every night... my mom says the same thing. I'm *fine*.", ["mom_tilt"]),
    ("wasnt",  "leo",  "sad",   "She wasn't fine. And every time she said it... her shadow got *smaller*.", ["bills", "mom_cry", "mom_smile2"]),
    ("gone",   "leo",  "tense", "Tonight, at eleven fifty eight... it was *gone*.", ["clock_1158", "mom_gone", "mom_hug"]),
    ("idea",   "leo",  "tense", "I had never lied in my life. But I had *one* idea.", ["hands_crawl", "leo_step"]),
    ("scared", "leo",  "calm",  "Mom... I'm not *scared*.", ["leo_up"]),
    ("first",  "leo",  "sad",   "My first *lie*.", ["shadow_move"]),
    ("dont",   "leo",  "sad",   "Now she has a shadow... and I *don't*.", ["bell_12", "hands_grab", "leo_taken"]),
    ("fine2",  "mom",  "sad",   "I'm fine.", ["loop_shadow", "loop_back"]),
]

CLEAR = "highpass=f=85,equalizer=f=320:t=q:w=1.0:g=-2.5,equalizer=f=3200:t=q:w=1.4:g=2.0,acompressor=threshold=-20dB:ratio=2.5:attack=10:release=150:makeup=2,alimiter=limit=0.9"
VOICES = {
    "leo":   dict(voice="am_echo", speed=0.9, pitch=1.20, expressive=True, resample=True, gain_db=2.0, tag_amt=0.3, filter=CLEAR),
    "mom":   dict(voice="af_heart", speed=0.85, pitch=1.0, expressive=True, gain_db=2.5, tag_amt=0.3, filter=CLEAR),
    "teach": dict(voice="bf_isabella", speed=1.0, pitch=1.0, expressive=True, gain_db=2.5, tag_amt=0.35, filter=CLEAR),
}
LONG_GAPS = {"hook": 0.9, "taken": 1.0, "who": 0.6, "never": 1.0, "fine1": 0.7, "every": 0.9, "wasnt": 1.1, "gone": 1.4,
             "idea": 1.0, "scared": 1.2, "first": 1.6, "dont": 1.4}
TAIL = 3.2
LEAD = 0.0
