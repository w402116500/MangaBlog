# Fonts for Watermark

To enable Chinese character support in watermarks (and fix "square" characters on Linux/Docker), please download a font file and place it in this directory.

Supported font filenames (in order of priority):
1. `LXGWWenKaiScreen-Regular.ttf` (Recommended, Open Source)
2. `NotoSansSC-Regular.otf`
3. `NotoSansSC-Regular.ttf`
4. Any other `.ttf` or `.otf` file (will be used if above are missing)

## Download Links
- **LXGW WenKai Screen**: https://github.com/lxgw/LxgwWenKai-Screen/releases (Download `.ttf`)
- **Noto Sans SC**: https://fonts.google.com/noto/specimen/Noto+Sans+SC

## Why?
The server (Linux) often lacks Chinese fonts. By bundling a font file, `text-to-svg` can render characters correctly regardless of the OS environment.
