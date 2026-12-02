-- Draws and animates everyone's pets on this client, plus the ambient critters
-- (butterflies around the plaza and park, little animals wandering the Pet Park).
--
-- The server only says which pets a player has equipped (player attribute "Pets").
-- All models live in a local folder and are moved here every frame, so pets cost
-- the server and the network nothing. Nothing in this file affects gameplay.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Make = require(Shared.Modules.Make)
local Theme = require(Shared.Config.Theme)
local PetBuilder = require(Shared.Modules.PetBuilder)
local Kit = require(script.Parent.Parent.UI.Kit)

local PetRenderer = {}

local localPlayer = Players.LocalPlayer
local folder: Folder
local records: { [Player]: any } = {}
local rayParams = RaycastParams.new()
rayParams.FilterType = Enum.RaycastFilterType.Exclude

-- Where each pet walks, relative to its owner (+Z is behind the player).
local SLOTS = { Vector3.new(-3.2, 0, 3.2), Vector3.new(3.2, 0, 3.2), Vector3.new(0, 0, 5.4) }
local FOLLOW_SPEED = 7
local CRITTER_RANGE = 220 -- critters only animate when the camera is this close

local function refreshFilter()
	local ignore = { folder }
	local npcs = Workspace:FindFirstChild("NPCs")
	if npcs then
		table.insert(ignore, npcs)
	end
	for _, player in Players:GetPlayers() do
		if player.Character then
			table.insert(ignore, player.Character)
		end
	end
	rayParams.FilterDescendantsInstances = ignore
end

local function groundBelow(position: Vector3, fallback: number): number
	local result = Workspace:Raycast(position + Vector3.new(0, 3.5, 0), Vector3.new(0, -30, 0), rayParams)
	return if result then result.Position.Y else fallback
end

---------------------------------------------------------------------------------------
-- Little reactions
---------------------------------------------------------------------------------------

local function popText(root: BasePart, text: string, color: Color3?)
	local gui = Make("BillboardGui", {
		Size = UDim2.fromScale(4, 1.4),
		StudsOffset = Vector3.new(0, PetBuilder.Height + 0.6, 0),
		AlwaysOnTop = true,
		MaxDistance = 80,
		LightInfluence = 0,
		Parent = root,
	})
	local label = Make("TextLabel", {
		Size = UDim2.fromScale(1, 1),
		BackgroundTransparency = 1,
		Text = text,
		TextScaled = true,
		Font = Theme.Font,
		TextColor3 = color or Theme.Pink,
		Parent = gui,
	})
	local stroke = Make("UIStroke", { Thickness = 2, Color = Theme.Dark, Parent = label })
	Kit.tween(gui, 1, { StudsOffset = Vector3.new(0, PetBuilder.Height + 2.6, 0) })
	task.delay(0.55, function()
		Kit.tween(label, 0.45, { TextTransparency = 1 })
		Kit.tween(stroke, 0.45, { Transparency = 1 })
	end)
	task.delay(1.05, function()
		gui:Destroy()
	end)
end

local HAPPY = { "💖", "💕", "✨", "🎵", "💛" }

-- Makes the local player's pet in `slot` (or all of them) hop and show something cute.
-- Pass text = false for just a hop.
function PetRenderer.react(slot: number?, text: (string | boolean)?, color: Color3?)
	local record = records[localPlayer]
	if not record then
		return
	end
	for index, pet in record.Pets do
		if slot == nil or slot == index then
			pet.JumpStart = os.clock()
			if text ~= false then
				popText(pet.Root, if typeof(text) == "string" then text else HAPPY[math.random(1, #HAPPY)], color)
			end
		end
	end
end

---------------------------------------------------------------------------------------
-- Player pets
---------------------------------------------------------------------------------------

local function clear(record)
	for _, pet in record.Pets do
		pet.Model:Destroy()
	end
	record.Pets = {}
end

local function rebuild(player: Player)
	local record = records[player]
	if not record then
		record = { Pets = {}, Text = nil }
		records[player] = record
	end
	local text = player:GetAttribute("Pets")
	if typeof(text) ~= "string" then
		text = ""
	end
	if record.Text == text then
		return
	end
	record.Text = text
	clear(record)

	local character = player.Character
	local rootPart = character and character:FindFirstChild("HumanoidRootPart")
	local start = if rootPart then rootPart.CFrame.Position else Vector3.new(0, 5, 0)
	for index, key in string.split(text, ",") do
		if key ~= "" and SLOTS[index] then
			local model = PetBuilder.build(key, CFrame.new(start))
			if model then
				model.Name = player.Name .. "_" .. key
				model.Parent = folder
				table.insert(record.Pets, {
					Key = key,
					Model = model,
					Root = model.PrimaryPart,
					Slot = index,
					Position = start,
					Ground = start.Y - 3,
					NextRay = 0,
					Phase = math.random() * 6,
					JumpStart = -10,
				})
			end
		end
	end
end

local function watchPlayer(player: Player)
	rebuild(player)
	player:GetAttributeChangedSignal("Pets"):Connect(function()
		rebuild(player)
	end)
	player.CharacterAdded:Connect(function()
		task.wait(0.2)
		refreshFilter()
		local record = records[player]
		if record then
			record.Text = nil -- respawn: rebuild at the new position
			rebuild(player)
		end
	end)
end

local function stepPets(dt: number, now: number)
	for player, record in records do
		local character = player.Character
		local rootPart = character and character:FindFirstChild("HumanoidRootPart")
		if rootPart and #record.Pets > 0 then
			local ownerCFrame = rootPart.CFrame
			local look = Vector3.new(ownerCFrame.LookVector.X, 0, ownerCFrame.LookVector.Z)
			if look.Magnitude < 0.01 then
				look = Vector3.new(0, 0, -1)
			end
			local flatOwner = CFrame.lookAt(rootPart.CFrame.Position, rootPart.CFrame.Position + look)
			for _, pet in record.Pets do
				local target = flatOwner:PointToWorldSpace(SLOTS[pet.Slot])
				local flatTarget = Vector3.new(target.X, 0, target.Z)
				local flatPos = Vector3.new(pet.Position.X, 0, pet.Position.Z)
				local gap = (flatTarget - flatPos).Magnitude
				if gap > 45 then
					flatPos = flatTarget -- teleported: snap
				else
					flatPos = flatPos:Lerp(flatTarget, 1 - math.exp(-dt * FOLLOW_SPEED))
				end

				if now >= pet.NextRay then
					pet.NextRay = now + 0.12
					pet.Ground = groundBelow(Vector3.new(flatPos.X, rootPart.CFrame.Position.Y, flatPos.Z), rootPart.CFrame.Position.Y - 3)
				end

				local moving = gap > 0.6
				local hop = if moving
					then math.abs(math.sin(now * 11 + pet.Phase)) * 0.55
					else math.sin(now * 2.2 + pet.Phase) * 0.06 + 0.06
				local jump = now - pet.JumpStart
				if jump < 0.45 then
					hop += math.sin(jump / 0.45 * math.pi) * 1.6
				end
				local position = Vector3.new(flatPos.X, pet.Ground + hop, flatPos.Z)
				pet.Position = position

				local facing = if moving then flatTarget - flatPos else look
				if facing.Magnitude < 0.01 then
					facing = look
				end
				pet.Root.CFrame = CFrame.lookAt(position, position + facing.Unit)
			end
		end
	end
end

---------------------------------------------------------------------------------------
-- Ambient critters
---------------------------------------------------------------------------------------

local butterflies = {}
local wanderers = {}

local BUTTERFLY_COLORS = {
	Color3.fromRGB(255, 150, 200),
	Color3.fromRGB(150, 200, 255),
	Color3.fromRGB(255, 220, 100),
	Color3.fromRGB(190, 150, 255),
	Color3.fromRGB(150, 240, 190),
}

local function addButterfly(anchor: Vector3, radius: number, index: number)
	local color = BUTTERFLY_COLORS[(index - 1) % #BUTTERFLY_COLORS + 1]
	local function piece(name: string, size: Vector3, partColor: Color3)
		return Make("Part", {
			Name = name,
			Size = size,
			Color = partColor,
			Material = Enum.Material.Neon,
			Anchored = true,
			CanCollide = false,
			CanQuery = false,
			CanTouch = false,
			CastShadow = false,
			Parent = folder,
		})
	end
	table.insert(butterflies, {
		Anchor = anchor,
		Radius = radius,
		Speed = 0.25 + (index % 5) * 0.06,
		Phase = index * 1.7,
		Body = piece("ButterflyBody", Vector3.new(0.12, 0.12, 0.5), Theme.Dark),
		Left = piece("WingL", Vector3.new(0.6, 0.05, 0.5), color),
		Right = piece("WingR", Vector3.new(0.6, 0.05, 0.5), color),
	})
end

local function stepButterflies(now: number, cameraPos: Vector3)
	for _, fly in butterflies do
		if (fly.Anchor - cameraPos).Magnitude < CRITTER_RANGE then
			local t = now * fly.Speed + fly.Phase
			local position = fly.Anchor
				+ Vector3.new(math.cos(t) * fly.Radius, 3.5 + math.sin(t * 2.3) * 1.2, math.sin(t * 1.4) * fly.Radius)
			local ahead = fly.Anchor
				+ Vector3.new(math.cos(t + 0.05) * fly.Radius, 3.5 + math.sin((t + 0.05) * 2.3) * 1.2, math.sin((t + 0.05) * 1.4) * fly.Radius)
			local base = CFrame.lookAt(position, ahead)
			local flap = math.sin(now * 18 + fly.Phase) * 0.9
			fly.Body.CFrame = base
			fly.Left.CFrame = base * CFrame.Angles(0, 0, flap) * CFrame.new(-0.32, 0, 0)
			fly.Right.CFrame = base * CFrame.Angles(0, 0, -flap) * CFrame.new(0.32, 0, 0)
		end
	end
end

local function addWanderer(key: string, center: Vector3, radius: number, seed: number)
	local rng = Random.new(seed)
	local start = center + Vector3.new(rng:NextNumber(-radius, radius) * 0.6, 0, rng:NextNumber(-radius, radius) * 0.6)
	local model = PetBuilder.build(key, CFrame.new(start))
	if not model then
		return
	end
	model.Parent = folder
	table.insert(wanderers, {
		Root = model.PrimaryPart,
		Center = center,
		Radius = radius,
		Rng = rng,
		Position = start,
		Target = start,
		WaitUntil = 0,
		Phase = rng:NextNumber(0, 6),
	})
end

local function stepWanderers(dt: number, now: number, cameraPos: Vector3)
	for _, critter in wanderers do
		if (critter.Center - cameraPos).Magnitude < CRITTER_RANGE then
			local toTarget = Vector3.new(critter.Target.X - critter.Position.X, 0, critter.Target.Z - critter.Position.Z)
			if toTarget.Magnitude < 0.3 then
				if now >= critter.WaitUntil then
					local angle = critter.Rng:NextNumber(0, math.pi * 2)
					local distance = critter.Rng:NextNumber(0, critter.Radius)
					critter.Target = critter.Center + Vector3.new(math.cos(angle) * distance, 0, math.sin(angle) * distance)
					critter.WaitUntil = now + critter.Rng:NextNumber(1.5, 5)
				end
				local idle = math.sin(now * 2 + critter.Phase) * 0.05 + 0.05
				local position = Vector3.new(critter.Position.X, critter.Center.Y + idle, critter.Position.Z)
				critter.Root.CFrame = CFrame.lookAt(position, position + critter.Root.CFrame.LookVector * Vector3.new(1, 0, 1))
			else
				local stepSize = math.min(toTarget.Magnitude, dt * 4)
				local flat = critter.Position + toTarget.Unit * stepSize
				critter.Position = Vector3.new(flat.X, critter.Center.Y, flat.Z)
				local hop = math.abs(math.sin(now * 9 + critter.Phase)) * 0.7
				local position = critter.Position + Vector3.new(0, hop, 0)
				critter.Root.CFrame = CFrame.lookAt(position, position + toTarget.Unit)
			end
		end
	end
end

local function setupCritters()
	local town = Workspace:WaitForChild("Town", 60)
	if not town then
		return
	end
	-- Butterflies around the plaza fountain and its flower beds.
	for index = 1, 6 do
		addButterfly(Vector3.new(0, 0.2, 0), 14 + index * 4, index)
	end
	local park = town:WaitForChild("PetPark", 30)
	if not park then
		return
	end
	local center = park:GetAttribute("Center")
	local radius = park:GetAttribute("Radius") or 30
	if typeof(center) ~= "Vector3" then
		return
	end
	center = Vector3.new(center.X, 0.2, center.Z)
	for index = 1, 6 do
		addButterfly(center, 8 + index * 3, index + 10)
	end
	for index, key in { "Chick", "Chick", "Bunny", "Chick", "Bunny", "Piglet" } do
		addWanderer(key, center, radius * 0.75, index * 31)
	end
end

---------------------------------------------------------------------------------------

function PetRenderer.Start()
	folder = Make("Folder", { Name = "ClientPets", Parent = Workspace })
	refreshFilter()

	Players.PlayerAdded:Connect(watchPlayer)
	for _, player in Players:GetPlayers() do
		watchPlayer(player)
	end
	Players.PlayerRemoving:Connect(function(player)
		local record = records[player]
		if record then
			clear(record)
			records[player] = nil
		end
		task.defer(refreshFilter)
	end)

	task.spawn(setupCritters)

	RunService.RenderStepped:Connect(function(dt)
		local now = os.clock()
		stepPets(dt, now)
		local camera = Workspace.CurrentCamera
		local cameraPos = if camera then camera.CFrame.Position else Vector3.zero
		stepButterflies(now, cameraPos)
		stepWanderers(dt, now, cameraPos)
	end)
end

return PetRenderer
