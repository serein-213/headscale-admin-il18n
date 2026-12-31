import { purgeCss } from 'vite-plugin-tailwind-purgecss';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import Icons from 'unplugin-icons/vite'

export default defineConfig({
	plugins: [
		sveltekit(),
		purgeCss(),
		Icons({
			autoInstall: true,
			compiler: 'svelte',
		}),
	],
	server: {
		host: '127.0.0.1',
		port: 5173,
		strictPort: true,
	},
});
