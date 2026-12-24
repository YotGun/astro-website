/**
 * Projects shown in the home page's #projects showcase.
 *
 * To add a project, append an object to `projects` below:
 *   - id:         short unique slug (letters, numbers, hyphens)
 *   - title:      shown in the selector tab and as the project heading
 *   - paragraphs: array of description paragraphs
 *   - media:      demo video or screenshot (put files in public/videos/ or public/images/)
 *   - github:     optional GitHub repository URL (renders a GitHub button with icon).
 *                 Leave it out and the card says the code is private.
 *   - links:      optional extra { label, href } buttons (e.g. live demo, docs)
 */

export interface ProjectMedia {
	type: 'video' | 'image';
	src: string;
	width: number;
	height: number;
	alt?: string;
	/** Optional still image shown before a video starts (put it in public/videos/). */
	poster?: string;
}

export interface ProjectLink {
	label: string;
	href: string;
}

export interface Project {
	id: string;
	title: string;
	paragraphs: string[];
	media: ProjectMedia;
	github?: string;
	links?: ProjectLink[];
}

export const projects: Project[] = [
	{
		id: 'vide',
		title: 'vide',
		paragraphs: [
			"vide is a video player that I made because I struggled to find one that lets me trim right to the frame instead of cutting at the nearest keyframe. I've used Microsoft's Movies & TV app for the longest time so I wanted something with similar functionality, just with trimming that actually cuts where I tell it to.",
			"The app is written in Rust and uses libmpv and OpenGL for playback, with FFmpeg handling the exports. Being frame accurate means that not every part of a clip can be a lossless copy. To get around this, vide tries to copy the middle section as is and only re-encodes the edges. You can also export GIFs or set a target file size if you need to fit a clip under an upload limit. It runs on Windows, macOS, and Linux with zero internet usage unless you manually check for updates.",
			"Video codecs are a pain to work with. I even removed the custom quality setting at one point because of it, but it's back now and working. If the app looks familiar, that's because I liked the design enough to redesign this whole website around it.",
		],
		media: {
			type: 'video',
			src: '/videos/videdemo.mp4',
			poster: '/videos/videdemo-poster.webp',
			width: 1920,
			height: 1080,
		},
		github: 'https://github.com/YotGun/vide',
	},
	{
		id: 'im-tweakin',
		title: "I'm Tweakin",
		paragraphs: [
			"I'm Tweakin is a Minecraft mod that puts 108 features into one menu, so you don't have to install 30 separate mods just to get the game how you like it. It has PvP tools, HUD elements, camera options, inventory upgrades, and even a seed map that shows biomes and structures right in the game. This is basically my attempt at making the most comprehensive tweaks mod for Minecraft 26.4.",
			'The mod is written in Java and supports both Fabric and NeoForge. Almost all of the code is shared between the two, so you get the same features no matter which loader you use. Everything can be searched and toggled from the menu, and the HUD elements can be dragged around to wherever you want them.',
			"There are also some cheats like XRay and Flight, but those only work if the world has cheats enabled or if the server allows them. The mod is completely open source, so feel free to look through the code or grab it from the releases page.",
		],
		media: {
			type: 'image',
			src: '/images/im-tweakin.webp',
			width: 1920,
			height: 1080,
			alt: "The I'm Tweakin menu with a list of features that can be toggled",
		},
		github: 'https://github.com/YotGun/im-tweakin',
	},
	{
		id: 'resto-helper',
		title: 'Resto Helper',
		paragraphs: [
			'Resto Helper is a webapp I was commissioned to make for Tansen Izakaya, a restaurant here in Edmonton. It takes care of two things, the weekly employee schedule and the drink stock counts. The webapp is optimized to be used on mobile devices since staff will actively be using it on shift.',
			"The application is built with React and Cloudflare Workers, with Cloudflare D1 used for the database and Durable Objects used to keep every device in sync live. It can be installed on a phone like a regular app. Stock counts are also saved on the phone first, so nothing gets lost if the signal is bad in the back room. Once everything is filled in, both the schedule and the stock count can be exported as an image.",
			"A lot of the work went into the small things. The schedule warns you if someone is booked off, scheduled twice, or if a shift is short on people, and there's an undo button for when you accidentally clear the whole week.",
		],
		media: {
			type: 'image',
			src: '/images/resto-helper.webp',
			width: 2000,
			height: 1022,
			alt: 'Weekly schedule in Resto Helper with morning and evening shifts for each day',
		},
	},
	{
		id: 'personal-vault',
		title: 'Personal Vault',
		paragraphs: [
			"One of my personal projects is a private, webapp that I built to write and store my notes, files, images, and lecture videos in one place. Before this, I relied on Obsidian but syncing them across devices was a pain if I did not want to pay a subscription fee. Building this on the web meant that I can always have my notes ready whether I'm on macOS or Windows.",
			"The application is built with Astro and Cloudflare Workers, with Cloudflare D1 used for storing notes and R2 used for file storage. The webapp is actually very simple, anyone can basically clone the repo without much tinkering since Cloudflare Access handles the privacy stuff. All you need is your own domain and the Cloudflare free tier is completely sufficient for individual work. I was initially planning on making it publicly accessible but the amount of worker calls would've ended up costing me money.",
			"To be completely honest, I'm not a very creative person in terms of UI work so I let Cursor polish the front end to make it look pretty lol.",
		],
		media: {
			type: 'video',
			src: '/videos/appdemo.mp4',
			poster: '/videos/appdemo-poster.webp',
			width: 1920,
			height: 1080,
		},
		// github: 'https://github.com/YotGun/your-repo',
	},
	{
		id: 'evently',
		title: 'Evently',
		paragraphs: [
			'Evently is a group project we worked on to develop an Android app for managing events through a lottery-based registration system. The idea was to solve a common problem with popular events when more people want to attend than there are available spots. My team consisted of 6 people and I mainly worked on the event functionality, like creating or signing up for events, drawing winners, etc.',
			'The application was developed for Android using Java and Material Design, with Firebase used for authentication and backend functionality. The project implemented features such as Google Sign-In (which was extremely buggy for some reason), Google Maps integration, QR-code-based event access, and Firebase Cloud Functions.',
			'This project was definitely a fun one since the TA acted as the client and we had to fulfill their expectations. Our project was also praised as being the most technical and feature complete, with us going the extra mile to make sure everything needs proper authentication.',
		],
		media: {
			type: 'video',
			src: '/videos/eventlydemo.mp4',
			poster: '/videos/eventlydemo-poster.webp',
			width: 1280,
			height: 720,
		},
		// github: 'https://github.com/YotGun/your-repo',
	},
];
