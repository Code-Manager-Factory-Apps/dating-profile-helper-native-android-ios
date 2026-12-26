# Good Company

Run `npm ci` to install the JavaScript dependencies. With Rust and the Tauri
system dependencies installed, run these commands from the project root.

- `npm run check:native -- --locked` checks the Rust crate against its lockfile.
- `npm run tauri -- build --debug --no-bundle` builds the desktop app without installers.

Both commands use the default user cache (`~/.cargo`) when the configured
`CARGO_HOME` directory is read-only. They keep the installed Rust toolchain on
`PATH` and leave a writable custom Cargo home unchanged.

Direct Cargo invocations bypass the npm scripts. On a Unix host with a
read-only Cargo home, use the following command.

```sh
CARGO_HOME="$HOME/.cargo" cargo check --locked --manifest-path src-tauri/Cargo.toml
```
