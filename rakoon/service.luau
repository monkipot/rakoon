--!nonstrict

local MOOD_DEFAULT = 50
local MOOD_MIN = 0
local MOOD_MAX = 100
local PET_BOOST = 6
local MUSIC_BOOST = 2
local MUSIC_BOOST_MS = 5 * 60 * 1000
local DECAY_MS = 8 * 60 * 1000
local SAVE_MS = 60 * 1000
local UPDATE_MS = 5000

local statePath = nil
local mood = MOOD_DEFAULT
local idleMs = 0
local musicMs = 0
local saveMs = 0
local savedMood = nil
local inputIdle = false
local env = "normal"
local pets = 0
local SLEEP_AFTER_SECONDS = math.max(1, tonumber(noctalia.getConfig("sleep_after_min")) or 10) * 60
local CPU_BUSY_PERCENT = 85
local REACT_MUSIC = noctalia.getConfig("react_music") ~= false
local REACT_CPU = noctalia.getConfig("react_cpu") ~= false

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

local function publishMood()
  noctalia.state.set("mood", mood)
end

local function publishEnv()
  noctalia.state.set("env", env)
end

local function decayTick()
  idleMs = idleMs + UPDATE_MS
  if idleMs >= DECAY_MS then
    idleMs = 0
    if mood > MOOD_MIN then
      mood = mood - 1
      publishMood()
    end
  end
end

local function musicTick()
  if env == "dance" then
    musicMs = musicMs + UPDATE_MS
    if musicMs >= MUSIC_BOOST_MS then
      musicMs = 0
      if mood < MOOD_MAX then
        mood = math.min(MOOD_MAX, mood + MUSIC_BOOST)
        publishMood()
      end
    end
  else
    musicMs = 0
  end
end

local function saveTick()
  saveMs = saveMs + UPDATE_MS
  if saveMs >= SAVE_MS then
    saveMs = 0
    if mood ~= savedMood then
      savedMood = mood
      saveState()
    end
  end
end

local function detectEnv()
  local nextEnv = "normal"
  local player = noctalia.mediaPlayer()
  if REACT_MUSIC and player ~= nil and player.status == "Playing" then
    nextEnv = "dance"
  else
    local stats = noctalia.systemStats()
    if REACT_CPU and stats ~= nil and stats.cpu ~= nil and stats.cpu.usagePercent ~= nil
      and stats.cpu.usagePercent > CPU_BUSY_PERCENT then
      nextEnv = "agitated"
    elseif inputIdle then
      nextEnv = "sleep"
    end
  end
  if nextEnv ~= env then
    env = nextEnv
    publishEnv()
  end
end

function update()
  decayTick()
  musicTick()
  saveTick()
  detectEnv()
end

local function applyPet()
  idleMs = 0
  mood = math.min(MOOD_MAX, mood + PET_BOOST)
  pets = pets + 1
  publishMood()
  noctalia.state.set("pets", pets)
end

function onIpc(event, _payload)
  if event == "pet" then
    applyPet()
  elseif event == "detach" then
    noctalia.state.set("detached", true)
  elseif event == "recall" then
    noctalia.state.set("detached", false)
  end
end

function onExit()
  saveState()
end

loadState()
savedMood = mood
publishMood()
local startDetached = noctalia.getConfig("start_detached") == true
noctalia.state.set("detached", startDetached)
if startDetached then
  noctalia.layer.show("desk")
end
noctalia.idle.watch(SLEEP_AFTER_SECONDS, function(idle)
  inputIdle = idle
end)
noctalia.setUpdateInterval(UPDATE_MS)

local petSeen = tonumber(noctalia.state.get("petClicks")) or 0
noctalia.state.watch("petClicks", function(value)
  local n = tonumber(value)
  if n ~= nil and n > petSeen then
    petSeen = n
    applyPet()
  end
end)

noctalia.state.watch("detached", function(value)
  if value then
    noctalia.layer.show("desk")
  else
    noctalia.layer.hide("desk")
  end
end)
