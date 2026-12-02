-- The egg-hatching moment: the egg wobbles, cracks with a flash, and the new pet pops
-- out with its name and rarity. Also used when a pet turns golden.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Theme = require(Shared.Config.Theme)
local Pets = require(Shared.Config.Pets)
local Characters = require(Shared.Config.Characters)
local Format = require(Shared.Modules.Format)
local Formulas = require(Shared.Modules.Formulas)
local PetBuilder = require(Shared.Modules.PetBuilder)
local Kit = require(script.Parent.Kit)

local HatchView = {}

local overlay: TextButton
local egg: Frame
local flash: Frame
local reveal: Frame
local portrait: Frame
local title: TextLabel
local subtitle: TextLabel
local closeButton: TextButton
local queue = {}
local busy = false

local function bonusText(key: string): string
	local parts = {}
	for kind, amount in Formulas.petBonus(key) do
		table.insert(parts, `+{Format.percent(amount)} {Characters.BonusLabels[kind] or kind}`)
	end
	table.sort(parts)
	return table.concat(parts, ", ")
end

local function finish()
	overlay.Visible = false
	busy = false
	local nextItem = table.remove(queue, 1)
	if nextItem then
		HatchView.show(nextItem.Key, nextItem.EggId, nextItem.Golden)
	end
end

function HatchView.show(key: string, eggId: string?, golden: boolean?)
	if busy then
		table.insert(queue, { Key = key, EggId = eggId, Golden = golden })
		return
	end
	local pet, isGolden = Pets.resolve(key)
	if not pet then
		return
	end
	busy = true
	local eggDef = eggId and Pets.EggById[eggId]
	overlay.Visible = true
	reveal.Visible = false
	closeButton.Visible = false
	flash.BackgroundTransparency = 1

	egg.Visible = true
	egg.Rotation = 0
	egg.BackgroundColor3 = if golden then Color3.fromRGB(255, 200, 50) elseif eggDef then eggDef.Color else Theme.Yellow
	local spots = egg:FindFirstChild("Spots")
	if spots then
		for _, spot in spots:GetChildren() do
			if spot:IsA("Frame") then
				spot.BackgroundColor3 = if eggDef then eggDef.Spots else Theme.White
			end
		end
	end

	task.spawn(function()
		-- Wobble, faster and faster.
		for index = 1, 6 do
			local angle = if index % 2 == 0 then -14 else 14
			Kit.tween(egg, 0.16 - index * 0.012, { Rotation = angle })
			Kit.playSound("Click", 0.8 + index * 0.08)
			task.wait(0.17 - index * 0.012)
		end
		egg.Rotation = 0
		task.wait(0.15)

		-- Crack!
		flash.BackgroundTransparency = 0
		Kit.playSound("LevelUp")
		egg.Visible = false

		for _, child in portrait:GetChildren() do
			child:Destroy()
		end
		PetBuilder.drawPortrait(portrait, key)
		local rarityColor = Characters.Rarities[pet.Rarity].Color
		title.Text = if isGolden then `✨ Golden {pet.Name}! ✨` else `You hatched a {pet.Name}!`
		title.TextColor3 = if isGolden then Color3.fromRGB(255, 205, 60) else rarityColor
		subtitle.Text = `{pet.Rarity}  •  {bonusText(key)}`
		reveal.Visible = true
		local pop = reveal:FindFirstChild("Pop") :: UIScale
		pop.Scale = 0.3
		Kit.tween(pop, 0.35, { Scale = 1 }, Enum.EasingStyle.Back)
		Kit.tween(flash, 0.6, { BackgroundTransparency = 1 })
		task.wait(0.5)
		closeButton.Visible = true
	end)
end

function HatchView.create(Hud)
	overlay = Kit.make("TextButton", {
		Name = "HatchView",
		Size = UDim2.fromScale(1, 1),
		BackgroundColor3 = Color3.new(0, 0, 0),
		BackgroundTransparency = 0.35,
		AutoButtonColor = false,
		Text = "",
		Modal = true,
		Visible = false,
		ZIndex = 60,
		Parent = Hud.Root,
	})

	egg = Kit.frame({
		Name = "Egg",
		Size = UDim2.fromOffset(170, 220),
		Position = UDim2.fromScale(0.5, 0.45),
		AnchorPoint = Vector2.new(0.5, 0.5),
		ZIndex = 61,
		Parent = overlay,
	})
	Kit.round(egg, 85)
	Kit.stroke(egg, 4)
	local spots = Kit.frame({ Name = "Spots", Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, ZIndex = 62, Parent = egg })
	for _, spot in { { 0.3, 0.3, 30 }, { 0.68, 0.42, 38 }, { 0.42, 0.66, 26 }, { 0.7, 0.75, 20 }, { 0.25, 0.55, 18 } } do
		local dot = Kit.frame({
			Size = UDim2.fromOffset(spot[3], spot[3]),
			Position = UDim2.fromScale(spot[1], spot[2]),
			AnchorPoint = Vector2.new(0.5, 0.5),
			ZIndex = 62,
			Parent = spots,
		})
		Kit.round(dot, spot[3] // 2)
	end

	reveal = Kit.frame({
		Name = "Reveal",
		Size = UDim2.fromOffset(520, 360),
		Position = UDim2.fromScale(0.5, 0.47),
		AnchorPoint = Vector2.new(0.5, 0.5),
		BackgroundTransparency = 1,
		ZIndex = 61,
		Visible = false,
		Parent = overlay,
	})
	Kit.make("UIScale", { Name = "Pop", Parent = reveal })
	local glow = Kit.frame({
		Size = UDim2.fromOffset(230, 230),
		Position = UDim2.new(0.5, 0, 0, 115),
		AnchorPoint = Vector2.new(0.5, 0.5),
		BackgroundColor3 = Theme.Yellow,
		BackgroundTransparency = 0.6,
		ZIndex = 61,
		Parent = reveal,
	})
	Kit.round(glow, 115)
	portrait = Kit.frame({
		Name = "Portrait",
		Size = UDim2.fromOffset(170, 170),
		Position = UDim2.new(0.5, 0, 0, 115),
		AnchorPoint = Vector2.new(0.5, 0.5),
		BackgroundTransparency = 1,
		ZIndex = 62,
		Parent = reveal,
	})
	title = Kit.title({ Size = UDim2.new(1, 0, 0, 50), Position = UDim2.fromOffset(0, 236), Text = "", TextSize = 36, TextScaled = true, ZIndex = 62, Parent = reveal })
	Kit.make("UITextSizeConstraint", { MaxTextSize = 36, MinTextSize = 16, Parent = title })
	subtitle = Kit.title({ Size = UDim2.new(1, 0, 0, 30), Position = UDim2.fromOffset(0, 290), Text = "", TextSize = 20, ZIndex = 62, Parent = reveal })

	flash = Kit.frame({
		Name = "Flash",
		Size = UDim2.fromScale(1, 1),
		BackgroundColor3 = Theme.White,
		BackgroundTransparency = 1,
		ZIndex = 63,
		Active = false,
		Parent = overlay,
	})

	closeButton = Kit.button({
		Size = UDim2.fromOffset(220, 58),
		Position = UDim2.new(0.5, 0, 0.47, 200),
		AnchorPoint = Vector2.new(0.5, 0),
		Text = "Yay! 💖",
		TextSize = 26,
		ZIndex = 64,
		Visible = false,
		OnClick = finish,
		Parent = overlay,
	})
end

return HatchView
