--!nonstrict

local FRAMES = {
  "frames/idle_00.png",
  "frames/idle_01.png",
  "frames/idle_02.png",
  "frames/idle_03.png",
}

local PET = 96
local IDLE_FRAME_MS = 828

local frame = 0

local function render()
  layer.render(ui.column({ flexGrow = 1, align = "center", justify = "center" }, {
    ui.image({ path = FRAMES[frame + 1], width = PET, height = PET }),
  }))
end

noctalia.setUpdateInterval(IDLE_FRAME_MS)
render()

function update()
  frame = (frame + 1) % #FRAMES
  render()
end

function onIpc(event, _payload)
  if event == "detach" then
    noctalia.layer.show("desk")
  elseif event == "recall" then
    noctalia.layer.hide("desk")
  end
end
