-- Pets panel: "Eggs" (hatch with coins, odds shown) and "My Pets" (equip, make
-- golden, say goodbye).

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Theme = require(Shared.Config.Theme)
local Pets = require(Shared.Config.Pets)
local Characters = require(Shared.Config.Characters)
local Format = require(Shared.Modules.Format)
local Formulas = require(Shared.Modules.Formulas)
local PetBuilder = require(Shared.Modules.PetBuilder)
local Kit = require(script.Parent.Kit)
local State = require(script.Parent.Parent.Controllers.State)

local PetsPanel = {}

local function bonusText(key: string): string
	local parts = {}
	for kind, amount in Formulas.petBonus(key) do
		table.insert(parts, `+{Format.percent(amount)} {Characters.BonusLabels[kind] or kind}`)
	end
	table.sort(parts)
	return table.concat(parts, ", ")
end

local function oddsText(egg): string
	local total = 0
	for _, entry in egg.Odds do
		total += entry.Weight
	end
	local parts = {}
	for _, entry in egg.Odds do
		local pet = Pets.ById[entry.Pet]
		local percent = entry.Weight / total * 100
		table.insert(parts, `{pet.Name} {if percent < 1 then string.format("%.1f", percent) else string.format("%d", math.floor(percent + 0.5))}%`)
	end
	return table.concat(parts, " · ")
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

local function sortKey(key: string): number
	local pet, golden = Pets.resolve(key)
	if not pet then
		return 0
	end
	return Characters.Rarities[pet.Rarity].Order * 1000 + (if golden then 500 else 0) + (100 - pet.Order)
end

function PetsPanel.create(Hud)
	local content = Hud.newPanel("Pets", "🐾 PETS")
	local pages, selectTab = Hud.newTabs(content, { "My Pets", "Eggs" })

	-- Eggs ------------------------------------------------------------------------
	local eggScroll = Kit.scroll({ Size = UDim2.new(1, 0, 1, -26), Parent = pages.Eggs })
	Kit.text({
		Size = UDim2.new(1, 0, 0, 22),
		Position = UDim2.new(0, 0, 1, -22),
		Text = "Eggs cost coins you earn in the game. The chance for each pet is shown.",
		Font = Theme.BodyFont,
		TextSize = 13,
		TextColor3 = Theme.SubText,
		TextXAlignment = Enum.TextXAlignment.Center,
		Parent = pages.Eggs,
	})
	local eggRows = {}
	for index, egg in Pets.Eggs do
		local row = Kit.row(eggScroll, index, function()
			State.action("HatchEgg", egg.Id)
		end)
		row.Frame.Size = UDim2.new(1, 0, 0, 86)
		row.Icon.Text = ""
		row.Icon.BackgroundTransparency = 0
		row.Icon.BackgroundColor3 = egg.Color
		row.Icon.Size = UDim2.fromOffset(48, 62)
		row.Icon.Position = UDim2.fromOffset(14, 12)
		Kit.round(row.Icon, 24)
		Kit.stroke(row.Icon, 3, egg.Spots)
		row.Title.Text = egg.Name
		row.Subtitle.Text = oddsText(egg)
		row.Subtitle.Size = UDim2.new(1, -230, 0, 44)
		eggRows[egg.Id] = row
	end

	-- My Pets ---------------------------------------------------------------------
	local info = Kit.text({ Size = UDim2.new(1, 0, 0, 22), TextSize = 15, Parent = pages["My Pets"] })
	local petScroll = Kit.scroll({ Size = UDim2.new(1, 0, 1, -26), Position = UDim2.fromOffset(0, 26), Parent = pages["My Pets"] })
	local empty = Kit.text({
		Size = UDim2.new(1, 0, 0, 60),
		Text = "No pets yet! Hatch an egg in the Eggs tab.",
		TextXAlignment = Enum.TextXAlignment.Center,
		Visible = false,
		LayoutOrder = 0,
		Parent = petScroll,
	})
	local petRows: { [string]: any } = {}

	local function makePetRow(key: string)
		local row
		row = Kit.row(petScroll, 0, function()
			local profile = State.Profile
			if not profile then
				return
			end
			-- Same rule as the button label in refresh(): "Put Away" vs "Follow Me" / "Bring +1".
			local onTeam = equippedCount(profile, key)
			local full = #profile.EquippedPets >= Pets.MaxEquipped
			if onTeam > 0 and (onTeam >= (profile.Pets[key] or 0) or full) then
				State.action("UnequipPet", key)
			else
				State.action("EquipPet", key)
			end
		end)
		row.Frame.Size = UDim2.new(1, 0, 0, 84)
		row.Button.Size = UDim2.fromOffset(124, 38)
		row.Button.Position = UDim2.new(1, -10, 0, 6)
		row.Button.AnchorPoint = Vector2.new(1, 0)
		row.Button.TextSize = 17
		row.Icon.Text = ""
		PetBuilder.drawPortrait(row.Icon, key)
		local _, golden = Pets.resolve(key)
		if golden then
			row.Icon.BackgroundTransparency = 0
			row.Icon.BackgroundColor3 = Color3.fromRGB(255, 240, 180)
			Kit.round(row.Icon, 12)
		end
		row.Gold = Kit.button({
			Size = UDim2.fromOffset(60, 30),
			Position = UDim2.new(1, -74, 1, -6),
			AnchorPoint = Vector2.new(1, 1),
			Color = Theme.Orange,
			Text = "✨ Gold",
			TextSize = 13,
			Radius = 8,
			OnClick = function()
				State.action("MakeGolden", key)
			end,
			Parent = row.Frame,
		})
		row.Sell = Kit.button({
			Size = UDim2.fromOffset(60, 30),
			Position = UDim2.new(1, -10, 1, -6),
			AnchorPoint = Vector2.new(1, 1),
			Color = Theme.Red,
			Text = "Sell",
			TextSize = 13,
			Radius = 8,
			OnClick = function()
				State.action("SellPet", key)
			end,
			Parent = row.Frame,
		})
		petRows[key] = row
		return row
	end

	local function refresh(profile)
		for _, egg in Pets.Eggs do
			local row = eggRows[egg.Id]
			Kit.setButton(row.Button, `Hatch\n{Format.coins(egg.Price)}`, Theme.Green, profile.Coins >= egg.Price)
		end

		local total = 0
		for key, count in profile.Pets do
			total += count
			local pet, golden = Pets.resolve(key)
			if pet then
				local row = petRows[key] or makePetRow(key)
				row.Frame.LayoutOrder = -sortKey(key)
				local onTeam = equippedCount(profile, key)
				local titleText = if golden then `✨ Golden {pet.Name}` else pet.Name
				row.Title.Text = if count > 1 then `{titleText}  x{count}` else titleText
				row.Title.TextColor3 = if golden then Color3.fromRGB(214, 160, 20) else Characters.Rarities[pet.Rarity].Color
				row.Subtitle.Text = `{pet.Rarity}  •  {bonusText(key)}` .. (if onTeam > 0 then "\n🐾 Following you" else "")
				local full = #profile.EquippedPets >= Pets.MaxEquipped
				if onTeam > 0 and onTeam >= count then
					Kit.setButton(row.Button, "Put Away", Theme.Red, true)
				elseif onTeam > 0 then
					-- Some copies follow you, more could join.
					Kit.setButton(row.Button, if full then "Put Away" else "Bring +1", if full then Theme.Red else Theme.Blue, true)
				else
					Kit.setButton(row.Button, if full then "Team Full" else "Follow Me", Theme.Green, not full)
				end
				row.Gold.Visible = not golden
				Kit.setButton(row.Gold, `✨ {math.min(count, Pets.GoldenCost)}/{Pets.GoldenCost}`, Theme.Orange, count >= Pets.GoldenCost)
				Kit.setButton(row.Sell, "Sell", Theme.Red, total > 1 or count > 1)
			end
		end
		for key, row in petRows do
			if not profile.Pets[key] then
				row.Frame:Destroy()
				petRows[key] = nil
			end
		end
		empty.Visible = next(profile.Pets) == nil
		info.Text = `Following you: {#profile.EquippedPets}/{Pets.MaxEquipped}   •   Pet house: {total}/{Pets.MaxInventory}`
	end

	return {
		Frame = content.Parent,
		Opened = function(tab: string?)
			selectTab(tab or "My Pets")
		end,
		Refresh = refresh,
	}
end

return PetsPanel
