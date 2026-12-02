-- Animal pets: hatching eggs, equipping, making golden pets, selling, and the little
-- "your pet found coins!" surprise. Eggs cost in-game coins only (never Robux), and
-- the odds are shown in the egg shop.
--
-- The pets a player has equipped are published as the player attribute "Pets"
-- ("Chick,Bunny_Gold"), and every client draws and animates them locally.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Pets = require(Shared.Config.Pets)
local Formulas = require(Shared.Modules.Formulas)
local Signal = require(Shared.Modules.Signal)
local DataService = require(script.Parent.DataService)
local EconomyService = require(script.Parent.EconomyService)
local Remotes = require(script.Parent.Remotes)

local PetService = {
	Hatched = Signal.new(), -- (player, petId, eggId)
}

local rng = Random.new()

local function totalPets(profile): number
	local total = 0
	for _, count in profile.Pets do
		total += count
	end
	return total
end

local function publish(player: Player)
	local profile = DataService.get(player)
	if profile then
		local text = table.concat(profile.EquippedPets, ",")
		if player:GetAttribute("Pets") ~= text then
			player:SetAttribute("Pets", text)
		end
	end
end

local function equippedCount(profile, key: string): number
	local count = 0
	for _, equipped in profile.EquippedPets do
		if equipped == key then
			count += 1
		end
	end
	return count
end

-- After a pet count drops, unequip copies the player no longer has.
local function trimEquipped(profile, key: string)
	local have = profile.Pets[key] or 0
	while equippedCount(profile, key) > have do
		local index = table.find(profile.EquippedPets, key)
		if not index then
			break
		end
		table.remove(profile.EquippedPets, index)
	end
end

local function addPet(player: Player, profile, key: string)
	profile.Pets[key] = (profile.Pets[key] or 0) + 1
	if #profile.EquippedPets < Pets.MaxEquipped then
		table.insert(profile.EquippedPets, key)
	end
	DataService.markDirty(player)
	publish(player)
end

local function roll(egg): string
	local total = 0
	for _, entry in egg.Odds do
		total += entry.Weight
	end
	local pick = rng:NextNumber() * total
	for _, entry in egg.Odds do
		pick -= entry.Weight
		if pick <= 0 then
			return entry.Pet
		end
	end
	return egg.Odds[#egg.Odds].Pet
end

local function hatch(player: Player, eggId: any)
	local profile = DataService.get(player)
	local egg = typeof(eggId) == "string" and Pets.EggById[eggId]
	if not profile or not egg then
		return false, "Unknown egg"
	end
	if totalPets(profile) >= Pets.MaxInventory then
		return false, "Your pet house is full! Sell or merge some pets."
	end
	if not EconomyService.trySpend(player, egg.Price) then
		return false, "Not enough coins"
	end
	local petId = roll(egg)
	addPet(player, profile, petId)
	profile.Stats.Hatched += 1
	local pet = Pets.ById[petId]
	Remotes.notify(player, "Hatched", { Pet = petId, Egg = egg.Id })
	if pet.Rarity == "Legendary" or pet.Rarity == "Epic" then
		Remotes.notifyAll("Toast", {
			Text = `🥚 {player.DisplayName} hatched a {pet.Rarity} {pet.Name}!`,
			Kind = "Reward",
		})
	end
	PetService.Hatched:Fire(player, petId, egg.Id)
	return true
end

local function equip(player: Player, key: any)
	local profile = DataService.get(player)
	if not profile or typeof(key) ~= "string" or not Pets.resolve(key) then
		return false, "Unknown pet"
	end
	if (profile.Pets[key] or 0) <= equippedCount(profile, key) then
		return false, "No more of this pet to equip"
	end
	if #profile.EquippedPets >= Pets.MaxEquipped then
		return false, `You can bring {Pets.MaxEquipped} pets at a time`
	end
	table.insert(profile.EquippedPets, key)
	DataService.markDirty(player)
	publish(player)
	return true
end

local function unequip(player: Player, key: any)
	local profile = DataService.get(player)
	if not profile or typeof(key) ~= "string" then
		return false, "Unknown pet"
	end
	local index = table.find(profile.EquippedPets, key)
	if not index then
		return false, "That pet is not following you"
	end
	table.remove(profile.EquippedPets, index)
	DataService.markDirty(player)
	publish(player)
	return true
end

local function makeGolden(player: Player, petId: any)
	local profile = DataService.get(player)
	local pet, golden = Pets.resolve(petId)
	if not profile or not pet or golden then
		return false, "Pick a normal pet to make golden"
	end
	if (profile.Pets[petId] or 0) < Pets.GoldenCost then
		return false, `You need {Pets.GoldenCost} of this pet`
	end
	profile.Pets[petId] -= Pets.GoldenCost
	if profile.Pets[petId] <= 0 then
		profile.Pets[petId] = nil
	end
	local wasEquipped = equippedCount(profile, petId) > 0
	trimEquipped(profile, petId)
	local goldKey = Pets.goldKey(petId)
	profile.Pets[goldKey] = (profile.Pets[goldKey] or 0) + 1
	if wasEquipped and #profile.EquippedPets < Pets.MaxEquipped then
		table.insert(profile.EquippedPets, goldKey)
	end
	DataService.markDirty(player)
	publish(player)
	Remotes.notify(player, "Hatched", { Pet = goldKey, Golden = true })
	return true
end

local function sell(player: Player, key: any)
	local profile = DataService.get(player)
	local pet, golden = Pets.resolve(key)
	if not profile or not pet then
		return false, "Unknown pet"
	end
	if (profile.Pets[key] or 0) <= 0 then
		return false, "You do not have this pet"
	end
	if totalPets(profile) <= 1 then
		return false, "Keep at least one pet!"
	end
	profile.Pets[key] -= 1
	if profile.Pets[key] <= 0 then
		profile.Pets[key] = nil
	end
	trimEquipped(profile, key)
	local serves = Pets.SellServes[pet.Rarity] * (if golden then Pets.GoldenCost else 1)
	local coins = serves * Formulas.serveWorth(profile)
	EconomyService.addCoins(player, coins)
	DataService.markDirty(player)
	publish(player)
	return true, `Said goodbye to {pet.Name}. +{coins} coins`
end

-- Every so often an equipped pet digs up a few coins. A small, cute surprise.
local function petFinds()
	for player, profile in DataService.all() do
		if player.Parent and player.Character then
			for index, key in profile.EquippedPets do
				local pet = Pets.resolve(key)
				local chance = pet and Pets.FindChance[pet.Rarity] or 0
				if pet and rng:NextNumber() < chance then
					local coins = math.max(1, math.floor(Pets.FindServes * Formulas.serveWorth(profile)))
					EconomyService.addCoins(player, coins)
					Remotes.notify(player, "PetFind", { Slot = index, Pet = key, Coins = coins })
					break -- at most one find per player per round
				end
			end
		end
	end
end

function PetService.Init() end

function PetService.Start()
	DataService.Loaded:Connect(publish)
	for player in DataService.all() do
		publish(player)
	end
	Players.PlayerRemoving:Connect(function(player)
		player:SetAttribute("Pets", nil)
	end)

	Remotes.register("HatchEgg", hatch)
	Remotes.register("EquipPet", equip)
	Remotes.register("UnequipPet", unequip)
	Remotes.register("MakeGolden", makeGolden)
	Remotes.register("SellPet", sell)

	task.spawn(function()
		while true do
			task.wait(Pets.FindInterval)
			local ok, err = pcall(petFinds)
			if not ok then
				warn("[PetService] pet finds failed: " .. tostring(err))
			end
		end
	end)
end

return PetService
