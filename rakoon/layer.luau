--!nonstrict

local SPRITE_SIZE = tonumber(noctalia.getConfig("size")) or 96
local SPEED = tonumber(noctalia.getConfig("speed")) or 40
local WANDER = noctalia.getConfig("wander") ~= false
local CLICKABLE = noctalia.getConfig("clickable") == true
local SHELL_LAYERS = { bottom = "bottom", top = "top", overlay = "overlay" }
local SHELL_LAYER = SHELL_LAYERS[tostring(noctalia.getConfig("pet_layer"))] or "bottom"
local BOX_SIZE = 220
local SPRITE_ROOM = (BOX_SIZE - SPRITE_SIZE) / 2

local ANIM = {
  idle = {
    frames = {
      "frames/idle_00.png",
      "frames/idle_01.png",
      "frames/idle_02.png",
      "frames/idle_03.png",
      "frames/idle_04.png",
      "frames/idle_05.png",
      "frames/idle_06.png",
      "frames/idle_07.png",
    },
    ms = 827,
  },
  walk = {
    frames = {
      "frames/walk_00.png",
      "frames/walk_01.png",
      "frames/walk_02.png",
      "frames/walk_03.png",
      "frames/walk_04.png",
      "frames/walk_05.png",
    },
    ms = 117,
  },
  look = {
    frames = {
      "frames/look_00.png",
      "frames/look_01.png",
    },
    ms = 400,
  },
  blink = {
    frames = {
      "frames/blink_00.png",
      "frames/blink_01.png",
    },
    ms = 150,
  },
  sleep = {
    frames = {
      "frames/sleep_00.png",
      "frames/sleep_01.png",
      "frames/sleep_02.png",
      "frames/sleep_03.png",
    },
    ms = 1122,
  },
  dance = {
    frames = {
      "frames/dance_00.png",
      "frames/dance_01.png",
      "frames/dance_02.png",
      "frames/dance_03.png",
    },
    ms = 224,
  },
  sway = {
    frames = {
      "frames/sway_00.png",
      "frames/sway_01.png",
      "frames/sway_02.png",
      "frames/sway_03.png",
    },
    ms = 224,
  },
  groom = {
    frames = {
      "frames/groom_00.png",
      "frames/groom_01.png",
      "frames/groom_02.png",
      "frames/groom_03.png",
      "frames/groom_04.png",
    },
    ms = 179,
  },
  stretch = {
    frames = {
      "frames/stretch_00.png",
      "frames/stretch_01.png",
      "frames/stretch_02.png",
      "frames/stretch_03.png",
    },
    ms = 523,
  },
}

local DANCE_SLOW = { frames = ANIM.dance.frames, ms = 450 }

local WALK_MAX_SECONDS = 6
local PET_MS = 1200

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
local petT = -1
local dirty = true
local mood = tonumber(noctalia.state.get("mood")) or 50
local env = tostring(noctalia.state.get("env") or "normal")
local petClicks = tonumber(noctalia.state.get("petClicks")) or 0
local danceMode = "groove"
local danceAnim = ANIM.dance

local function rand(a, b)
  return a + math.random() * (b - a)
end

local function idleFactor()
  if mood < 30 then return 1.8 end
  if mood > 70 then return 0.6 end
  return 1
end

local function walkChance()
  if mood < 30 then return 0.25 end
  if mood > 70 then return 0.75 end
  return 0.5
end

local function currentFrame()
  if petT >= 0 then
    return ANIM.look.frames[math.floor(petT / ANIM.look.ms) % #ANIM.look.frames + 1]
  end
  if env == "sleep" then
    return ANIM.sleep.frames[frameIdx + 1]
  end
  if env == "dance" then
    if danceMode == "rest" and blinkIdx >= 0 then
      return ANIM.blink.frames[blinkIdx + 1]
    end
    return danceAnim.frames[frameIdx + 1]
  end
  if blinkIdx >= 0 then
    return ANIM.blink.frames[blinkIdx + 1]
  end
  return ANIM[state].frames[frameIdx + 1]
end

local function petBounce()
  if petT < 0 then return 0 end
  local phase = (petT % (PET_MS / 2)) / (PET_MS / 2)
  return -math.floor(6 * math.sin(phase * math.pi))
end

local function render()
  layer.render(ui.column({ flexGrow = 1, align = "center", justify = "center" }, {
    ui.image({
      path = currentFrame(),
      width = SPRITE_SIZE,
      height = SPRITE_SIZE,
      translateX = math.floor(pos.x),
      translateY = math.floor(pos.y) + petBounce(),
      onClick = "onPetClick",
    }),
  }))
end

function onPetClick()
  if not CLICKABLE then return end
  petClicks = petClicks + 1
  noctalia.state.set("petClicks", petClicks)
end

local function setState(next)
  state = next
  stateT = 0
  frameIdx = 0
  frameT = 0
  blinkIdx = -1
  if next == "idle" then
    duration = rand(2, 5) * idleFactor()
    dir.x, dir.y = 0, 0
  elseif next == "look" then
    duration = 1.2
  elseif next == "walk" then
    dir.x = math.random() < 0.5 and -1 or 1
    dir.y = rand(-0.8, 0.8)
    walkDist = 0
    walkTarget = rand(60, 240)
  end
  dirty = true
end

local function pickDanceMode()
  local r = math.random()
  if r < 0.35 then
    danceMode = "groove"
    danceAnim = ANIM.dance
    duration = rand(2, 4)
  elseif r < 0.55 then
    danceMode = "slow"
    danceAnim = DANCE_SLOW
    duration = rand(2, 4)
  elseif r < 0.75 then
    danceMode = "sway"
    danceAnim = ANIM.sway
    duration = rand(2, 4)
  elseif r < 0.87 then
    danceMode = "look"
    danceAnim = ANIM.look
    duration = 1.2
  else
    danceMode = "rest"
    danceAnim = ANIM.idle
    duration = rand(2, 4)
  end
  stateT = 0
  frameIdx = 0
  frameT = 0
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

local function applyEnv(nextEnv)
  if nextEnv == env then return end
  env = nextEnv
  blinkIdx = -1
  frameIdx = 0
  frameT = 0
  dirty = true
  if env == "normal" then
    setState("idle")
  elseif env == "agitated" then
    setState("walk")
  elseif env == "dance" then
    pickDanceMode()
  end
end

local function advanceAnim(anim)
  if frameT >= anim.ms then
    frameT = frameT - anim.ms
    frameIdx = (frameIdx + 1) % #anim.frames
    dirty = true
  end
end

local function tickBlinkClock(dt)
  if blinkIdx >= 0 then return end
  blinkClock = blinkClock + dt
  if blinkClock >= nextBlink then
    blinkIdx = 0
    blinkT = 0
    dirty = true
  end
end

local function tickIdle(dt)
  advanceAnim(ANIM.idle)
  tickBlinkClock(dt)
  if stateT >= duration then
    local r = math.random()
    if r < 0.1 then
      setState("groom")
    elseif r < 0.2 then
      setState("stretch")
    elseif WANDER and math.random() < walkChance() then
      setState("walk")
    else
      setState("look")
    end
  end
end

local function tickLook()
  advanceAnim(ANIM.look)
  if stateT >= duration then
    setState("idle")
  end
end

local function tickPose(anim)
  advanceAnim(anim)
  if stateT >= #anim.frames * anim.ms / 1000 then
    setState("idle")
  end
end

local function tickWalk(dt)
  advanceAnim(ANIM.walk)
  pos.x = pos.x + dir.x * SPEED * dt
  pos.y = pos.y + dir.y * SPEED * dt * 0.4
  bounce("x")
  bounce("y")
  walkDist = walkDist + SPEED * dt
  if walkDist >= walkTarget or stateT >= WALK_MAX_SECONDS then
    if env == "agitated" then
      setState("walk")
    else
      setState("idle")
    end
  end
end

local function tickDance(dt)
  advanceAnim(danceAnim)
  if danceMode == "rest" then
    tickBlinkClock(dt)
  end
  if stateT >= duration then
    pickDanceMode()
  end
end

local function tickBlink(ms)
  blinkT = blinkT + ms
  local wantIdx = blinkT < ANIM.blink.ms and 0 or 1
  if wantIdx ~= blinkIdx then
    blinkIdx = wantIdx
    dirty = true
  end
  if blinkT >= ANIM.blink.ms * 2 then
    blinkIdx = -1
    blinkClock = 0
    nextBlink = rand(2, 6)
    dirty = true
  end
end

function onFrameTick(deltaMs)
  local ms = tonumber(deltaMs) or 16
  local dt = ms / 1000

  if petT >= 0 then
    petT = petT + ms
    dirty = true
    if petT >= PET_MS then
      petT = -1
    end
  else
    stateT = stateT + dt
    frameT = frameT + ms

    if env == "sleep" then
      advanceAnim(ANIM.sleep)
    elseif env == "dance" then
      tickDance(dt)
    elseif state == "idle" then
      tickIdle(dt)
    elseif state == "look" then
      tickLook()
    elseif state == "groom" or state == "stretch" then
      tickPose(ANIM[state])
    else
      tickWalk(dt)
    end

    if blinkIdx >= 0 then
      tickBlink(ms)
    end
  end

  if dirty then
    dirty = false
    render()
  end
end

noctalia.state.watch("mood", function(value)
  mood = tonumber(value) or mood
end)

noctalia.state.watch("env", function(value)
  applyEnv(tostring(value or "normal"))
end)

noctalia.state.watch("pets", function()
  if env == "sleep" then return end
  petT = 0
  blinkIdx = -1
  dirty = true
end)

noctalia.layer.configure("desk", { clickThrough = not CLICKABLE })
if SHELL_LAYER ~= "bottom" then
  noctalia.layer.configure("desk", { layer = SHELL_LAYER })
end

if env == "agitated" then
  setState("walk")
elseif env == "dance" then
  pickDanceMode()
else
  setState("idle")
end
layer.setNeedsFrameTick(true)
render()
