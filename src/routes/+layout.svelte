<script lang="ts">
import "../app.css";
import { applyMotion, loadMotion } from "$lib/motion";
import { applyTheme, loadTheme } from "$lib/theme";

let { children } = $props();

applyTheme(loadTheme());
applyMotion(loadMotion());
</script>

{@render children()}
