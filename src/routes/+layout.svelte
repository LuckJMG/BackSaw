<script lang="ts">
import "../app.css";
import { applyMotion, loadMotion } from "#lib/motion.ts";

let { children } = $props();

// `app.html` applies the theme before the first paint.
applyMotion(loadMotion());
</script>

{@render children()}
