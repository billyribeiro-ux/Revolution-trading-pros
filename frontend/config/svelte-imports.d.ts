// Plain tsc and Oxlint check scripts without running the Svelte mapper.
// Svelte checks exclude this fallback and use the actual component props.
declare module '*.svelte' {
	const component: import('svelte').Component<Record<string, unknown>>;
	export default component;
}
