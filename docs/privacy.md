---
description: "What tsmap does with your data: files are read on your own computer, nothing is sent to the developer, and the network is used only where this page says."
---

# Privacy

tsmap reads wafer test data on your own computer. It has no accounts, no advertising and no usage
tracking, and the developer receives nothing about you or your data.

## Your files

Files you open are read on your machine, by the desktop app or by your browser. They are not
uploaded. Reports, images and tables are saved where you choose, or in your reports folder.

Your settings, such as the colour theme, column mappings, splits and recently used files, are kept on
your machine. **Preferences → Reset saved settings…** shows them and removes them.

## When tsmap uses the network

- **Opening data from a web address.** When you give tsmap an address, on the command line, in a
  `tsmap://` link or in the web app's page address, it fetches that data from that server. The desktop
  app sends the headers in a file you supply with `--url-headers`, and no others of your own. The
  server sees the request as it would from any program on your machine.
- **Checking for a newer version.** The desktop app downloaded from GitHub asks GitHub which release
  is newest when it starts. The request carries the tsmap version and nothing about your data. Turn it
  off under **Preferences → Check for updates at startup**. The Microsoft Store version does not make
  this check.
- **The web app** is downloaded from the server that hosts it, GitHub Pages for the public copy, which
  keeps its own access logs.
- **Links you follow** open in your browser.

## Contact

Questions and reports:
[github.com/wafertools/tsmap/issues](https://github.com/wafertools/tsmap/issues).
