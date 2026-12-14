# Rakoon

A raccoon for your Noctalia bar. His head sits in the bar, click it and he steps onto the desktop where he wanders, grooms and sleeps when you go idle.

![Rakoon](./rakoon/assets/rakoon.gif)

Plugin ID: `monkipot/rakoon` — entries: `pet` (bar widget), `desk` (desktop layer), `place` (click picker), `menu` (panel), `brain` (service).

## Usage

Settings → Bar → Add Widget → "Rakoon". Click the head to detach it to the desktop; right-click it there for the menu — recall/detach, "Place him", plugin settings (`noctalia msg panel-toggle monkipot/rakoon:menu`).

"Place him" opens a full-screen click grid and moves its home to where you click.

By default desktop clicks pass through it. Enabling `clickable` lets you pet him (+6 mood) at the cost of an invisible square around him that swallows clicks.

## Settings

| Setting           | Type     | Default  | Description                                                            |
|-------------------|----------|----------|------------------------------------------------------------------------|
| `size`            | `int`    | `96`     | Desktop height in pixels.                                           |
| `speed`           | `int`    | `40`     | Walk speed.                                             |
| `wander`          | `bool`   | `true`   | Roam the desktop.                                  |
| `clickable`       | `bool`   | `false`  | Clickable on the desktop, adds a click-swallowing rectangle around it. |
| `pet_layer`       | `select` | `bottom` | Desktop surface layer: `bottom`, `top` or `overlay`.                     |
| `start_detached`  | `bool`   | `false`  | Start on the desktop.                                                  |
| `sleep_after_min` | `int`    | `10`     | Inactivity minutes before he sleeps.                                   |
| `bar_size`        | `int`    | `26`     | Head height in the bar in pixels.                                    |

## IPC

```sh
noctalia msg plugin monkipot/rakoon:brain all detach   # step out onto the desktop
noctalia msg plugin monkipot/rakoon:brain all recall   # back into the bar
noctalia msg plugin monkipot/rakoon:brain all pet      # +6 mood
```
