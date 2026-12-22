<script lang="ts">
import "../app.css";
import { applyTheme, loadTheme } from "$lib/theme";

let { children } = $props();

applyTheme(loadTheme());
</script>

{@render children()}
