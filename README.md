# Clear block

A clear block with nothing printed on it. Lift it off the floor and its light gathers into a picture. Then put in your own.

**[Open it](https://tringytrongy.github.io/clear-block/)** · works on a phone, no install · your pictures stay on your device

![The block rises and the square of light under it gathers into an eye](media/clear-block.gif)

- **Lift** the block with the slider, or drag it with a mouse. The picture forms at 15 cm.
- **Pick** an eye, a knot, a word (Tamil works too) or a picture of your own.
- **Download** the block as an STL.

## Why it works

One face of the block is flat. The other rises and falls by a few millimetres over 10 cm. Each patch tips the sunlight slightly to one side. Bright lines are light taken from dark places. Nothing is added.

## How it is worked out

1. **Where should the light go?** Carry an even sheet of light into the picture with the least total movement. This is optimal transport. `src/transport.js` solves it with the back-and-forth method, on a 256 × 256 grid.
2. **What slope sends it there?** Snell's law gives the tilt needed at every point (`src/lens.js`).
3. **What surface has those slopes?** One Poisson solve.

The page then throws light through the finished surface, and does not use the target picture again. Each cell of light lands where Snell's law sends it, and gets brighter as it shrinks. The view through the block is ray traced too, with the carving treated as tilts on a flat face.

| Check (`npm test`) | Result |
|---|---|
| Fast transform against trying every pair of points | equal to 12 decimals |
| Refraction against Snell's law | equal to 12 decimals |
| Light carried through the solve | none made or lost |
| Rays through the finished block against the picture | match above 0.97 (1 is perfect) |
| Same, with a sun half a degree wide | match above 0.94 |
| Match at 7.5 cm and 26 cm | worse than at 15 cm |
| Exported solid | closed, right volume, and it throws the picture the right way round |

The match is a correlation, measured on a test face at 128 × 128.

## Limits

- **I have not made one.** The method is proven and people have built blocks like this. My file has only been tested with simulated light.
- Making one needs a CNC mill and careful polishing. A raw 3D print scatters the light.
- Black is never black. The darkest parts are asked to keep a tenth of the light of the brightest.
- The sun is not a point. At 15 cm, detail finer than about 1.4 mm blurs. The page includes this.
- Left out of the light on the floor: colour fringes, scratches, and stray reflections inside the block. The light lost at the surfaces is a flat 8%.
- The sun must meet the flat face square on.

## Run it

```sh
node serve.js     # http://localhost:4176
npm test          # Node 20 or later, no dependencies
```

## Sources

- M. Jacobs and F. Léger, [A fast approach to optimal transport: the back-and-forth method](https://arxiv.org/abs/1905.12154) (2020)
- Y. Schwartzburg, R. Testuz, A. Tagliasacchi and M. Pauly, *High-contrast computational caustic design*, ACM Transactions on Graphics 33 (2014)
- G. Monge, *Mémoire sur la théorie des déblais et des remblais* (1781), where the moving problem starts

Type is Arima and Catamaran, both under the OFL. The tile is my own drawing in the style of Athangudi cement tiles. Code is MIT. Built with Claude Code.
