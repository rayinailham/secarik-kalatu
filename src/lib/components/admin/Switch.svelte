<script>
/** @type {{ checked: boolean, label: string, disabled?: boolean }} */
let { checked = $bindable(), label, disabled = false } = $props()
</script>

<button type="button" class="admin-switch" role="switch" aria-checked={checked} aria-label={label} {disabled} onclick={() => checked = !checked}></button>
