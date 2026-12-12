--!nonstrict

local MOOD_DEFAULT = 50
local MOOD_MIN = 0
local MOOD_MAX = 100
local PET_BOOST = 6
local DECAY_MS = 8 * 60 * 1000
local SAVE_MS = 60 * 1000
local UPDATE_MS = 5000

local statePath = nil
local mood = MOOD_DEFAULT
local idleMs = 0
local saveMs = 0
local inputIdle = false
local env = "normal"
local SLEEP_AFTER_SECONDS = 300
local CPU_BUSY_PERCENT = 85

local function loadState()
  local dir = noctalia.pluginDataDir()
  if not dir then return end
  statePath = dir .. "/state.json"
  local raw = noctalia.readFile(statePath)
  if not raw then return end
  local ok, data = pcall(noctalia.json.decode, raw)
  if ok and type(data) == "table" and type(data.mood) == "number" then
    mood = math.max(MOOD_MIN, math.min(MOOD_MAX, math.floor(data.mood)))
  end
end

local function saveState()
  if statePath then
    noctalia.writeFile(statePath, noctalia.json.encode({ v = 1, mood = mood }))
  end
end

local function publish()
  noctalia.state.set("mood", mood)
end

function update()
  idleMs = idleMs + UPDATE_MS
  if idleMs >= DECAY_MS then
    idleMs = 0
    if mood > MOOD_MIN then
      mood = mood - 1
      publish()
    end
  end
  saveMs = saveMs + UPDATE_MS
  if saveMs >= SAVE_MS then
    saveMs = 0
    saveState()
  end

  local nextEnv = "normal"
  local player = noctalia.mediaPlayer()
  if player ~= nil and player.status == "Playing" then
    nextEnv = "dance"
  else
    local stats = noctalia.systemStats()
    if stats ~= nil and stats.cpu ~= nil and stats.cpu.usagePercent ~= nil
      and stats.cpu.usagePercent > CPU_BUSY_PERCENT then
      nextEnv = "agitated"
    elseif inputIdle then
      nextEnv = "sleep"
    end
  end
  if nextEnv ~= env then
    env = nextEnv
    noctalia.state.set("env", env)
  end
end

function onIpc(event, _payload)
  if event == "pet" then
    idleMs = 0
    mood = math.min(MOOD_MAX, mood + PET_BOOST)
    publish()
  elseif event == "detach" then
    noctalia.state.set("detached", true)
    noctalia.layer.show("desk")
  elseif event == "recall" then
    noctalia.state.set("detached", false)
    noctalia.layer.hide("desk")
  end
end

function onExit()
  saveState()
end

loadState()
publish()
noctalia.idle.watch(SLEEP_AFTER_SECONDS, function(idle)
  inputIdle = idle
end)
noctalia.setUpdateInterval(UPDATE_MS)
