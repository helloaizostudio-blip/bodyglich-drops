-- Animal pets: hatched from eggs bought with in-game coins (never Robux), they follow
-- you around, cheer when you serve, sometimes dig up coins, and give small bonuses.
--
--   Shape  = "Quad" (four legs) or "Bird" (round body, little feet)
--   Ears   = "Cat" | "Bunny" | "Dog" | "Round" | "Pig" | "Tuft" | "None"
--   Tail   = "Stub" | "Long" | "Curl" | "Fluffy" | "None"
--   Extra  = "Beak" | "Horn" | "Wings" | "Mask" | "Belly" | "Stars" | nil
--   Bonus  = same kinds as characters (Sales, Speed, Patience, Staff, Xp, Rush)
--
-- A Golden pet is made from GoldenCost copies of the same pet and has GoldenMultiplier
-- times its bonus. Golden pets are stored under the key "<Id>_Gold".

export type Pet = {
	Id: string,
	Name: string,
	Rarity: string,
	Shape: string,
	Body: Color3,
	Accent: Color3,
	Ears: string,
	Tail: string,
	Extra: string?,
	Bonus: { [string]: number },
	Order: number,
}

export type Egg = {
	Id: string,
	Name: string,
	Price: number,
	Color: Color3,
	Spots: Color3,
	Odds: { { Pet: string, Weight: number } },
}

local function rgb(r: number, g: number, b: number): Color3
	return Color3.fromRGB(r, g, b)
end

local list: { Pet } = {
	{ Id = "Chick", Name = "Chick", Rarity = "Common", Shape = "Bird", Body = rgb(255, 222, 89), Accent = rgb(255, 160, 40), Ears = "Tuft", Tail = "None", Extra = "Beak", Bonus = { Sales = 0.02 }, Order = 0 },
	{ Id = "Bunny", Name = "Bunny", Rarity = "Common", Shape = "Quad", Body = rgb(250, 250, 250), Accent = rgb(255, 170, 200), Ears = "Bunny", Tail = "Fluffy", Bonus = { Patience = 0.03 }, Order = 0 },
	{ Id = "Kitten", Name = "Kitten", Rarity = "Common", Shape = "Quad", Body = rgb(255, 170, 80), Accent = rgb(255, 230, 200), Ears = "Cat", Tail = "Long", Extra = "Belly", Bonus = { Speed = 0.02 }, Order = 0 },
	{ Id = "Puppy", Name = "Puppy", Rarity = "Uncommon", Shape = "Quad", Body = rgb(186, 130, 82), Accent = rgb(245, 225, 200), Ears = "Dog", Tail = "Stub", Extra = "Belly", Bonus = { Sales = 0.03 }, Order = 0 },
	{ Id = "Piglet", Name = "Piglet", Rarity = "Uncommon", Shape = "Quad", Body = rgb(255, 176, 190), Accent = rgb(255, 130, 160), Ears = "Pig", Tail = "Curl", Bonus = { Xp = 0.06 }, Order = 0 },
	{ Id = "Frog", Name = "Froggy", Rarity = "Uncommon", Shape = "Quad", Body = rgb(110, 200, 90), Accent = rgb(220, 250, 170), Ears = "None", Tail = "None", Extra = "Belly", Bonus = { Speed = 0.03 }, Order = 0 },
	{ Id = "Fox", Name = "Fox", Rarity = "Rare", Shape = "Quad", Body = rgb(240, 120, 50), Accent = rgb(255, 245, 235), Ears = "Cat", Tail = "Fluffy", Extra = "Belly", Bonus = { Speed = 0.04 }, Order = 0 },
	{ Id = "Panda", Name = "Panda", Rarity = "Rare", Shape = "Quad", Body = rgb(250, 250, 250), Accent = rgb(40, 40, 50), Ears = "Round", Tail = "Stub", Extra = "Mask", Bonus = { Patience = 0.06 }, Order = 0 },
	{ Id = "Penguin", Name = "Penguin", Rarity = "Rare", Shape = "Bird", Body = rgb(45, 50, 70), Accent = rgb(250, 250, 250), Ears = "None", Tail = "None", Extra = "Beak", Bonus = { Rush = 0.06 }, Order = 0 },
	{ Id = "Owl", Name = "Owl", Rarity = "Epic", Shape = "Bird", Body = rgb(150, 110, 80), Accent = rgb(240, 220, 180), Ears = "Tuft", Tail = "None", Extra = "Beak", Bonus = { Xp = 0.12 }, Order = 0 },
	{ Id = "Unicorn", Name = "Unicorn", Rarity = "Epic", Shape = "Quad", Body = rgb(255, 245, 255), Accent = rgb(200, 150, 255), Ears = "Cat", Tail = "Long", Extra = "Horn", Bonus = { Sales = 0.06 }, Order = 0 },
	{ Id = "Dragon", Name = "Baby Dragon", Rarity = "Legendary", Shape = "Quad", Body = rgb(150, 100, 240), Accent = rgb(255, 200, 80), Ears = "Round", Tail = "Long", Extra = "Wings", Bonus = { Sales = 0.08, Rush = 0.05 }, Order = 0 },
	{ Id = "CosmicCat", Name = "Cosmic Cat", Rarity = "Legendary", Shape = "Quad", Body = rgb(60, 50, 120), Accent = rgb(120, 240, 255), Ears = "Cat", Tail = "Long", Extra = "Stars", Bonus = { Speed = 0.06, Patience = 0.06 }, Order = 0 },
}

local byId: { [string]: Pet } = {}
for index, pet in list do
	pet.Order = index
	byId[pet.Id] = pet
end

local eggs: { Egg } = {
	{
		Id = "Meadow",
		Name = "Meadow Egg",
		Price = 400,
		Color = rgb(190, 240, 170),
		Spots = rgb(255, 255, 255),
		Odds = {
			{ Pet = "Chick", Weight = 32 },
			{ Pet = "Bunny", Weight = 28 },
			{ Pet = "Kitten", Weight = 24 },
			{ Pet = "Puppy", Weight = 10 },
			{ Pet = "Piglet", Weight = 6 },
		},
	},
	{
		Id = "Forest",
		Name = "Forest Egg",
		Price = 20000,
		Color = rgb(140, 200, 120),
		Spots = rgb(110, 80, 50),
		Odds = {
			{ Pet = "Puppy", Weight = 28 },
			{ Pet = "Frog", Weight = 26 },
			{ Pet = "Piglet", Weight = 16 },
			{ Pet = "Fox", Weight = 16 },
			{ Pet = "Panda", Weight = 10 },
			{ Pet = "Owl", Weight = 3 },
			{ Pet = "Unicorn", Weight = 1 },
		},
	},
	{
		Id = "Starry",
		Name = "Starry Egg",
		Price = 350000,
		Color = rgb(90, 80, 170),
		Spots = rgb(255, 230, 120),
		Odds = {
			{ Pet = "Fox", Weight = 26 },
			{ Pet = "Panda", Weight = 24 },
			{ Pet = "Penguin", Weight = 22 },
			{ Pet = "Owl", Weight = 14 },
			{ Pet = "Unicorn", Weight = 9 },
			{ Pet = "Dragon", Weight = 3 },
			{ Pet = "CosmicCat", Weight = 2 },
		},
	},
}

local eggById: { [string]: Egg } = {}
for _, egg in eggs do
	eggById[egg.Id] = egg
end

local GOLD_SUFFIX = "_Gold"

-- "Bunny_Gold" -> Pet, true      "Bunny" -> Pet, false      "Nope" -> nil, false
local function resolve(key: string): (Pet?, boolean)
	if typeof(key) ~= "string" then
		return nil, false
	end
	if string.sub(key, -#GOLD_SUFFIX) == GOLD_SUFFIX then
		return byId[string.sub(key, 1, -#GOLD_SUFFIX - 1)], true
	end
	return byId[key], false
end

return {
	List = list,
	ById = byId,
	Eggs = eggs,
	EggById = eggById,
	resolve = resolve,
	goldKey = function(id: string): string
		return id .. GOLD_SUFFIX
	end,

	StarterPet = "Chick",
	MaxEquipped = 3,
	MaxInventory = 60, -- total pets a player can hold
	GoldenCost = 5, -- copies of a pet needed to make a golden one
	GoldenMultiplier = 2.5,

	-- Selling a pet back gives this many "average sales" of coins (by rarity).
	SellServes = { Common = 2, Uncommon = 4, Rare = 8, Epic = 16, Legendary = 40 },

	-- Every FindInterval seconds, each equipped pet has FindChance (by rarity) to dig
	-- up FindServes average sales worth of coins.
	FindInterval = 40,
	FindChance = { Common = 0.15, Uncommon = 0.2, Rare = 0.25, Epic = 0.3, Legendary = 0.4 },
	FindServes = 2,
}
