dev: _desktop-entry
	__NV_DISABLE_EXPLICIT_SYNC=1 bun tauri dev

clean:
	rm -rf ~/.local/share/com.luckjmg.backsaw.dev/backsaw.db

lint:
	bunx --bun @biomejs/biome check --write

# On Wayland, the desktop finds the icon of a window through a desktop entry with the name of its app id.
[linux]
_desktop-entry:
	mkdir -p ~/.local/share/applications
	printf '%s\n' '[Desktop Entry]' 'Type=Application' 'Name=BackSaw' 'Exec="{{justfile_directory()}}/src-tauri/target/debug/backsaw"' 'Icon={{justfile_directory()}}/src-tauri/icons/source/icon.svg' 'StartupWMClass=backsaw' 'NoDisplay=true' > ~/.local/share/applications/backsaw.desktop

[macos]
[windows]
_desktop-entry:
