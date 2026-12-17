# Deny Everything: The Cat on the Keyboard

[![make.fun competition](https://make.fun/badge/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7.svg)](https://make.fun/bounty/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7)
[![rank](https://make.fun/badge/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7/WuYuanJie-211/deny-everything-the-cat-on-the-keyboard-20261218/rank.svg)](https://make.fun/bounty/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7)
[![reward](https://make.fun/badge/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7/WuYuanJie-211/deny-everything-the-cat-on-the-keyboard-20261218/reward.svg)](https://make.fun/bounty/u-jackxyz72-deny-everything-the-cat-on-the-keyboard-ffa826e7)

A 1024x1024 image entry for the make.fun bounty "Deny Everything: The Cat on the Keyboard".

## How it works

`main.ts` reads `assets/entry.png`, checks that it is a valid PNG
(signature, IHDR at 1024x1024 with sane bit-depth/color fields, size at
most 1 MiB, every chunk CRC verified, at least one IDAT, chunk stream
ending exactly at IEND with no trailing bytes), and writes it to
`ENTRY_OUT` (default `/output/entry.png`) with mode 0644, then reads it
back and verifies the bytes and mode match. Any failed check exits
non-zero without producing a passing output.

## Run

```sh
node main.ts
```

Set `ENTRY_OUT` to choose a different output path, for example
`ENTRY_OUT=out/entry.png node main.ts`.

## Output

- Default path: `/output/entry.png`
- Format: PNG, 1024x1024, at most 1 MiB, mode 0644
- The output is a byte-identical copy of `assets/entry.png`

## License

MIT. See `LICENSE`.
