--!nonstrict

local HEAD_FRAME = "frames/bar_idle_00.png"
local HEAD_SIZE = 26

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
