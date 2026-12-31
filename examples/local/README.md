# Local Shipit example

This example uses the CLI built from this checkout. The `hello` task runs a local command and prints `Hello from Shipit`.

`Shipit.defineConfig` gives your editor autocompletion for `shipit` and its `initConfig` options after you build the packages. In an installed project, load Shipit with `const Shipit = require('@alicez413/shipit-cli')`.

From the repository root, select the Node.js version from `.nvmrc`, install dependencies, and build the packages:

```sh
nvm install
vp install
vp run build
```

Run these commands from the example directory so Shipit discovers its `shipitfile.js`:

```sh
cd examples/local
node ../../packages/shipit-cli/bin/shipit --environments
node ../../packages/shipit-cli/bin/shipit local --tasks
node ../../packages/shipit-cli/bin/shipit local hello
```

To debug the task, start the same command with the Node inspector:

```sh
node --inspect-brk ../../packages/shipit-cli/bin/shipit local hello
```

Open `chrome://inspect` in Chrome and click **Inspect**. Set a breakpoint in the `hello` callback in `shipitfile.js`, then resume execution.
