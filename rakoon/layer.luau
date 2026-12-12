--!nonstrict

local PET = 96
local SPEED = 40
local SPRITE_ROOM = (220 - PET) / 2

local IDLE_FRAMES = {
  "frames/idle_00.png",
  "frames/idle_01.png",
  "frames/idle_02.png",
  "frames/idle_03.png",
}
local WALK_FRAMES = {
  "frames/walk_00.png",
  "frames/walk_01.png",
  "frames/walk_02.png",
  "frames/walk_03.png",
  "frames/walk_04.png",
  "frames/walk_05.png",
}
local LOOK_FRAMES = {
  "frames/look_00.png",
  "frames/look_01.png",
}
local BLINK_FRAMES = {
  "frames/blink_00.png",
  "frames/blink_01.png",
}

local IDLE_FRAME_MS = 828
local WALK_FRAME_MS = 117
local LOOK_FRAME_MS = 400
local BLINK_FRAME_MS = 150
local WALK_MAX_SECONDS = 6

local pos = { x = 0, y = 0 }
local dir = { x = 0, y = 0 }

local state = "idle"
local stateT = 0
local duration = 3
local frameIdx = 0
local frameT = 0
local walkDist = 0
local walkTarget = 0
local blinkIdx = -1
local blinkT = 0
local blinkClock = 0
local nextBlink = 3
local dirty = true
local mood = tonumber(noctalia.state.get("mood")) or 50

local function rand(a, b)
  return a + math.random() * (b - a)
end

local function walkChance()
  if mood < 30 then return 0.25 end
  if mood > 70 then return 0.75 end
  return 0.5
end

local function currentFrame()
  if blinkIdx >= 0 then return BLINK_FRAMES[blinkIdx + 1] end
  if state == "walk" then return WALK_FRAMES[frameIdx + 1] end
  if state == "look" then return LOOK_FRAMES[frameIdx + 1] end
  return IDLE_FRAMES[frameIdx + 1]
end

local function render()
  layer.render(ui.column({ flexGrow = 1, align = "center", justify = "center" }, {
    ui.image({
      path = currentFrame(),
      width = PET,
      height = PET,
      translateX = math.floor(pos.x),
      translateY = math.floor(pos.y),
    }),
  }))
end

local function setState(next)
  state = next
  stateT = 0
  frameIdx = 0
  frameT = 0
  if next == "idle" then
    duration = rand(2, 5) * (mood < 30 and 1.8 or mood > 70 and 0.6 or 1)
    dir.x, dir.y = 0, 0
  elseif next == "look" then
    duration = 1.2
  else
    dir.x = math.random() < 0.5 and -1 or 1
    dir.y = rand(-0.8, 0.8)
    walkDist = 0
    walkTarget = rand(60, 240)
  end
  dirty = true
end

local function bounce(axis)
  if pos[axis] > SPRITE_ROOM then
    pos[axis] = SPRITE_ROOM
    dir[axis] = -dir[axis]
  elseif pos[axis] < -SPRITE_ROOM then
    pos[axis] = -SPRITE_ROOM
    dir[axis] = -dir[axis]
  end
end

function onFrameTick(deltaMs)
  local ms = tonumber(deltaMs) or 16
  local dt = ms / 1000
  stateT = stateT + dt
  frameT = frameT + ms

  if state == "idle" then
    if blinkIdx < 0 then
      blinkClock = blinkClock + dt
      if blinkClock >= nextBlink then
        blinkIdx = 0
        blinkT = 0
        dirty = true
      end
    end
    if frameT >= IDLE_FRAME_MS then
      frameT = frameT - IDLE_FRAME_MS
      frameIdx = (frameIdx + 1) % #IDLE_FRAMES
      dirty = true
    end
    if stateT >= duration then
      if math.random() < walkChance() then setState("look") else setState("walk") end
    end
  elseif state == "look" then
    if frameT >= LOOK_FRAME_MS then
      frameT = 0
      frameIdx = (frameIdx + 1) % #LOOK_FRAMES
      dirty = true
    end
    if stateT >= duration then setState("idle") end
  else
    if frameT >= WALK_FRAME_MS then
      frameT = frameT - WALK_FRAME_MS
      frameIdx = (frameIdx + 1) % #WALK_FRAMES
      dirty = true
    end
    pos.x = pos.x + dir.x * SPEED * dt
    pos.y = pos.y + dir.y * SPEED * dt * 0.4
    bounce("x")
    bounce("y")
    walkDist = walkDist + SPEED * dt
    if walkDist >= walkTarget or stateT >= WALK_MAX_SECONDS then setState("idle") end
  end

  if blinkIdx >= 0 then
    blinkT = blinkT + ms
    local wantIdx = blinkT < BLINK_FRAME_MS and 0 or 1
    if wantIdx ~= blinkIdx then
      blinkIdx = wantIdx
      dirty = true
    end
    if blinkT >= BLINK_FRAME_MS * 2 then
      blinkIdx = -1
      blinkClock = 0
      nextBlink = rand(2, 6)
      dirty = true
    end
  end

  if dirty then
    dirty = false
    render()
  end
end

function onIpc(event, _payload)
  if event == "detach" then
    noctalia.layer.show("desk")
  elseif event == "recall" then
    noctalia.layer.hide("desk")
  end
end

noctalia.state.watch("mood", function(value)
  mood = tonumber(value) or mood
end)

setState("idle")
layer.setNeedsFrameTick(true)
render()
