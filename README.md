# BTK Check

A Czech-language, offline-capable 32-bit sensor panel. Edit a HEX mask or toggle individual sensors. The display, active count and 32 segments update together.

## Using the panel

- Sensor 1 is the least significant bit (bit 0). Sensor 32 is bit 31. The numbering switch changes labels only.
- Click a sensor to toggle it. Drag with the mouse to apply the first sensor’s new state to every sensor you cross. One undo restores the entire stroke.
- Enter one to eight hexadecimal digits or paste a value such as `0x80000001`, `80 00 00 01` or `DW#16#8000_0001`. Copy always returns eight uppercase digits without a prefix.
- Use the toolbar to set all bits, invert the mask or clear it. Undo and redo retain up to 100 changes during the current session.
- The last committed mask, theme and numbering are stored locally when browser storage is available. The mask still uses the original `sensorHex` key.

| HEX | Active sensors |
| --- | --- |
| `00000000` | None |
| `00000001` | 1 |
| `80000001` | 1 and 32 |
| `FFFFFFFF` | All 32 |

## Keyboard

| Keys | Action |
| --- | --- |
| H | Select the HEX input |
| Enter / Escape | Commit or cancel a typed edit |
| Tab, then arrow keys | Focus the grid and move between sensors |
| Home / End | Jump to the first or last sensor |
| Space | Toggle the focused sensor |
| Ctrl+Z / Ctrl+Shift+Z | Undo or redo a change (use Command on macOS) |
| ? | Show the in-app guide |

## Running locally

Open `index.html` with its accompanying files, or run `python3 -m http.server 8000` from the repository root and visit [localhost](http://localhost:8000/). No build or package installation is required.

Offline installation requires HTTPS or localhost. Load the app online once to cache its assets. When changing the app shell, update the cache version and asset list in `service-worker.js`.

Run the mask and history tests with `node --test` on Node.js 20 or later.

## License

MIT. The bundled DM Mono subset is distributed under the [SIL Open Font License](fonts/OFL.txt).
