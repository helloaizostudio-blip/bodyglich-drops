-- Builds cute blocky animals out of plain parts (no asset IDs), plus a flat portrait
-- for the UI. Same pattern as BlockheadBuilder: every part is welded to an invisible
-- anchored Root sitting on the ground between the feet, facing Root.CFrame.LookVector.
-- Move the Root and the whole pet follows.

local Make = require(script.Parent.Make)
local Pets = require(script.Parent.Parent.Config.Pets)

local PetBuilder = {}

local DARK = Color3.fromRGB(35, 38, 58)
local WHITE = Color3.fromRGB(255, 255, 255)
local BLUSH = Color3.fromRGB(255, 140, 170)
local GOLD = Color3.fromRGB(255, 200, 50)
local GOLD_LIGHT = Color3.fromRGB(255, 236, 150)

PetBuilder.Height = 2.6 -- approximate top of the head, for placing labels above pets

local function block(root: BasePart, name: string, size: Vector3, offset: CFrame, color: Color3, props: { [string]: any }?)
	local merged = {
		Name = name,
		Size = size,
		Color = color,
		Material = Enum.Material.SmoothPlastic,
		TopSurface = Enum.SurfaceType.Smooth,
		BottomSurface = Enum.SurfaceType.Smooth,
		Anchored = false,
		CanCollide = false,
		CanQuery = false,
		CanTouch = false,
		Massless = true,
		CastShadow = false,
		CFrame = root.CFrame * offset,
		Parent = root,
	}
	if props then
		for key, value in props do
			merged[key] = value
		end
	end
	local part = Make("Part", merged)
	Make("Weld", { Part0 = root, Part1 = part, C0 = offset, Parent = part })
	return part
end

local function dot(parent, position: UDim2, size: UDim2, color: Color3, round: boolean?)
	local frame = Make("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = position,
		Size = size,
		BackgroundColor3 = color,
		BorderSizePixel = 0,
		Parent = parent,
	})
	Make("UICorner", { CornerRadius = UDim.new(if round == false then 0.25 else 1, 0), Parent = frame })
	return frame
end

-- Big shiny eyes, rosy cheeks and a little nose. Works on a SurfaceGui canvas or a UI frame.
function PetBuilder.drawFace(parent, pet)
	for _, x in { 0.3, 0.7 } do
		local eye = dot(parent, UDim2.fromScale(x, 0.45), UDim2.fromScale(0.2, 0.26), DARK)
		dot(eye, UDim2.fromScale(0.68, 0.3), UDim2.fromScale(0.38, 0.32), WHITE)
		local cheek = dot(parent, UDim2.fromScale(x + (if x < 0.5 then -0.12 else 0.12), 0.68), UDim2.fromScale(0.16, 0.09), BLUSH)
		cheek.BackgroundTransparency = 0.25
	end
	if pet.Extra ~= "Beak" then
		dot(parent, UDim2.fromScale(0.5, 0.66), UDim2.fromScale(0.12, 0.08), if pet.Ears == "Pig" then pet.Accent else DARK)
		-- A tiny "w" mouth made of two dots.
		dot(parent, UDim2.fromScale(0.46, 0.76), UDim2.fromScale(0.06, 0.04), DARK)
		dot(parent, UDim2.fromScale(0.54, 0.76), UDim2.fromScale(0.06, 0.04), DARK)
	end
end

local function colors(pet, golden: boolean)
	if golden then
		return GOLD, GOLD_LIGHT
	end
	return pet.Body, pet.Accent
end

local function addFace(head: BasePart, pet)
	local gui = Make("SurfaceGui", {
		Name = "Face",
		Face = Enum.NormalId.Front,
		CanvasSize = Vector2.new(100, 100),
		LightInfluence = 0.3,
		Parent = head,
	})
	local canvas = Make("Frame", { Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Parent = gui })
	PetBuilder.drawFace(canvas, pet)
end

local function ears(root: BasePart, pet, headTop: Vector3, headSize: Vector3, body: Color3, accent: Color3)
	local x = headSize.X * 0.3
	local kind = pet.Ears
	local function at(dx: number, dy: number, dz: number): CFrame
		return CFrame.new(headTop + Vector3.new(dx, dy, dz))
	end
	if kind == "Cat" then
		for _, side in { -1, 1 } do
			block(root, "Ear", Vector3.new(0.45, 0.5, 0.25), at(side * x, 0.22, 0) * CFrame.Angles(0, 0, side * -0.35), body)
			block(root, "EarInner", Vector3.new(0.22, 0.3, 0.05), at(side * x, 0.2, -0.14) * CFrame.Angles(0, 0, side * -0.35), accent)
		end
	elseif kind == "Bunny" then
		for _, side in { -1, 1 } do
			block(root, "Ear", Vector3.new(0.3, 1.0, 0.22), at(side * x * 0.7, 0.5, 0.05) * CFrame.Angles(0, 0, side * -0.12), body)
			block(root, "EarInner", Vector3.new(0.14, 0.7, 0.05), at(side * x * 0.7, 0.5, -0.07) * CFrame.Angles(0, 0, side * -0.12), accent)
		end
	elseif kind == "Dog" then
		for _, side in { -1, 1 } do
			block(root, "Ear", Vector3.new(0.3, 0.75, 0.45), at(side * (headSize.X / 2 + 0.1), -0.35, 0.05) * CFrame.Angles(0, 0, side * 0.2), accent:Lerp(body, 0.4))
		end
	elseif kind == "Round" then
		for _, side in { -1, 1 } do
			-- Cylinders run along X; turning them a quarter around Y makes a round ear facing forward.
			block(root, "Ear", Vector3.new(0.25, 0.45, 0.45), at(side * x, 0.15, 0.05) * CFrame.Angles(0, math.pi / 2, 0), if pet.Extra == "Mask" then accent else body, { Shape = Enum.PartType.Cylinder })
		end
	elseif kind == "Pig" then
		for _, side in { -1, 1 } do
			block(root, "Ear", Vector3.new(0.35, 0.3, 0.2), at(side * x, 0.08, -0.1) * CFrame.Angles(0.5, 0, side * -0.3), accent)
		end
	elseif kind == "Tuft" then
		for _, side in { -1, 1 } do
			block(root, "Tuft", Vector3.new(0.2, 0.35, 0.2), at(side * x * 0.8, 0.15, 0) * CFrame.Angles(0, 0, side * -0.4), accent:Lerp(body, 0.5))
		end
	end
end

local function quad(root: BasePart, pet, body: Color3, accent: Color3): BasePart
	for _, x in { -0.45, 0.45 } do
		for _, z in { -0.55, 0.55 } do
			block(root, "Leg", Vector3.new(0.38, 0.45, 0.38), CFrame.new(x, 0.22, z), body:Lerp(DARK, 0.12))
		end
	end
	block(root, "Body", Vector3.new(1.35, 1.0, 1.7), CFrame.new(0, 0.9, 0.05), body)
	if pet.Extra == "Belly" then
		block(root, "Belly", Vector3.new(0.9, 0.12, 1.2), CFrame.new(0, 0.42, 0.05), accent)
	end

	local headSize = Vector3.new(1.4, 1.25, 1.25)
	local headCenter = Vector3.new(0, 1.65, -0.75)
	local head = block(root, "Head", headSize, CFrame.new(headCenter), body)
	if pet.Extra == "Mask" then
		for _, side in { -1, 1 } do
			block(root, "Patch", Vector3.new(0.38, 0.42, 0.05), CFrame.new(headCenter + Vector3.new(side * 0.3, 0.06, -0.63)), accent, { Transparency = 0.15 })
		end
	end
	if pet.Ears == "Pig" then
		block(root, "Snout", Vector3.new(0.5, 0.36, 0.2), CFrame.new(headCenter + Vector3.new(0, -0.22, -0.7)), accent)
	end
	addFace(head, pet)
	ears(root, pet, headCenter + Vector3.new(0, headSize.Y / 2, 0), headSize, body, accent)

	if pet.Extra == "Horn" then
		block(root, "Horn", Vector3.new(0.18, 0.6, 0.18), CFrame.new(headCenter + Vector3.new(0, 0.9, -0.25)) * CFrame.Angles(-0.35, 0, 0), Color3.fromRGB(255, 215, 120), { Material = Enum.Material.Neon })
		block(root, "Mane", Vector3.new(0.3, 0.9, 0.9), CFrame.new(headCenter + Vector3.new(0, 0.15, 0.5)), accent)
	elseif pet.Extra == "Wings" then
		for _, side in { -1, 1 } do
			block(root, "Wing", Vector3.new(0.9, 0.12, 0.7), CFrame.new(side * 0.95, 1.4, 0.15) * CFrame.Angles(0, 0, side * 0.5), accent)
		end
		for _, z in { -0.1, 0.35 } do
			block(root, "Spike", Vector3.new(0.18, 0.3, 0.18), CFrame.new(0, 1.5, z), accent)
		end
	elseif pet.Extra == "Stars" then
		for index, offset in { Vector3.new(-0.4, 1.35, 0.3), Vector3.new(0.35, 1.25, -0.1), Vector3.new(0.1, 1.38, 0.6) } do
			block(root, "Star" .. index, Vector3.new(0.18, 0.18, 0.18), CFrame.new(offset) * CFrame.Angles(0, 0, math.pi / 4), accent, { Material = Enum.Material.Neon })
		end
	end

	local tail = pet.Tail
	if tail == "Long" then
		block(root, "Tail", Vector3.new(0.22, 0.22, 0.9), CFrame.new(0, 1.25, 1.1) * CFrame.Angles(0.7, 0, 0), if pet.Extra == "Stars" then accent else body)
	elseif tail == "Fluffy" then
		block(root, "Tail", Vector3.new(0.55, 0.55, 0.55), CFrame.new(0, 1.1, 1.0), if pet.Ears == "Bunny" then body else accent, { Shape = Enum.PartType.Ball })
	elseif tail == "Stub" then
		block(root, "Tail", Vector3.new(0.25, 0.25, 0.3), CFrame.new(0, 1.15, 0.95), body)
	elseif tail == "Curl" then
		block(root, "Tail", Vector3.new(0.3, 0.3, 0.3), CFrame.new(0, 1.15, 0.95), accent, { Shape = Enum.PartType.Ball })
	end
	return head
end

local function bird(root: BasePart, pet, body: Color3, accent: Color3): BasePart
	for _, x in { -0.3, 0.3 } do
		block(root, "Foot", Vector3.new(0.3, 0.12, 0.4), CFrame.new(x, 0.06, -0.1), Color3.fromRGB(255, 160, 40))
	end
	local bodySize = Vector3.new(1.4, 1.5, 1.3)
	block(root, "Body", bodySize, CFrame.new(0, 0.85, 0), body)
	block(root, "Belly", Vector3.new(0.95, 1.1, 0.1), CFrame.new(0, 0.75, -0.66), accent)
	for _, side in { -1, 1 } do
		block(root, "Wing", Vector3.new(0.15, 0.8, 0.8), CFrame.new(side * 0.75, 0.95, 0.05) * CFrame.Angles(0, 0, side * 0.15), body:Lerp(DARK, 0.15))
	end
	local headSize = Vector3.new(1.25, 1.1, 1.15)
	local headCenter = Vector3.new(0, 2.05, -0.05)
	local head = block(root, "Head", headSize, CFrame.new(headCenter), body)
	addFace(head, pet)
	if pet.Extra == "Beak" then
		block(root, "Beak", Vector3.new(0.32, 0.22, 0.3), CFrame.new(headCenter + Vector3.new(0, -0.18, -0.68)), Color3.fromRGB(255, 160, 40))
	end
	ears(root, pet, headCenter + Vector3.new(0, headSize.Y / 2, 0), headSize, body, accent)
	return head
end

-- Adds the pet's parts to an existing Root part. Returns the head.
function PetBuilder.attach(root: BasePart, pet, golden: boolean?): BasePart
	local body, accent = colors(pet, golden == true)
	local head
	if pet.Shape == "Bird" then
		head = bird(root, pet, body, accent)
	else
		head = quad(root, pet, body, accent)
	end
	if golden then
		Make("Sparkles", { SparkleColor = GOLD_LIGHT, Parent = head })
	end
	return head
end

function PetBuilder.newRoot(cframe: CFrame): BasePart
	return Make("Part", {
		Name = "Root",
		Size = Vector3.new(1.5, 0.2, 1.5),
		Transparency = 1,
		Anchored = true,
		CanCollide = false,
		CanQuery = false,
		CanTouch = false,
		CFrame = cframe,
	})
end

-- A standing pet model. `key` is a pet id or a golden key ("Bunny_Gold").
function PetBuilder.build(key: string, cframe: CFrame): Model?
	local pet, golden = Pets.resolve(key)
	if not pet then
		return nil
	end
	local model = Instance.new("Model")
	model.Name = key
	local root = PetBuilder.newRoot(cframe)
	root.Parent = model
	model.PrimaryPart = root
	PetBuilder.attach(root, pet, golden)
	return model
end

-- A flat head-and-ears portrait for the UI (fills `parent`).
function PetBuilder.drawPortrait(parent: GuiObject, key: string)
	local pet, golden = Pets.resolve(key)
	if not pet then
		return
	end
	local body, accent = colors(pet, golden)
	local function earFrame(x: number, y: number, w: number, h: number, color: Color3, rotation: number)
		local ear = Make("Frame", {
			AnchorPoint = Vector2.new(0.5, 0.5),
			Position = UDim2.fromScale(x, y),
			Size = UDim2.fromScale(w, h),
			Rotation = rotation,
			BackgroundColor3 = color,
			BorderSizePixel = 0,
			Parent = parent,
		})
		Make("UICorner", { CornerRadius = UDim.new(0.3, 0), Parent = ear })
		Make("UIStroke", { Thickness = 2, Color = DARK, Parent = ear })
	end
	local ears = pet.Ears
	for _, side in { -1, 1 } do
		local x = 0.5 + side * 0.25
		if ears == "Bunny" then
			earFrame(0.5 + side * 0.16, 0.2, 0.16, 0.42, body, side * 8)
		elseif ears == "Cat" then
			earFrame(x, 0.26, 0.24, 0.24, body, 45)
		elseif ears == "Dog" then
			earFrame(0.5 + side * 0.38, 0.52, 0.16, 0.36, accent:Lerp(body, 0.4), side * -12)
		elseif ears == "Round" then
			earFrame(x, 0.26, 0.22, 0.22, if pet.Extra == "Mask" then accent else body, 0)
		elseif ears == "Pig" then
			earFrame(x, 0.28, 0.2, 0.16, accent, side * 20)
		elseif ears == "Tuft" then
			earFrame(0.5 + side * 0.18, 0.22, 0.1, 0.18, accent:Lerp(body, 0.5), side * 25)
		end
	end
	local head = Make("Frame", {
		Name = "Head",
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.58),
		Size = UDim2.fromScale(0.78, 0.68),
		BackgroundColor3 = body,
		BorderSizePixel = 0,
		Parent = parent,
	})
	Make("UICorner", { CornerRadius = UDim.new(0.35, 0), Parent = head })
	Make("UIStroke", { Thickness = 2, Color = DARK, Parent = head })
	if pet.Extra == "Mask" then
		for _, side in { -1, 1 } do
			local patch = dot(head, UDim2.fromScale(0.5 + side * 0.2, 0.45), UDim2.fromScale(0.3, 0.34), accent)
			patch.BackgroundTransparency = 0.1
		end
	end
	if pet.Extra == "Horn" then
		earFrame(0.5, 0.14, 0.08, 0.2, Color3.fromRGB(255, 215, 120), 0)
	end
	PetBuilder.drawFace(head, { Ears = pet.Ears, Extra = pet.Extra, Accent = accent })
	if pet.Extra == "Beak" then
		dot(head, UDim2.fromScale(0.5, 0.7), UDim2.fromScale(0.18, 0.12), Color3.fromRGB(255, 160, 40), false)
	end
end

return PetBuilder
