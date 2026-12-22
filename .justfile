# The first recipe is the default one.

# Run the app with its own development data
dev: _desktop-entry
	__NV_DISABLE_EXPLICIT_SYNC=1 bun tauri dev

# Install the dependencies
setup:
	bun install

# Lint and format the code, and write the fixes
lint:
	bunx --bun @biomejs/biome check --write
	cargo fmt --manifest-path src-tauri/Cargo.toml
	cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings

# Check the Svelte and TypeScript types
types:
	bun run check

# Run the TypeScript and Rust tests
test:
	bun run test
	cargo test --manifest-path src-tauri/Cargo.toml

# Run lint, types, and test
check: lint types test

# Build the packages for this system
build:
	bun tauri build

# Delete the development database with all its entries (Linux only)
clean:
	rm -rf ~/.local/share/com.luckjmg.backsaw.dev/backsaw.db

# On Wayland, the desktop finds the icon of a window through a desktop entry with the name of its app id.
[linux]
_desktop-entry:
	mkdir -p ~/.local/share/applications
	printf '%s\n' '[Desktop Entry]' 'Type=Application' 'Name=BackSaw' 'Exec="{{justfile_directory()}}/src-tauri/target/debug/backsaw"' 'Icon={{justfile_directory()}}/src-tauri/icons/source/icon.svg' 'StartupWMClass=backsaw' 'NoDisplay=true' > ~/.local/share/applications/backsaw.desktop

[macos]
[windows]
_desktop-entry:
