# Ambitwin user guide

The guide for people who use Ambitwin, in Italian and English: one section per screen, one page per task.

**Read it: <https://kubeet-labs.github.io/ambitwin-user-docs/>**

- `it/` and `en/`: the guide in each language, two Quarkdown projects. File names are the same in both, because the language switch only changes the folder.
- `shared/`: style, script, font and components used by both languages.
- `tools/screenshots.mjs`: takes the pictures from the real app, with invented data.

## Build

Needs [Quarkdown](https://github.com/iamgio/quarkdown) 2.8.0.

```sh
./build.sh                                      # both languages into site/
python3 -m http.server 8090 --directory site    # http://localhost:8090
```

Every pull request builds the site. A merge to `master` publishes it.

## Writing a page

- Write the page in both languages, with the same file name, and add it to both `_nav.qd`: only linked pages are built.
- File names are unique across sections: Quarkdown puts every page at the top level.
- Keep links to other pages outside `.steps`, `.legend` and `.who`: inside them the build cannot find the page.
- One task per page, at most about seven steps. Every step must make sense without its picture.
- Button names exactly as in the app, inside `.press {...}`.
- Say who can do it, what to expect at the end, and what to do when it fails.

## Taking the pictures again

Needs [`ambitwin-frontend`](https://github.com/kubeet-labs/ambitwin-frontend) next to this folder as `frontend/`, with its packages installed and a production build being served.

```sh
APP_URL=http://localhost:4173 node tools/screenshots.mjs           # all of them
APP_URL=http://localhost:4173 node tools/screenshots.mjs screens   # all but the Digital Twin's
```

Set `FRONTEND_DIR` if the folder is somewhere else.

## License

[Proprietary](LICENSE).
