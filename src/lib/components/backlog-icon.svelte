<script lang="ts" module>
import BookOpenIcon from "@lucide/svelte/icons/book-open";
import CameraIcon from "@lucide/svelte/icons/camera";
import ClapperboardIcon from "@lucide/svelte/icons/clapperboard";
import CodeIcon from "@lucide/svelte/icons/code";
import DicesIcon from "@lucide/svelte/icons/dices";
import Disc3Icon from "@lucide/svelte/icons/disc-3";
import DumbbellIcon from "@lucide/svelte/icons/dumbbell";
import FilmIcon from "@lucide/svelte/icons/film";
import Gamepad2Icon from "@lucide/svelte/icons/gamepad-2";
import GraduationCapIcon from "@lucide/svelte/icons/graduation-cap";
import HammerIcon from "@lucide/svelte/icons/hammer";
import HeadphonesIcon from "@lucide/svelte/icons/headphones";
import HeartIcon from "@lucide/svelte/icons/heart";
import JoystickIcon from "@lucide/svelte/icons/joystick";
import LanguagesIcon from "@lucide/svelte/icons/languages";
import LibraryIcon from "@lucide/svelte/icons/library";
import MicIcon from "@lucide/svelte/icons/mic";
import MountainIcon from "@lucide/svelte/icons/mountain";
import MusicIcon from "@lucide/svelte/icons/music";
import NewspaperIcon from "@lucide/svelte/icons/newspaper";
import PaletteIcon from "@lucide/svelte/icons/palette";
import PlaneIcon from "@lucide/svelte/icons/plane";
import PodcastIcon from "@lucide/svelte/icons/podcast";
import PuzzleIcon from "@lucide/svelte/icons/puzzle";
import ScrollTextIcon from "@lucide/svelte/icons/scroll-text";
import SwordsIcon from "@lucide/svelte/icons/swords";
import TheaterIcon from "@lucide/svelte/icons/theater";
import TvIcon from "@lucide/svelte/icons/tv";
import UtensilsIcon from "@lucide/svelte/icons/utensils";

// The database stores the key, so a key must not change.
const ICONS = {
	"gamepad-2": Gamepad2Icon,
	joystick: JoystickIcon,
	dices: DicesIcon,
	puzzle: PuzzleIcon,
	swords: SwordsIcon,
	"book-open": BookOpenIcon,
	library: LibraryIcon,
	"scroll-text": ScrollTextIcon,
	newspaper: NewspaperIcon,
	clapperboard: ClapperboardIcon,
	film: FilmIcon,
	tv: TvIcon,
	theater: TheaterIcon,
	music: MusicIcon,
	headphones: HeadphonesIcon,
	"disc-3": Disc3Icon,
	mic: MicIcon,
	podcast: PodcastIcon,
	camera: CameraIcon,
	palette: PaletteIcon,
	code: CodeIcon,
	"graduation-cap": GraduationCapIcon,
	languages: LanguagesIcon,
	dumbbell: DumbbellIcon,
	utensils: UtensilsIcon,
	plane: PlaneIcon,
	mountain: MountainIcon,
	hammer: HammerIcon,
	heart: HeartIcon,
};

export type BacklogIconName = keyof typeof ICONS;

export const BACKLOG_ICONS = Object.keys(ICONS) as BacklogIconName[];
</script>

<script lang="ts">
type Props = { icon: string | null; name: string };

let { icon, name }: Props = $props();

const Icon = $derived(ICONS[icon as BacklogIconName]);
</script>

{#if Icon}
	<Icon class="size-4 shrink-0" />
{:else}
	<span class="flex size-4 shrink-0 items-center justify-center" aria-hidden="true">
		{[...name.trim()][0]?.toUpperCase() ?? "A"}
	</span>
{/if}
