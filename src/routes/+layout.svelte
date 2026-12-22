<script lang="ts">
import "../app.css";
import { applyMotion, loadMotion } from "#lib/motion.ts";
import { applyTheme, loadTheme } from "#lib/theme.ts";

let { children } = $props();

applyTheme(loadTheme());
applyMotion(loadMotion());
</script>

{@render children()}
