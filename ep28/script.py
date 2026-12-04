"""Episode 28: "2 AM" (long-form ~90 s story: mystery -> comedy -> twist -> emotional ending; narrator Zash).

Dad comes home at 2 AM every night smelling like a hospital. Mom thinks he's cheating. Zash reads a text from
"Priya": "Same time tomorrow? Bring sugar." He follows Dad on his cousin's tiny cycle - to a hospital. Dad isn't sick:
he works a second job as a night guard (Priya is his supervisor; the sugar was for his tea) to pay for the coaching
Zash has been skipping. Ending: they both lie to each other at 2 AM to protect each other.
"""
TITLE = "2 AM"
SLUG = "ep28_two_am"

LINES = [
    ("hook",   "zash",  "tense",   "Every night at 2 AM, my dad comes home smelling like a *hospital*.", ["dad_door_night", "dad_sniff"]),
    ("mom1",   "zash",  "sad",     "And every night, Mom cries in the *kitchen*.", ["mom_kitchen"]),
    ("mom2",   "mom",   "sad",     "Twenty years... and now he hides his *phone* from me.", ["mom_cry"]),
    ("check",  "zash",  "calm",    "So I did what any good son would do. I checked his *phone*.", ["phone_sneak"]),
    ("text",   "zash",  "tense",   "One text. From Priya. Same time tomorrow? Bring *sugar*.", ["phone_text"]),
    ("second", "zash",  "excited", "Bring SUGAR?! Bro has a whole *second family*!", ["zash_shock"]),
    ("paneer", "zash",  "excited", "Mom said if he's cheating, she'll make his favourite paneer... and eat it in *front* of him.", ["mom_paneer"]),
    ("follow", "zash",  "excited", "That night, I followed him. He had a scooter. I had my cousin's *tiny cycle*.", ["dad_scooter", "zash_cycle"]),
    ("hosp",   "zash",  "tense",   "He didn't go to a house. He went to a *hospital*.", ["hospital_out"]),
    ("sick",   "zash",  "sad",     "My heart stopped. Was my dad... *sick*?", ["zash_worried"]),
    ("bed",    "zash",  "tense",   "Then I saw a man in a hospital bed. With a beard like *Dad's*.", ["bed_reveal"]),
    ("steve",  "zash",  "calm",    "It was not Dad. It was a guy named *Steve*.", ["steve"]),
    ("inside", "zash",  "tense",   "I ran inside. And there he was. In a guard's uniform. Two sizes too *big*.", ["hall_run", "dad_guard"]),
    ("priya",  "priya", "calm",    "Uncle, your tea. Extra sugar, like *always*.", ["priya_tea"]),
    ("super",  "zash",  "calm",    "Priya was his *boss*. The sugar was for his *tea*.", ["zash_relief"]),
    ("why",    "zash",  "sad",     "My dad works in an office all day... and guards a hospital all *night*.", ["dad_mop"]),
    ("fees",   "zash",  "sad",     "For my coaching fees. The coaching I've been *skipping*.", ["flash_skip"]),
    ("roti",   "zash",  "sad",     "He even skips dinner at work, to save forty *rupees*.", ["dad_roti"]),
    ("call",   "dad",   "calm",    "Tell Zash his fees are paid. Just don't tell him *how*.", ["dad_phone"]),
    ("home",   "zash",  "sad",     "I rode home before he could see me.", ["ride_home"]),
    ("now",    "zash",  "calm",    "Now every night at 2 AM, I'm *studying*.", ["zash_study"]),
    ("awake",  "dad",   "calm",    "Still awake?", ["dad_door2"]),
    ("game",   "zash",  "calm",    "Just gaming, Dad.", ["zash_lie"]),
    ("party",  "dad",   "calm",    "Me too. Office *party*.", ["dad_lie"]),
    ("end",    "zash",  "calm",    "We lie to each other every night. It's the most honest thing we *do*.", ["both_smile", "end_card"]),
]

CLEAR = "highpass=f=85,equalizer=f=320:t=q:w=1.0:g=-2.5,equalizer=f=3200:t=q:w=1.4:g=2.0,acompressor=threshold=-20dB:ratio=2.5:attack=10:release=150:makeup=2,alimiter=limit=0.9"
VOICES = {
    "zash":  dict(voice="am_echo", speed=1.10, pitch=1.20, expressive=True, resample=True, gain_db=2.0, tag_amt=0.3, filter=CLEAR),
    "mom":   dict(voice="af_heart", speed=1.0, pitch=1.0, expressive=True, gain_db=2.5, tag_amt=0.3, filter=CLEAR),
    "dad":   dict(voice="bm_george", speed=1.0, pitch=1.0, expressive=True, gain_db=1.5, tag_amt=0.3, filter=CLEAR),
    "priya": dict(voice="af_nicole", speed=1.05, pitch=1.05, expressive=True, resample=True, gain_db=3.0, tag_amt=0.3, filter=CLEAR),
}
LONG_GAPS = {"hook": 0.3, "mom1": 0.2, "mom2": 0.4, "check": 0.25, "text": 0.3, "second": 0.5, "follow": 0.35, "hosp": 0.3, "sick": 0.5,
             "inside": 0.35, "priya": 0.3, "super": 0.6, "why": 0.3, "fees": 0.6, "call": 0.6, "home": 0.5, "now": 0.4, "awake": 0.3,
             "game": 0.35, "party": 0.6, "paneer": 0.4, "bed": 0.5, "steve": 0.6, "roti": 0.6}
TAIL = 3.0
LEAD = 0.0
