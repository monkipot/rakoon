--!nonstrict

local HEAD_FRAME = "frames/bar_idle_00.png"
local HEAD_SIZE = tonumber(noctalia.getConfig("bar_size")) or 26

local function publishTooltip()
  local mood = tonumber(noctalia.state.get("mood")) or 50
  barWidget.setTooltip(noctalia.tr("tooltip.mood") .. " " .. math.floor(mood) .. "%")
end

local function render()
  barWidget.setImage(HEAD_FRAME, false, HEAD_SIZE, HEAD_SIZE)
end

function update()
  noctalia.setUpdateInterval(1000)
  render()
end

function onClick()
  noctalia.layer.show("desk")
end

function onRightClick()
  noctalia.layer.hide("desk")
end

function onIpc(event, _payload)
  if event == "refresh" then
    render()
  end
end

noctalia.state.watch("mood", function(_value)
  publishTooltip()
end)

publishTooltip()
