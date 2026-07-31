# 32-bit Sensor Panel

A simple and lightweight web application for visualizing and editing a 32-bit hexadecimal value using interactive sensor indicators.

## Features

- Interactive visualization of 32 individual bits
- Click any indicator to toggle its state
- Automatic conversion between sensor states and hexadecimal value
- Edit the hexadecimal value directly to update all indicators
- Reset all bits to zero with one button
- Responsive layout for desktop and mobile devices
- Modern dark user interface
- Copy hexadecimal value to clipboard
- Remembers the last state using local storage
- Progressive Web App (PWA) support
- Can be installed on mobile devices and used offline

## How it works

Each indicator represents one bit of a 32-bit unsigned integer.

- Green = bit is set (1)
- Dark = bit is cleared (0)

Changing either the indicators or the hexadecimal value instantly updates the other. The **Vynulovat** button clears all 32 bits and sets the value to `00000000`.

Examples:

- `00000001` – only bit 0 is active
- `FFFFFFFF` – all 32 bits are active
- `80000000` – only the highest bit (bit 31) is active

## Use Cases

- PLC programming
- Industrial automation
- Digital I/O testing
- Bit mask debugging
- Protocol development
- Embedded systems
- Educational purposes

## Installation

Open the GitHub Pages version in your browser, or download the repository and open `index.html`. No installation or build process is required.

## Technologies

HTML5, CSS3, Vanilla JavaScript and Progressive Web App (PWA). No frameworks or external libraries are used.

## License

MIT License

